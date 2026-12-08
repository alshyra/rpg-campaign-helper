import { ref } from "vue";

import type { StoredState } from "../stores/character.helpers";

const API_STATE = "/api/state";
const SAVE_DEBOUNCE_MS = 1500;
const SAVE_INTERVAL_MS = 30_000;
// Anti-boucle : on ne recharge la page pour se reconnecter qu'une fois par fenêtre.
const REAUTH_RELOAD_KEY = "rpg-player-helper::reauth-reload-at";
const REAUTH_RELOAD_GUARD_MS = 5 * 60_000;

export type SyncStatus = "idle" | "saving" | "offline";

type StateResponse = {
  user: string;
  rev: number;
  updatedAt: string;
  savedAt: string;
  data: StoredState | null;
};

// ── État partagé (singleton de module) ──────────────────────────────────────
export const syncStatus = ref<SyncStatus>("idle");
export const lastSyncedAt = ref<Date | null>(null);
export const lastSyncError = ref<string | null>(null);
export const syncUser = ref<string | null>(null);
// Session Authentik expirée : l'API répond 302 vers le login, non suivable en fetch.
export const sessionExpired = ref(false);

let pendingState: StoredState | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
let listenersInstalled = false;

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return typeof error === "string" ? error : "Erreur inconnue";
}

/**
 * Traefik (forwardAuth Authentik) répond 302 vers auth.alshyra.fr quand la
 * session proxy est absente ou expirée. Avec `redirect: "manual"`, le navigateur
 * expose ce cas comme une réponse `opaqueredirect` (status 0), sans erreur CORS.
 */
function isAuthRedirect(response: Response): boolean {
  return response.type === "opaqueredirect";
}

function markSessionExpired(): void {
  sessionExpired.value = true;
  syncStatus.value = "offline";
  lastSyncError.value = "Session expirée — reconnecte-toi";
}

/**
 * Recharge la page pour repasser par la redirection Authentik (navigation
 * complète, non interceptée par le service worker depuis le ticket 008).
 * Garde-fou : au plus un rechargement automatique toutes les 5 min.
 */
function reauthenticate(): void {
  markSessionExpired();
  if (typeof window === "undefined") return;
  const last = Number(window.sessionStorage.getItem(REAUTH_RELOAD_KEY) ?? "0");
  if (Number.isFinite(last) && Date.now() - last < REAUTH_RELOAD_GUARD_MS) return;
  window.sessionStorage.setItem(REAUTH_RELOAD_KEY, String(Date.now()));
  window.location.reload();
}

export function reconnect(): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(REAUTH_RELOAD_KEY);
    window.location.reload();
  }
}

async function flush(): Promise<boolean> {
  if (flushing || !pendingState) return false;

  const payload = pendingState;
  pendingState = null;
  flushing = true;
  syncStatus.value = "saving";

  try {
    const response = await fetch(API_STATE, {
      method: "PUT",
      credentials: "same-origin",
      redirect: "manual",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: payload }),
    });

    if (isAuthRedirect(response)) {
      pendingState = pendingState ?? payload;
      reauthenticate();
      return false;
    }

    if (!response.ok) {
      throw new Error(`PUT ${response.status}`);
    }

    lastSyncedAt.value = new Date();
    lastSyncError.value = null;
    sessionExpired.value = false;
    syncStatus.value = "idle";
    return true;
  } catch (error) {
    // On garde la dernière version en attente : la prochaine tentative la renverra.
    pendingState = pendingState ?? payload;
    lastSyncError.value = errorMessage(error);
    syncStatus.value = "offline";
    return false;
  } finally {
    flushing = false;
  }
}

function scheduleFlush(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void flush();
  }, SAVE_DEBOUNCE_MS);
}

export function markDirty(state: StoredState): void {
  pendingState = state;
  scheduleFlush();
}

export function flushNow(): Promise<boolean> {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  return flush();
}

export async function pullRemote(): Promise<StoredState | null> {
  try {
    const response = await fetch(API_STATE, {
      credentials: "same-origin",
      redirect: "manual",
      headers: { accept: "application/json" },
    });

    if (isAuthRedirect(response)) {
      reauthenticate();
      return null;
    }

    if (response.status === 401) {
      sessionExpired.value = true;
      syncStatus.value = "offline";
      lastSyncError.value = "Non authentifié";
      return null;
    }

    if (!response.ok) {
      throw new Error(`GET ${response.status}`);
    }

    const body = (await response.json()) as StateResponse;
    syncUser.value = body.user;
    sessionExpired.value = false;
    lastSyncError.value = null;
    syncStatus.value = "idle";
    if (body.data) {
      lastSyncedAt.value = body.savedAt ? new Date(body.savedAt) : null;
    }
    return body.data;
  } catch (error) {
    lastSyncError.value = errorMessage(error);
    syncStatus.value = "offline";
    return null;
  }
}

function installListeners(): void {
  if (listenersInstalled || typeof window === "undefined") return;
  listenersInstalled = true;

  // Filet de sécurité : on pousse ce qui traîne toutes les 30 s.
  window.setInterval(() => {
    void flush();
  }, SAVE_INTERVAL_MS);

  // Fermeture d'onglet / mise en arrière-plan : on vide la file immédiatement.
  const flushOnHide = () => {
    if (!pendingState) return;
    const body = JSON.stringify({ data: pendingState });
    pendingState = null;
    try {
      // keepalive permet d'aboutir même pendant l'unload.
      void fetch(API_STATE, {
        method: "PUT",
        credentials: "same-origin",
        redirect: "manual",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {
        // Session expirée ou réseau coupé : le pull suivant rejouera la sauvegarde
        // locale (les données restent dans localStorage).
      });
    } catch {
      pendingState = JSON.parse(body).data as StoredState;
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushOnHide();
  });
  window.addEventListener("pagehide", flushOnHide);
}

export function useServerSync() {
  installListeners();
  return {
    status: syncStatus,
    lastSyncedAt,
    lastError: lastSyncError,
    user: syncUser,
    sessionExpired,
    markDirty,
    flushNow,
    reconnect,
    pullRemote,
  };
}

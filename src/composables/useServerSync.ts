import { ref } from "vue";

import type { StoredState } from "../stores/character.helpers";

const API_STATE = "/api/state";
const SAVE_DEBOUNCE_MS = 1500;
const SAVE_INTERVAL_MS = 30_000;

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

let pendingState: StoredState | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
let listenersInstalled = false;

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return typeof error === "string" ? error : "Erreur inconnue";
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
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: payload }),
    });

    if (!response.ok) {
      throw new Error(`PUT ${response.status}`);
    }

    lastSyncedAt.value = new Date();
    lastSyncError.value = null;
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
      headers: { accept: "application/json" },
    });

    if (response.status === 401) {
      syncStatus.value = "offline";
      lastSyncError.value = "Non authentifié";
      return null;
    }

    if (!response.ok) {
      throw new Error(`GET ${response.status}`);
    }

    const body = (await response.json()) as StateResponse;
    syncUser.value = body.user;
    if (body.data) {
      lastSyncedAt.value = body.savedAt ? new Date(body.savedAt) : null;
      syncStatus.value = "idle";
      lastSyncError.value = null;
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
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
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
    markDirty,
    flushNow,
    pullRemote,
  };
}

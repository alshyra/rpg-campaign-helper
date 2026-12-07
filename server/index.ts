import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), "data");
const DIST_DIR = join(process.cwd(), "dist");
const MAX_BODY_BYTES = 5 * 1024 * 1024;

type StoredEnvelope = {
  rev: number;
  updatedAt: string;
  savedAt: string;
  data: unknown;
};

type UserState = {
  rev: number;
  updatedAt: string;
  savedAt: string;
  data: unknown | null;
};

const EMPTY_STATE: UserState = { rev: 0, updatedAt: "", savedAt: "", data: null };

function campaignCount(data: unknown): number {
  if (!data || typeof data !== "object") return 0;
  const campaigns = (data as { campaigns?: unknown }).campaigns;
  return Array.isArray(campaigns) ? campaigns.length : 0;
}

const locks = new Map<string, Promise<unknown>>();

function safeUsername(raw: string): string {
  // Le username vient d'un en-tête Authentik : on le réduit à un nom de fichier sûr
  // (pas de séparateurs, pas de fichier caché, longueur bornée).
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^[._]+/, "")
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : "anonymous";
}

function usernameOf(request: Request): string | null {
  // Traefik + Authentik forwardAuth injecte cet en-tête. Absent = requête non authentifiée.
  const raw = request.headers.get("x-authentik-username");
  if (!raw || raw.trim().length === 0) return null;
  return safeUsername(raw);
}

async function userFile(username: string): Promise<string> {
  const dir = join(DATA_DIR, "users");
  await mkdir(dir, { recursive: true });
  return join(dir, `${username}.json`);
}

async function readState(username: string): Promise<UserState> {
  try {
    const raw = await readFile(await userFile(username), "utf8");
    const parsed = JSON.parse(raw) as StoredEnvelope;
    return {
      rev: typeof parsed.rev === "number" ? parsed.rev : 0,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : "",
      data: parsed.data ?? null,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { ...EMPTY_STATE };
    throw error;
  }
}

async function writeStateAtomic(username: string, envelope: StoredEnvelope): Promise<void> {
  const file = await userFile(username);
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(envelope, null, 2), "utf8");
  await rename(tmp, file);
}

function withUserLock<T>(username: string, task: () => Promise<T>): Promise<T> {
  const previous = locks.get(username) ?? Promise.resolve();
  const next = previous.then(task, task);
  locks.set(
    username,
    next.catch(() => undefined),
  );
  return next;
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

async function handleApi(request: Request, url: URL, username: string): Promise<Response> {
  if (url.pathname === "/api/health") {
    return json({ ok: true });
  }

  if (url.pathname !== "/api/state") {
    return json({ error: "not_found" }, 404);
  }

  if (request.method === "GET") {
    const state = await readState(username);
    return json({ user: username, ...state }, 200, { "cache-control": "no-store" });
  }

  if (request.method === "PUT") {
    const length = Number(request.headers.get("content-length") ?? "0");
    if (length > MAX_BODY_BYTES) {
      return json({ error: "payload_too_large" }, 413);
    }

    let body: { data?: unknown };
    try {
      body = (await request.json()) as { data?: unknown };
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const data = body.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return json({ error: "invalid_data" }, 400);
    }

    const updatedAt = (data as { updatedAt?: unknown }).updatedAt;
    if (typeof updatedAt !== "string" || updatedAt.length === 0) {
      return json({ error: "missing_updatedAt" }, 400);
    }

    const saved = await withUserLock(username, async () => {
      const current = await readState(username);
      // Garde-fou : un client fraîchement installé (localStorage vide) ne doit pas
      // écraser une sauvegarde serveur non vide. Suppression volontaire = ?allowEmpty=1.
      if (
        url.searchParams.get("allowEmpty") !== "1" &&
        campaignCount(current.data) > 0 &&
        campaignCount(data) === 0
      ) {
        return null;
      }
      const envelope: StoredEnvelope = {
        rev: current.rev + 1,
        updatedAt,
        savedAt: new Date().toISOString(),
        data,
      };
      await writeStateAtomic(username, envelope);
      return envelope;
    });

    if (!saved) {
      return json({ error: "refuse_empty_overwrite" }, 409);
    }

    return json({ user: username, rev: saved.rev, updatedAt: saved.updatedAt, savedAt: saved.savedAt });
  }

  return json({ error: "method_not_allowed" }, 405, { allow: "GET, PUT" });
}

function cacheControlFor(pathname: string): string {
  if (pathname === "/index.html" || pathname === "/" || pathname === "/sw.js" || pathname.endsWith(".webmanifest")) {
    return "no-cache";
  }
  if (pathname.startsWith("/assets/") || pathname.startsWith("/workbox-")) {
    return "public, max-age=31536000, immutable";
  }
  return "public, max-age=3600, must-revalidate";
}

async function serveStatic(url: URL): Promise<Response> {
  const pathname = decodeURIComponent(url.pathname);
  const relative = pathname === "/" ? "/index.html" : pathname;
  const candidate = join(DIST_DIR, relative);

  if (!candidate.startsWith(DIST_DIR)) {
    return new Response("forbidden", { status: 403 });
  }

  const file = Bun.file(candidate);
  const headers = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "cache-control": cacheControlFor(relative),
  };

  if (await file.exists()) {
    return new Response(file, { headers });
  }

  // SPA fallback : toutes les routes Vue Router retombent sur index.html.
  const index = Bun.file(join(DIST_DIR, "index.html"));
  if (await index.exists()) {
    return new Response(index, { headers: { ...headers, "cache-control": "no-cache" } });
  }

  return new Response("not_found", { status: 404 });
}

const server = Bun.serve({
  port: PORT,
  hostname: "0.0.0.0",
  maxRequestBodySize: MAX_BODY_BYTES,
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true });
    }

    if (url.pathname.startsWith("/api/")) {
      const username = usernameOf(request);
      if (!username) {
        return json({ error: "unauthorized" }, 401);
      }
      try {
        return await handleApi(request, url, username);
      } catch (error) {
        console.error("API error:", error);
        return json({ error: "internal_error" }, 500);
      }
    }

    return serveStatic(url);
  },
});

console.log(`rpg-helper listening on :${server.port} (data: ${DATA_DIR})`);

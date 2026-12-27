import type { Profile } from "../types/api";

const BASE = `${(import.meta.env.VITE_API_URL as string | undefined) ?? "https://skygrit-backend-service.onrender.com"}/api/v1/passenger`;

/* The server sleeps when nobody is using it and can take a few minutes to start. Until it is ready it either
   refuses the connection or answers 502, 503 or 504, so keep asking for up to five minutes. */
const LONGEST_WAIT = 90_000;
const START_UP = 5 * 60_000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  status: number; code: string;
  constructor(message: string, status = 0, code = "") { super(message); this.status = status; this.code = code; }
}

/* ---- the signed-in passenger. Kept for this browser tab only. */
export interface Session { token: string; expiresAt: number; profile: Profile; flight: string }
const KEY = "skygrit-passenger";
const NOT_READY = "We can't reach the airline's system right now. Please try again in a few minutes.";
const EXPIRED = "Your session has ended. Please sign in again.";
let session: Session | null = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Session | null; } catch { return null; } })();

export function saveSession(next: Session | null) {
  session = next;
  try { if (next) sessionStorage.setItem(KEY, JSON.stringify(next)); else sessionStorage.removeItem(KEY); } catch { /* private browsing: the session lasts until the page is refreshed */ }
}
export const getSession = () => (session && session.expiresAt > Date.now() ? session : null);
export function endSession(expired = false) {
  saveSession(null);
  window.dispatchEvent(new CustomEvent("signed-out", { detail: expired ? EXPIRED : "" }));
}

async function call(path: string, init: RequestInit): Promise<Response> {
  const token = getSession()?.token;
  if (session && !token) { endSession(true); throw new ApiError(EXPIRED, 401, "85"); }
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  /* Reading and signing in are safe to repeat. Anything that sends or changes something is tried once. */
  const repeat = !init.method || path === "/auth/login";
  const giveUp = Date.now() + START_UP;
  for (let i = 1; ; i++) {
    const again = repeat && Date.now() < giveUp;
    try {
      const res = await fetch(BASE + path, { ...init, headers, signal: AbortSignal.timeout(LONGEST_WAIT) });
      const starting = [502, 503, 504].includes(res.status);
      if (!again || !(starting || (res.status === 500 && i < 3))) return res;
    } catch {
      if (!again || !navigator.onLine) throw new ApiError(navigator.onLine ? NOT_READY : "You seem to be offline. Check your internet connection and try again.");
    }
    await wait(Math.min(2000 * i, 8000));
  }
}

async function failure(res: Response) {
  const body = await res.json().catch(() => null) as { message?: string; responseCode?: string } | null;
  const code = body?.responseCode ?? "";
  if (res.status === 401 && code !== "97") { endSession(true); return new ApiError(EXPIRED, 401, code); }
  if (res.status === 429) {
    const seconds = Number(res.headers.get("Retry-After"));
    return new ApiError(seconds > 0 ? `You've tried too many times. Please wait ${seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`} and try again.` : body?.message ?? "You've tried too many times. Please wait a few minutes and try again.", 429, code);
  }
  if ([502, 503, 504].includes(res.status) && code !== "94") return new ApiError(NOT_READY, res.status, code);
  if (res.status >= 500 && code !== "94") return new ApiError("Something went wrong on the airline's side. Please try again in a few minutes.", res.status, code);
  return new ApiError(body?.message ?? "That didn't work. Please try again.", res.status, code);
}

export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await call(path, init);
  if (!res.ok) throw await failure(res);
  return ((await res.json()) as { response: T }).response;
}
/* For endpoints the server may not have yet. It answers those with 401 or 404, which must not sign the passenger out.
   Returns null when the endpoint is missing, and remembers that until the page is refreshed. */
const missing = new Set<string>();
export async function optional<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const name = path.split("?")[0].replace(/REQ-[^/]+/, "");
  if (missing.has(name)) return null;
  const res = await call(path, init);
  if ([401, 404, 405, 501].includes(res.status)) { missing.add(name); return null; }
  if (!res.ok) throw await failure(res);
  return ((await res.json()) as { response: T }).response;
}
export async function download(path: string) {
  const res = await call(path, {});
  if (!res.ok) throw await failure(res);
  return res.blob();
}
/* Starts the server while the passenger is still typing. */
export const wake = () => { void fetch(`${BASE}/me`).catch(() => undefined); };

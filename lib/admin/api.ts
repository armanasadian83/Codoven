export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

let csrfToken: string | null = null;
const expiredListeners = new Set<() => void>();

// The session cookie stays HttpOnly. Its CSRF companion is held only in memory.
export function setCsrfToken(value: string | null) {
  csrfToken = value;
}

export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener);
  return () => { expiredListeners.delete(listener); };
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const apiPath = path.replace(/^\/+/, "");
  const headers = new Headers(options.headers);
  const method = (options.method ?? "GET").toUpperCase();
  headers.set("Accept", "application/json");
  if (options.body || !["GET", "HEAD", "OPTIONS"].includes(method)) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken) headers.set("X-CSRF-Token", csrfToken);
  let response: Response;
  try {
    response = await fetch(`/api/backend/${apiPath}`, {
      ...options,
      headers,
      credentials: "same-origin",
      redirect: "error",
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !["auth/login", "auth/me", "auth/logout"].includes(apiPath.split("?")[0])) {
      setCsrfToken(null);
      expiredListeners.forEach((listener) => listener());
    }
    const message = payload?.message;
    throw new ApiError(
      Array.isArray(message) ? message.join(" · ") : typeof message === "string" ? message : "انجام عملیات ممکن نشد. دوباره تلاش کنید.",
      response.status,
    );
  }
  return payload as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "خطایی رخ داد. دوباره تلاش کنید.";
}

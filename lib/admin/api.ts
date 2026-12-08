export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(`/api/backend/${path.replace(/^\/+/, "")}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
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

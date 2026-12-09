import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const entityPath = new RegExp(`^(requests|admins)/${uuid}$`, "i");
const requestPath = new RegExp(`^requests/${uuid}$`, "i");
const maximumBodyBytes = 32_000;
const privateHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

class InputError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

function failure(status: number, message: string) {
  return Response.json({ message, statusCode: status }, { status, headers: privateHeaders });
}

function allowed(method: string, path: string) {
  if (method === "GET") return ["health", "services", "dashboard", "requests", "admins", "auth/me", "auth/assignees"].includes(path) || requestPath.test(path);
  if (method === "POST") return ["requests", "admins", "auth/login", "auth/logout"].includes(path);
  if (method === "PATCH") return entityPath.test(path);
  if (method === "PUT") return path === "auth/password";
  if (method === "DELETE") return requestPath.test(path);
  return false;
}

/** Enforce the limit while streaming, before buffering an untrusted body. */
async function readBody(request: NextRequest) {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maximumBodyBytes)) {
    throw new InputError(413, "حجم اطلاعات درخواست بیش از حد مجاز است.");
  }
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  let timeout: ReturnType<typeof setTimeout>;
  const expired = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new InputError(408, "زمان دریافت درخواست به پایان رسید.")), 10_000);
  });
  try {
    while (true) {
      const { done, value } = await Promise.race([reader.read(), expired]);
      if (done) break;
      total += value.byteLength;
      if (total > maximumBodyBytes) throw new InputError(413, "حجم اطلاعات درخواست بیش از حد مجاز است.");
      chunks.push(Buffer.from(value));
    }
    try { return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)); }
    catch { throw new InputError(400, "قالب اطلاعات درخواست معتبر نیست."); }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    clearTimeout(timeout!);
    reader.releaseLock();
  }
}

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const path = segments.join("/");
  if (!allowed(request.method, path)) {
    return failure(404, "مسیر موردنظر پیدا نشد.");
  }
  try {
    const unsafe = request.method !== "GET";
    const headers = new Headers({ Accept: "application/json" });
    if (unsafe) {
      // Nest rechecks the exact origin against FRONTEND_ORIGINS. Never invent
      // an Origin for a caller: that would defeat its CSRF checks.
      const origin = request.headers.get("origin");
      if (!origin || origin.length > 2048 || request.headers.get("sec-fetch-site") === "cross-site") {
        return failure(403, "مبدأ درخواست مجاز نیست.");
      }
      headers.set("Origin", origin);
      if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        return failure(415, "اطلاعات درخواست باید با قالب JSON ارسال شود.");
      }
      headers.set("Content-Type", "application/json");
    }
    const cookieParts = (request.headers.get("cookie") || "").split(";").map((part) => part.trim());
    const sessionCookies: string[] = [];
    for (const name of ["codoven_session", "__Host-codoven_session"]) {
      const matches = cookieParts.filter((part) => part.startsWith(name + "="));
      if (matches.length > 1) return failure(401, "نشست معتبر نیست. دوباره وارد حساب شوید.");
      const value = matches[0]?.slice(name.length + 1);
      if (value && /^[A-Za-z0-9_-]{32,128}$/.test(value)) sessionCookies.push(name + "=" + value);
    }
    if (sessionCookies.length) headers.set("Cookie", sessionCookies.join("; "));
    const csrf = request.headers.get("x-csrf-token");
    if (csrf && csrf.length <= 256) headers.set("X-CSRF-Token", csrf);
    // Forward neither arbitrary credentials nor client-supplied IP headers.
    // Rate limiting uses the backend's trusted network peer by default.
    const body = unsafe ? await readBody(request) : undefined;
    const base = (process.env.NEST_API_URL || "http://127.0.0.1:4000/api/v1").replace(/\/+$/, "");
    const target = new URL(`${base}/${path}`);
    if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) throw new Error("Invalid API URL");
    target.search = request.nextUrl.search;
    const response = await fetch(target, {
      method: request.method,
      body,
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status >= 500) return failure(503, "انجام عملیات در حال حاضر ممکن نیست. کمی بعد دوباره تلاش کنید.");
    const responseHeaders = new Headers(privateHeaders);
    for (const cookie of response.headers.getSetCookie()) {
      if (cookie.startsWith("codoven_session=") || cookie.startsWith("__Host-codoven_session=")) responseHeaders.append("Set-Cookie", cookie);
    }
    const retryAfter = response.headers.get("retry-after");
    if (retryAfter) responseHeaders.set("Retry-After", retryAfter);
    return new Response(response.status === 204 ? null : await response.text(), {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof InputError) return failure(error.status, error.message);
    return failure(503, "ارتباط با سرور برقرار نشد. کمی بعد دوباره تلاش کنید.");
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;

import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const entityPath = new RegExp(`^(requests|admins)/${uuid}$`, "i");

function allowed(method: string, path: string) {
  if (method === "GET") return ["health", "services", "dashboard", "requests", "admins"].includes(path) || entityPath.test(path);
  if (method === "POST") return ["requests", "admins"].includes(path);
  if (method === "PATCH") return entityPath.test(path);
  return false;
}

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const path = segments.join("/");
  if (!allowed(request.method, path)) {
    return Response.json({ message: "مسیر موردنظر پیدا نشد.", statusCode: 404 }, { status: 404 });
  }
  const base = (process.env.NEST_API_URL || "http://127.0.0.1:4000/api/v1").replace(/\/+$/, "");
  const target = new URL(`${base}/${path}`);
  target.search = request.nextUrl.search;
  const body = request.method === "GET" ? undefined : await request.text();
  if (body && Buffer.byteLength(body, "utf8") > 32_000) {
    return Response.json({ message: "حجم اطلاعات درخواست بیش از حد مجاز است.", statusCode: 413 }, { status: 413 });
  }
  try {
    const response = await fetch(target, {
      method: request.method,
      body,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ message: "ارتباط با سرور برقرار نشد. کمی بعد دوباره تلاش کنید.", statusCode: 503 }, { status: 503 });
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;

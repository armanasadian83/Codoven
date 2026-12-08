const adminPaths = new Set(["/admin", "/admin/requests", "/admin/admins"]);
const requestId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A return URL can select an existing admin screen, never a remote destination. */
export function safeAdminDestination(value: string | null, role?: "manager" | "admin") {
  if (!value?.startsWith("/") || value.startsWith("//")) return "/admin";
  try {
    if (/[\\\u0000-\u0020\u007f]/.test(value) || /[\\\u0000-\u0020\u007f]/.test(decodeURIComponent(value))) return "/admin";
    const url = new URL(value, "https://codoven.invalid");
    if (url.origin !== "https://codoven.invalid" || !adminPaths.has(url.pathname)) return "/admin";
    if (role === "admin" && url.pathname === "/admin/admins") return "/admin";
    const selected = url.pathname === "/admin/requests" ? url.searchParams.get("request") : null;
    return selected && requestId.test(selected) ? `/admin/requests?request=${encodeURIComponent(selected)}` : url.pathname;
  } catch {
    return "/admin";
  }
}

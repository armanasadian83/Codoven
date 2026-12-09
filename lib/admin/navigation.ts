export function adminRoutes(basePath: string) {
  return { dashboard: basePath, login: `${basePath}/login`, requests: `${basePath}/requests`, admins: `${basePath}/admins` };
}

export type AdminRoutes = ReturnType<typeof adminRoutes>;
const requestId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A return URL can select an existing admin screen, never a remote destination. */
export function safeAdminDestination(value: string | null, basePath: string, role?: "manager" | "admin") {
  const routes = adminRoutes(basePath);
  const adminPaths = new Set([routes.dashboard, routes.requests, routes.admins]);
  if (!value?.startsWith("/") || value.startsWith("//")) return routes.dashboard;
  try {
    if (/[\\\u0000-\u0020\u007f]/.test(value) || /[\\\u0000-\u0020\u007f]/.test(decodeURIComponent(value))) return routes.dashboard;
    const url = new URL(value, "https://codoven.invalid");
    if (url.origin !== "https://codoven.invalid" || !adminPaths.has(url.pathname)) return routes.dashboard;
    if (role === "admin" && url.pathname === routes.admins) return routes.dashboard;
    const selected = url.pathname === routes.requests ? url.searchParams.get("request") : null;
    return selected && requestId.test(selected) ? `${routes.requests}?request=${encodeURIComponent(selected)}` : url.pathname;
  } catch {
    return routes.dashboard;
  }
}

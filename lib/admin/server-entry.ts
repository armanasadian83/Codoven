import "server-only";

/** Runtime configuration only: never put the actual entry in client code. */
export function readAdminEntry() {
  const entry = process.env.ADMIN_PANEL_ENTRY;
  return entry && /^portal-[A-Za-z0-9_-]{32,64}$/.test(entry) ? entry : null;
}

const assert = require("node:assert/strict");
const { before, beforeEach, after, test } = require("node:test");
const { createHash, randomBytes, randomUUID } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { createApplication } = require("../dist/app.js");
const { AuthService, sessionCookie, readSessionCookie } = require("../dist/auth/auth.service.js");
const { PasswordService } = require("../dist/auth/password.service.js");
const { DatabaseService } = require("../dist/database/database.service.js");
const { RateLimiterService } = require("../dist/auth/rate-limiter.service.js");

const webOrigin = "http://localhost:3000";
const managerPassword = "Test-manager-passphrase-2026";
const adminPassword = "Test-admin-passphrase-2026";
let app, base, db, manager, backup, admin, adminId;

async function call(path, { method = "GET", body, session, expected = 200, origin = webOrigin, csrf, headers = {} } = {}) {
  const response = await fetch(base + "/api/v1" + path, {
    method,
    headers: {
      ...(origin === null ? {} : { Origin: origin }),
      ...(session ? { Cookie: session.cookie, "X-CSRF-Token": csrf ?? session.csrfToken } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return { data, response };
}

async function login(email, password, extra = {}) {
  const { data, response } = await call("/auth/login", { method: "POST", body: { email, password }, ...extra });
  return { ...data, cookie: response.headers.get("set-cookie").split(";")[0], setCookie: response.headers.get("set-cookie") };
}

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.DB_AUTO_MIGRATE = "true";
  app = await createApplication({ quiet: true });
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
  db = app.get(DatabaseService);
  const auth = app.get(AuthService);
  await auth.provisionManager("manager@example.test", "مدیر اصلی", managerPassword);
  await auth.provisionManager("backup@example.test", "مدیر دوم", managerPassword);
  manager = await login("manager@example.test", managerPassword);
  backup = await login("backup@example.test", managerPassword);
  const created = await call("/admins", { method: "POST", session: manager, expected: 201,
    body: { name: "ادمین نمونه", email: "admin@example.test", role: "admin", password: adminPassword } });
  adminId = created.data.id;
  admin = await login("admin@example.test", adminPassword);
});

after(async () => { await app?.close(); });
// Features use independent login windows; the dedicated limit tests exercise the limits themselves.
beforeEach(() => { app.get(RateLimiterService).clear("login-ip:127.0.0.1"); });

test("denies anonymous management access while keeping minimal public APIs usable", async () => {
  for (const path of ["/auth/me", "/auth/assignees", "/admins", "/dashboard", "/requests"]) await call(path, { expected: 401 });
  assert.deepEqual((await call("/health")).data, { status: "ok" });
  assert.equal((await call("/services")).data.items.length, 7);
  await call("/requests", { method: "POST", expected: 201, body: { name: "شرکت نمونه", phone: "09123456789", serviceIds: ["website"], description: "درخواست آزمایشی برای بررسی امنیت فرم" } });
});

test("requires an exact safe Origin and JSON for every unsafe request", async () => {
  const body = { email: "manager@example.test", password: managerPassword };
  await call("/auth/login", { method: "POST", body, origin: null, expected: 403 });
  await call("/auth/login", { method: "POST", body, origin: "https://attacker.example", expected: 403 });
  await call("/auth/login", { method: "POST", body, headers: { "Content-Type": "text/plain" }, expected: 415 });
  await call("/auth/login", { method: "POST", body, headers: { "Sec-Fetch-Site": "cross-site" }, expected: 403 });
  const malformed = await fetch(base + "/api/v1/auth/login", { method: "POST", headers: { Origin: webOrigin, "Content-Type": "application/json" }, body: "{" });
  assert.equal(malformed.status, 400);
  const oversized = await fetch(base + "/api/v1/auth/login", { method: "POST", headers: { Origin: webOrigin, "Content-Type": "application/json" }, body: JSON.stringify({ password: "x".repeat(40000) }) });
  assert.equal(oversized.status, 413);
  assert.match(oversized.headers.get("cache-control"), /no-store/);
  const compressed = await fetch(base + "/api/v1/auth/login", { method: "POST", headers: { Origin: webOrigin, "Content-Type": "application/json", "Content-Encoding": "gzip" }, body: "not-compressed" });
  assert.equal(compressed.status, 415);
});

test("uses opaque HttpOnly host-only cookies and stores only session/password hashes", async () => {
  assert.match(manager.setCookie, /HttpOnly/);
  assert.match(manager.setCookie, /SameSite=Strict/);
  assert.match(manager.setCookie, /Path=\//);
  assert.ok(!manager.setCookie.includes("Domain="));
  assert.ok(!("password" in manager.admin) && !("password_hash" in manager.admin));
  const rows = await db.query("SELECT password_hash FROM admins WHERE id=$1", [manager.admin.id]);
  assert.match(rows.rows[0].password_hash, /^scrypt\$131072\$8\$1\$/);
  assert.ok(!rows.rows[0].password_hash.includes(managerPassword));
  const token = manager.cookie.split("=")[1];
  const sessions = await db.query("SELECT token_hash FROM admin_sessions WHERE admin_id=$1", [manager.admin.id]);
  assert.ok(sessions.rows.every((row) => row.token_hash !== token));
  const result = await call("/auth/me", { session: manager });
  assert.equal(result.data.admin.id, manager.admin.id);
  assert.match(result.response.headers.get("cache-control"), /no-store/);
  assert.equal(result.response.headers.get("x-content-type-options"), "nosniff");
});

test("enforces manager-only administration and exposes only sanitized assignees to admins", async () => {
  await call("/admins", { session: admin, expected: 403 });
  await call("/admins", { session: admin, method: "POST", body: { name: "مدیر جعلی", email: "fake@example.test", role: "manager" }, expected: 403 });
  await call("/dashboard", { session: admin });
  await call("/requests", { session: admin });
  const list = (await call("/auth/assignees", { session: admin })).data.items;
  assert.ok(list.length >= 3);
  assert.deepEqual(Object.keys(list[0]).sort(), ["id", "isActive", "name"]);
  assert.ok(list.every((item) => item.isActive === true));
});

test("binds CSRF tokens to the authenticated session for management writes", async () => {
  const body = { name: "عضو تیم", email: "member@example.test", role: "admin" };
  await call("/admins", { session: manager, method: "POST", body, csrf: "", expected: 403 });
  await call("/admins", { session: manager, method: "POST", body, csrf: backup.csrfToken, expected: 403 });
  await call("/admins", { session: manager, method: "POST", body, expected: 201 });
  await call("/auth/logout", { session: manager, method: "POST", csrf: "wrong", expected: 403 });
});

test("changes own password only with current password and revokes all old sessions", async () => {
  await call("/auth/password", { session: admin, method: "PUT", body: { currentPassword: "wrong", newPassword: "Replacement-password-2026" }, expected: 400 });
  assert.equal((await call("/auth/me", { session: admin })).data.admin.id, adminId);
  await call("/auth/password", { session: admin, method: "PUT", body: { currentPassword: adminPassword, newPassword: "short" }, expected: 400 });
  const changed = await call("/auth/password", { session: admin, method: "PUT", body: { currentPassword: adminPassword, newPassword: "Replacement-password-2026" } });
  assert.match(changed.response.headers.get("set-cookie"), /Max-Age=0/);
  await call("/auth/me", { session: admin, expected: 401 });
  admin = await login("admin@example.test", "Replacement-password-2026");
});

test("resets other credentials atomically, revokes sessions, and blocks inactive users", async () => {
  await call(`/admins/${adminId}`, { session: manager, method: "PATCH", body: { name: "ادمین ویرایش‌شده", password: "Manager-reset-password-2026" } });
  await call("/auth/me", { session: admin, expected: 401 });
  admin = await login("admin@example.test", "Manager-reset-password-2026");
  await call(`/admins/${adminId}`, { session: manager, method: "PATCH", body: { isActive: false } });
  await call("/auth/me", { session: admin, expected: 401 });
  await call("/auth/login", { method: "POST", body: { email: "admin@example.test", password: "Manager-reset-password-2026" }, expected: 401 });
  await call(`/admins/${adminId}`, { session: manager, method: "PATCH", body: { isActive: true } });
  admin = await login("admin@example.test", "Manager-reset-password-2026");
});

test("enforces server-side absolute and idle session expiration, logout, and duplicate-cookie rejection", async () => {
  const extra = await login("manager@example.test", managerPassword);
  await db.query("UPDATE admin_sessions SET last_seen_at=now()-interval '31 minutes' WHERE token_hash=$1", [createHash("sha256").update(extra.cookie.split("=")[1]).digest("hex")]);
  await call("/auth/me", { session: extra, expected: 401 });
  const other = await login("manager@example.test", managerPassword);
  await db.query("UPDATE admin_sessions SET expires_at=now()-interval '1 second' WHERE token_hash=$1", [createHash("sha256").update(other.cookie.split("=")[1]).digest("hex")]);
  await call("/auth/me", { session: other, expected: 401 });
  const active = await login("manager@example.test", managerPassword);
  await call("/auth/me", { session: { ...active, cookie: active.cookie + "; " + active.cookie }, expected: 401 });
  await call("/auth/logout", { method: "POST", session: active });
  await call("/auth/me", { session: active, expected: 401 });
});

test("cannot disable, demote or reset own password through admin record edits", async () => {
  for (const body of [{ isActive: false }, { role: "admin" }, { password: "Self-reset-password-2026" }]) {
    await call(`/admins/${manager.admin.id}`, { session: manager, method: "PATCH", body, expected: 400 });
  }
  await call(`/admins/${manager.admin.id}`, { session: manager, method: "PATCH", body: { role: "manager", name: "مدیر اصلی" } });
  assert.equal((await call("/auth/me", { session: manager })).data.admin.role, "manager");
});

test("rejects a login whose email is changed while its password verification is in flight", async () => {
  const passwords = app.get(PasswordService);
  const original = passwords.verify.bind(passwords);
  let release, entered;
  const pending = new Promise((resolve) => { release = resolve; });
  const ready = new Promise((resolve) => { entered = resolve; });
  passwords.verify = async (...values) => { const result = await original(...values); entered(); await pending; return result; };
  try {
    const authenticating = call("/auth/login", { method: "POST", expected: 401, body: { email: "admin@example.test", password: "Manager-reset-password-2026" } });
    await ready;
    await call(`/admins/${adminId}`, { session: manager, method: "PATCH", body: { email: "renamed@example.test" } });
    release();
    await authenticating;
    assert.equal((await db.query("SELECT count(*)::int AS count FROM admin_sessions WHERE admin_id=$1", [adminId])).rows[0].count, 0);
  } finally { passwords.verify = original; release(); }
});

test("rejects a login whose password is reset while verification is in flight", async () => {
  const passwords = app.get(PasswordService);
  const original = passwords.verify.bind(passwords);
  let release, entered;
  const pending = new Promise((resolve) => { release = resolve; });
  const ready = new Promise((resolve) => { entered = resolve; });
  passwords.verify = async (...values) => { const result = await original(...values); entered(); await pending; return result; };
  try {
    const authenticating = call("/auth/login", { method: "POST", expected: 401, body: { email: "renamed@example.test", password: "Manager-reset-password-2026" } });
    await ready;
    await call(`/admins/${adminId}`, { session: manager, method: "PATCH", body: { password: "Second-manager-reset-2026" } });
    release();
    await authenticating;
    assert.equal((await db.query("SELECT count(*)::int AS count FROM admin_sessions WHERE admin_id=$1", [adminId])).rows[0].count, 0);
  } finally { passwords.verify = original; release(); }
});

test("prevents privilege mutations queued during password hashing after the actor loses access", async () => {
  const passwords = app.get(PasswordService);
  const original = passwords.hash.bind(passwords);
  let release, entered;
  const pending = new Promise((resolve) => { release = resolve; });
  const ready = new Promise((resolve) => { entered = resolve; });
  passwords.hash = async (value) => { const result = await original(value); entered(); await pending; return result; };
  try {
    const creating = call("/admins", { session: backup, method: "POST", expected: 401, body: { name: "مدیر صف‌شده", email: "queued@example.test", role: "manager", password: "Queued-manager-password-2026" } });
    await ready;
    await call(`/admins/${backup.admin.id}`, { session: manager, method: "PATCH", body: { role: "admin" } });
    release();
    await creating;
    assert.equal((await db.query("SELECT count(*)::int AS count FROM admins WHERE email=$1", ["queued@example.test"])).rows[0].count, 0);
  } finally { passwords.hash = original; release(); }
});

test("serializes last-manager safety with queued cross-deactivation operations", async () => {
  // Restore a second manager through the still-valid manager account.
  await call(`/admins/${backup.admin.id}`, { session: manager, method: "PATCH", body: { role: "manager" } });
  backup = await login("backup@example.test", managerPassword);
  const request = async (target, session) => {
    const response = await fetch(base + "/api/v1/admins/" + target, { method: "PATCH", headers: { Origin: webOrigin, Cookie: session.cookie, "X-CSRF-Token": session.csrfToken, "Content-Type": "application/json" }, body: JSON.stringify({ isActive: false }) });
    assert.ok([200, 400, 401].includes(response.status));
  };
  await Promise.all([request(backup.admin.id, manager), request(manager.admin.id, backup)]);
  const count = await db.query("SELECT count(*)::int AS count FROM admins WHERE role='manager' AND is_active=TRUE AND password_hash IS NOT NULL");
  assert.equal(count.rows[0].count, 1);
});

test("limits login guesses by normalized account independently of forwarded IP spoofing", async () => {
  for (let index = 0; index < 5; index++) await call("/auth/login", { method: "POST", expected: 401, body: { email: "unknown@example.test", password: "Definitely-incorrect" }, headers: { "X-Forwarded-For": "198.51.100." + index } });
  const limited = await call("/auth/login", { method: "POST", expected: 429, body: { email: "UNKNOWN@example.test", password: "Definitely-incorrect" } });
  assert.equal(limited.response.headers.get("retry-after"), "900");
});

test("uses production __Host cookies and rejects development cookie names there", () => {
  const before = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    const token = randomBytes(32).toString("base64url");
    assert.match(sessionCookie(token), /^__Host-codoven_session=/);
    assert.match(sessionCookie(token), /; Secure$/);
    assert.equal(readSessionCookie("codoven_session=" + token), null);
    assert.equal(readSessionCookie("__Host-codoven_session=" + token), token);
  } finally { if (before === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = before; }
});

test("bounds public submission rate and ignores spoofed forwarding headers", async () => {
  app.get(RateLimiterService).clear("contact:127.0.0.1");
  for (let index = 0; index < 20; index++) await call("/requests", { method: "POST", body: {}, expected: 400, headers: { "X-Forwarded-For": "198.51.100." + index } });
  await call("/requests", { method: "POST", body: {}, expected: 429, headers: { "X-Forwarded-For": "198.51.100.250" } });
  await call("/REQUESTS/", { method: "POST", body: {}, expected: 429 });
});

test("bounds rate-limiter memory without forgetting active limits", () => {
  const limiter = new RateLimiterService();
  limiter.check("one", 1, 60000);
  assert.throws(() => limiter.check("one", 1, 60000), (error) => error.getStatus() === 429);
  for (let index = 0; index < 9999; index++) limiter.check("key-" + index, 1, 60000);
  assert.throws(() => limiter.check("overflow", 1, 60000), (error) => error.getStatus() === 429);
  assert.throws(() => limiter.check("one", 1, 60000), (error) => error.getStatus() === 429);
});

test("the local provisioner restores an existing record without changing its profile or requests", async () => {
  const before = (await db.query("SELECT count(*)::int AS count FROM requests")).rows[0].count;
  const legacyId = randomUUID();
  await db.query("INSERT INTO admins(id,name,email,role,is_active) VALUES($1,$2,$3,'admin',FALSE)", [legacyId, "عضو قبلی", "local-legacy@example.test"]);
  await app.get(AuthService).provisionManager("local-legacy@example.test", "نام جایگزین", "Local-restored-password-2026");
  const restored = await login("local-legacy@example.test", "Local-restored-password-2026");
  assert.equal(restored.admin.id, legacyId);
  assert.equal(restored.admin.name, "عضو قبلی");
  assert.equal(restored.admin.role, "manager");
  assert.equal(restored.admin.isActive, true);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM requests")).rows[0].count, before);
});

test("the credential provisioner refuses non-interactive password input before opening a database", () => {
  const result = spawnSync(process.execPath, [join(__dirname, "../dist/auth/admin-cli.js")], { input: "not-a-real-password\n", encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /interactive terminal/);
  assert.ok(!result.stdout.includes("not-a-real-password"));
});

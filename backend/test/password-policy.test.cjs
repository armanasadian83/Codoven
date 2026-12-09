const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { createApplication } = require("../dist/app.js");
const { AuthService } = require("../dist/auth/auth.service.js");
const { DatabaseService } = require("../dist/database/database.service.js");

const origin = "http://localhost:3000";
const minimumPassword = "Eight#84";
const shortPassword = "Short#7";
const maximumPassword = "L".repeat(128);
const oversizedPassword = "L".repeat(129);
let app, base, db, manager, memberId;

async function call(path, { method = "GET", body, session, expected = 200 } = {}) {
  const response = await fetch(base + "/api/v1" + path, {
    method,
    headers: {
      Origin: origin,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Cookie: session.cookie, "X-CSRF-Token": session.csrfToken } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return { data, response };
}

async function login(email, password) {
  const { data, response } = await call("/auth/login", { method: "POST", body: { email, password } });
  return { ...data, cookie: response.headers.get("set-cookie").split(";")[0] };
}

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.DB_AUTO_MIGRATE = "true";
  app = await createApplication({ quiet: true });
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
  db = app.get(DatabaseService);
  await app.get(AuthService).provisionManager("policy-manager@example.test", "مدیر آزمون", "Policy-manager-passphrase");
  manager = await login("policy-manager@example.test", "Policy-manager-passphrase");
});

after(async () => { await app?.close(); });

test("admin creation accepts 8 and 128 characters and rejects 7 and 129", async () => {
  const create = (email, password, expected) => call("/admins", {
    method: "POST", session: manager, expected,
    body: { name: "عضو آزمون", email, role: "admin", password },
  });
  await create("policy-short@example.test", shortPassword, 400);
  await create("policy-oversized@example.test", oversizedPassword, 400);
  const minimum = await create("policy-member@example.test", minimumPassword, 201);
  memberId = minimum.data.id;
  assert.equal((await login("policy-member@example.test", minimumPassword)).admin.id, memberId);
  const maximum = await create("policy-maximum@example.test", maximumPassword, 201);
  assert.equal((await login("policy-maximum@example.test", maximumPassword)).admin.id, maximum.data.id);
});

test("manager resets and self-service changes enforce the same bounds and revoke sessions", async () => {
  let member = await login("policy-member@example.test", minimumPassword);
  for (const password of [shortPassword, oversizedPassword]) {
    await call("/admins/" + memberId, { method: "PATCH", session: manager, body: { password }, expected: 400 });
  }
  assert.equal((await call("/auth/me", { session: member })).data.admin.id, memberId);

  const resetPassword = "Reset#84";
  await call("/admins/" + memberId, { method: "PATCH", session: manager, body: { password: resetPassword } });
  await call("/auth/me", { session: member, expected: 401 });
  member = await login("policy-member@example.test", resetPassword);

  for (const newPassword of [shortPassword, oversizedPassword]) {
    await call("/auth/password", { method: "PUT", session: member, body: { currentPassword: resetPassword, newPassword }, expected: 400 });
  }
  assert.equal((await call("/auth/me", { session: member })).data.admin.id, memberId);

  const newPassword = "Changed8";
  const changed = await call("/auth/password", { method: "PUT", session: member, body: { currentPassword: resetPassword, newPassword } });
  assert.match(changed.response.headers.get("set-cookie"), /Max-Age=0/);
  await call("/auth/me", { session: member, expected: 401 });
  assert.equal((await login("policy-member@example.test", newPassword)).admin.id, memberId);
});

test("local manager provisioning enforces 8–128 characters before writing credentials", async () => {
  const auth = app.get(AuthService);
  const email = "policy-provision@example.test";
  for (const password of [shortPassword, oversizedPassword]) {
    await assert.rejects(auth.provisionManager(email, "مدیر محلی", password), (error) => error.getStatus() === 400);
  }
  assert.equal((await db.query("SELECT count(*)::int AS count FROM admins WHERE email=$1", [email])).rows[0].count, 0);

  await auth.provisionManager(email, "مدیر محلی", minimumPassword);
  const minimum = await login(email, minimumPassword);
  assert.equal(minimum.admin.role, "manager");
  assert.equal(minimum.admin.isActive, true);

  await auth.provisionManager(email, "مدیر محلی", maximumPassword);
  await call("/auth/me", { session: minimum, expected: 401 });
  assert.equal((await login(email, maximumPassword)).admin.id, minimum.admin.id);
});

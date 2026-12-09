const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { createApplication } = require("../dist/app.js");
const { AuthService } = require("../dist/auth/auth.service.js");
const { DatabaseService } = require("../dist/database/database.service.js");

const webOrigin = "http://localhost:3000";
const password = "Delete-test-passphrase-2026";
let app, base, db, directory, manager, staff, otherManager;
let fixtureNumber = 0;
let deletedId, retainedId;

async function call(path, {
  method = "GET", body, session, expected = 200,
  origin = webOrigin, csrf = session?.csrfToken, headers = {},
} = {}) {
  const response = await fetch(base + "/api/v1" + path, {
    method,
    headers: {
      ...(origin === null ? {} : { Origin: origin }),
      ...(body === undefined && method !== "DELETE" ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Cookie: session.cookie } : {}),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  assert.equal(response.status, expected, JSON.stringify(data));
  return { data, text, response };
}

async function login(email) {
  const { data, response } = await call("/auth/login", {
    method: "POST", body: { email, password },
  });
  return { ...data, cookie: response.headers.get("set-cookie").split(";")[0] };
}

async function fixture(name, serviceIds = ["website", "crm"]) {
  const number = ++fixtureNumber;
  const { data } = await call("/requests", {
    method: "POST", expected: 201,
    body: {
      name, phone: "+1202555" + String(100 + number).padStart(4, "0"),
      description: "درخواست آزمایشی مستقل برای بررسی حذف دائمی و سوابق وابسته",
      serviceIds, submissionKey: randomUUID(),
    },
  });
  return data.id;
}

async function start() {
  app = await createApplication({ quiet: true });
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
  db = app.get(DatabaseService);
}

before(async () => {
  delete process.env.DATABASE_URL;
  directory = await mkdtemp(join(tmpdir(), "codoven-delete-test-"));
  process.env.PGLITE_DATA_DIR = join(directory, "pglite");
  process.env.DB_AUTO_MIGRATE = "true";
  await start();
  const auth = app.get(AuthService);
  await auth.provisionManager("delete-manager@example.test", "مدیر حذف", password);
  await auth.provisionManager("delete-second@example.test", "مدیر دیگر", password);
  manager = await login("delete-manager@example.test");
  otherManager = await login("delete-second@example.test");
  await call("/admins", {
    method: "POST", session: manager, expected: 201,
    body: { name: "عضو تیم", email: "delete-staff@example.test", role: "admin", password },
  });
  staff = await login("delete-staff@example.test");
});

after(async () => {
  await app?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

test("permanent deletion requires a manager session, CSRF, a trusted Origin and JSON", async () => {
  const id = await fixture("درخواست محافظت‌شده");
  const path = "/requests/" + id;
  await call(path, { method: "DELETE", expected: 401 });
  await call(path, { method: "DELETE", session: staff, expected: 403 });
  await call(path, { method: "DELETE", session: manager, csrf: null, expected: 403 });
  await call(path, { method: "DELETE", session: manager, csrf: "wrong", expected: 403 });
  await call(path, { method: "DELETE", session: manager, csrf: otherManager.csrfToken, expected: 403 });
  await call(path, { method: "DELETE", session: manager, origin: null, expected: 403 });
  await call(path, { method: "DELETE", session: manager, origin: "https://attacker.example", expected: 403 });
  await call(path, { method: "DELETE", session: manager, headers: { "Sec-Fetch-Site": "cross-site" }, expected: 403 });
  await call(path, { method: "DELETE", session: manager, headers: { "Content-Type": "text/plain" }, expected: 415 });
  assert.equal((await call(path, { session: manager })).data.id, id);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM request_history WHERE request_id=$1", [id])).rows[0].count, 1);
});

test("only valid existing request UUIDs can be deleted", async () => {
  const id = await fixture("درخواست معتبر باقی‌مانده");
  await call("/requests/not-a-uuid", { method: "DELETE", session: manager, expected: 400 });
  await call("/requests/" + encodeURIComponent("' OR 1=1 --"), { method: "DELETE", session: manager, expected: 400 });
  await call("/requests/" + randomUUID(), { method: "DELETE", session: manager, expected: 404 });
  assert.equal((await call("/requests/" + id, { session: manager })).data.id, id);
});

test("manager deletion cascades request data, preserves unrelated records and refreshes aggregates", async () => {
  deletedId = await fixture("شرکت حذف‌شونده");
  retainedId = await fixture("شرکت باقی‌مانده", ["cms"]);
  await call("/requests/" + deletedId, { method: "PATCH", session: manager, body: { status: "completed", internalNote: "یادداشت آزمایشی حذف" } });
  const previous = (await call("/dashboard", { session: manager })).data;
  const previousList = (await call("/requests?page=1&pageSize=50", { session: manager })).data;
  const serviceCount = (snapshot, id) => snapshot.serviceBreakdown.find((item) => item.serviceId === id).count;
  assert.equal((await db.query("SELECT count(*)::int AS count FROM request_services WHERE request_id=$1", [deletedId])).rows[0].count, 2);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM request_history WHERE request_id=$1", [deletedId])).rows[0].count, 2);

  // The actual frontend sends a bodyless DELETE with application/json.
  const removed = await call("/requests/" + deletedId, { method: "DELETE", session: manager, expected: 204 });
  assert.equal(removed.text, "");
  for (const [sql, label] of [
    ["SELECT count(*)::int AS count FROM requests WHERE id=$1", "request"],
    ["SELECT count(*)::int AS count FROM request_services WHERE request_id=$1", "service links"],
    ["SELECT count(*)::int AS count FROM request_history WHERE request_id=$1", "history"],
  ]) {
    assert.equal((await db.query(sql, [deletedId])).rows[0].count, 0, label);
  }
  const retained = (await call("/requests/" + retainedId, { session: staff })).data;
  assert.equal(retained.services[0].id, "cms");
  assert.equal(retained.history.length, 1);
  const currentList = (await call("/requests?page=1&pageSize=50", { session: manager })).data;
  assert.equal(currentList.total, previousList.total - 1);
  assert.ok(!currentList.items.some((request) => request.id === deletedId));
  assert.ok(currentList.items.some((request) => request.id === retainedId));
  const current = (await call("/dashboard", { session: manager })).data;
  assert.equal(current.totalRequests, previous.totalRequests - 1);
  assert.equal(current.completedRequests, previous.completedRequests - 1);
  assert.equal(serviceCount(current, "website"), serviceCount(previous, "website") - 1);
  assert.equal(serviceCount(current, "crm"), serviceCount(previous, "crm") - 1);
  assert.equal(serviceCount(current, "cms"), serviceCount(previous, "cms"));
  assert.equal(current.totalAdmins, previous.totalAdmins);
  assert.equal((await call("/services")).data.items.length, 7);
  await call("/requests/" + deletedId, { session: manager, expected: 404 });
  await call("/requests/" + deletedId, { method: "DELETE", session: manager, expected: 404 });
});

test("a manager whose access changes while deletion is queued cannot delete", async () => {
  const id = await fixture("درخواست بدون تغییر دسترسی");
  const original = db.transaction.bind(db);
  let release, entered, timer;
  const pending = new Promise((resolve) => { release = resolve; });
  const ready = new Promise((resolve) => { entered = resolve; });
  let delayed = false;
  db.transaction = async (callback) => {
    if (!delayed) { delayed = true; entered(); await pending; }
    return original(callback);
  };
  try {
    const deleting = call("/requests/" + id, { method: "DELETE", session: otherManager, expected: 401 });
    await Promise.race([ready, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Deletion did not reach transaction")), 10000); })]);
    await call("/admins/" + otherManager.admin.id, { method: "PATCH", session: manager, body: { role: "admin" } });
    release();
    await deleting;
    assert.equal((await call("/requests/" + id, { session: manager })).data.id, id);
  } finally { db.transaction = original; clearTimeout(timer); release(); }
});

test("deleted data stays absent across file-backed API restarts", async () => {
  await app.close();
  app = undefined;
  await start();
  await call("/requests/" + deletedId, { session: manager, expected: 404 });
  assert.equal((await call("/requests/" + retainedId, { session: manager })).data.id, retainedId);
  for (const sql of [
    "SELECT count(*)::int AS count FROM requests WHERE id=$1",
    "SELECT count(*)::int AS count FROM request_services WHERE request_id=$1",
    "SELECT count(*)::int AS count FROM request_history WHERE request_id=$1",
  ]) assert.equal((await db.query(sql, [deletedId])).rows[0].count, 0);
});

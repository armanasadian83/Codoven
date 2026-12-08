const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { createApplication } = require("../dist/app.js");
const { AuthService } = require("../dist/auth/auth.service.js");

let app;
let origin;
let adminId;
let requestId;
let cookie;
let csrf;
const submissionKey = randomUUID();
const initialRequest = {
  name: " شرکت نمونه ", phone: "۰۹۱۲-۳۴۵ ۶۷۸۹",
  serviceIds: ["website", "crm"], description: "سامان‌دهی درخواست‌ها و فرایندهای فروش شرکت",
  submissionKey,
};

async function call(path, { method = "GET", body, expected = 200 } = {}) {
  const response = await fetch(`${origin}/api/v1${path}`, {
    method,
    headers: { Origin: "http://localhost:3000", ...(cookie ? { Cookie: cookie, "X-CSRF-Token": csrf } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
}

async function authenticate(target) {
  await target.get(AuthService).provisionManager("bootstrap@example.test", "مدیر اصلی", "Secure-test-passphrase-2026");
  const response = await fetch(`${origin}/api/v1/auth/login`, { method: "POST", headers: { Origin: "http://localhost:3000", "Content-Type": "application/json" }, body: JSON.stringify({ email: "bootstrap@example.test", password: "Secure-test-passphrase-2026" }) });
  assert.equal(response.status, 200);
  cookie = response.headers.get("set-cookie").split(";")[0];
  csrf = (await response.json()).csrfToken;
}

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.DB_AUTO_MIGRATE = "true";
  app = await createApplication({ quiet: true });
  await app.listen(0, "127.0.0.1");
  origin = await app.getUrl();
  await authenticate(app);
});

after(async () => { await app?.close(); });

test("starts with real database health, canonical services, and empty management records", async () => {
  assert.deepEqual(await call("/health"), { status: "ok" });
  const services = await call("/services");
  assert.deepEqual(services.items.map((service) => service.id), ["website", "telegram", "ai", "mobile", "wordpress", "cms", "crm"]);
  const dashboard = await call("/dashboard");
  assert.equal(dashboard.totalRequests, 0);
  assert.equal(dashboard.totalAdmins, 1);
  assert.equal(dashboard.serviceBreakdown.length, 7);
  assert.ok(dashboard.serviceBreakdown.every((item) => item.count === 0));
  assert.deepEqual(dashboard.recentRequests, []);
});

test("validates public requests and rejects unknown fields", async () => {
  for (const body of [
    { ...initialRequest, name: "1" },
    { ...initialRequest, phone: "abc" },
    { ...initialRequest, serviceIds: [] },
    { ...initialRequest, serviceIds: ["website", "website"] },
    { ...initialRequest, serviceIds: ["unknown"] },
    { ...initialRequest, description: "short" },
    { ...initialRequest, status: "completed" },
  ]) {
    const error = await call("/requests", { method: "POST", body, expected: 400 });
    assert.equal(error.statusCode, 400);
    assert.ok(Array.isArray(error.message));
  }
  assert.equal((await call("/dashboard")).totalRequests, 0);
});

test("creates normalized requests atomically and persists initial status history", async () => {
  const created = await call("/requests", { method: "POST", body: initialRequest, expected: 201 });
  requestId = created.id;
  assert.match(requestId, /^[0-9a-f-]{36}$/);
  assert.ok(created.createdAt);
  assert.deepEqual(Object.keys(created).sort(), ["createdAt", "id"]);
  const detail = await call(`/requests/${requestId}`);
  assert.equal(detail.name, "شرکت نمونه");
  assert.equal(detail.phone, "09123456789");
  assert.equal(detail.status, "new");
  assert.equal(detail.internalNote, "");
  assert.equal(detail.assignedAdmin, null);
  assert.equal(detail.services.length, 2);
  assert.equal(detail.history.length, 1);
  assert.equal(detail.history[0].fromStatus, null);
  assert.equal(detail.history[0].toStatus, "new");
});

test("handles retry idempotency including parallel replays and mismatched payloads", async () => {
  const duplicate = await call("/requests", {
    method: "POST", expected: 201,
    body: { ...initialRequest, phone: "09123456789", serviceIds: ["crm", "website"] },
  });
  assert.equal(duplicate.id, requestId);
  const concurrentKey = randomUUID();
  const replies = await Promise.all([1, 2, 3].map(() => call("/requests", {
    method: "POST", expected: 201, body: { ...initialRequest, submissionKey: concurrentKey },
  })));
  assert.ok(replies.every((reply) => reply.id === replies[0].id));
  await call("/requests", { method: "POST", body: { ...initialRequest, description: "اطلاعات متفاوت برای همان شناسه ارسال" }, expected: 409 });
  assert.equal((await call("/dashboard")).totalRequests, 2);
});

test("supports requests without retry keys, search, filters, bounded pagination and dashboard totals", async () => {
  await call("/requests", {
    method: "POST", expected: 201,
    body: { name: "فروشگاه دوم", phone: "+۹۸۹۱۲۱۲۳۴۵۶۷", serviceIds: ["telegram"], description: "ربات پاسخ‌گویی به سفارش‌های فروشگاه" },
  });
  const all = await call("/requests?page=1&pageSize=2");
  assert.equal(all.items.length, 2);
  assert.equal(all.total, 3);
  assert.equal(all.pageSize, 2);
  const second = await call("/requests?page=2&pageSize=2");
  assert.equal(second.items.length, 1);
  assert.notEqual(all.items[0].id, second.items[0].id);
  assert.equal((await call(`/requests?q=${encodeURIComponent("۰۹۱۲۳۴۵۶۷۸۹")}`)).total, 2);
  assert.equal((await call(`/requests?q=${encodeURIComponent("فروشگاه")}&serviceId=telegram&status=new`)).total, 1);
  assert.equal((await call("/requests?serviceId=mobile")).total, 0);
  await call("/requests?pageSize=51", { expected: 400 });
  await call("/requests?page=0", { expected: 400 });
  await call("/requests?status=unknown", { expected: 400 });
  const dashboard = await call("/dashboard");
  assert.equal(dashboard.totalRequests, 3);
  assert.equal(dashboard.newRequests, 3);
  assert.equal(dashboard.serviceBreakdown.find((item) => item.serviceId === "crm").count, 2);
  assert.equal(dashboard.recentRequests.length, 3);
});

test("creates and edits admin management records with normalized unique emails", async () => {
  const admin = await call("/admins", {
    method: "POST", expected: 201,
    body: { name: "مدیر نمونه", email: " MANAGER@EXAMPLE.COM ", phone: "۰۹۱۲ ۱۱۱ ۲۲۳۳", role: "manager" },
  });
  adminId = admin.id;
  assert.equal(admin.email, "manager@example.com");
  assert.equal(admin.phone, "09121112233");
  assert.equal(admin.isActive, true);
  assert.ok(!("password" in admin));
  await call("/admins", { method: "POST", expected: 409, body: { name: "مدیر دیگر", email: "Manager@Example.Com", role: "admin" } });
  await call("/admins", { method: "POST", expected: 400, body: { name: "مدیر دیگر", email: "other@example.com", role: "owner" } });
  await call("/admins", { method: "POST", expected: 400, body: { name: "مدیر دیگر", email: "other@example.com", role: "admin", password: "short" } });
  assert.equal((await call("/admins?q=manager&isActive=true")).total, 1);
  await call("/admins?isActive=invalid", { expected: 400 });
  const updated = await call(`/admins/${adminId}`, { method: "PATCH", body: { name: "مدیر فروش", role: "admin", phone: "" } });
  assert.equal(updated.name, "مدیر فروش");
  assert.equal(updated.phone, "");
  assert.equal(updated.role, "admin");
});

test("updates status, notes and active assignments transactionally with history", async () => {
  const updated = await call(`/requests/${requestId}`, { method: "PATCH", body: {
    status: "in_progress", assignedAdminId: adminId, internalNote: " هماهنگی جلسه نیازسنجی ",
  } });
  assert.equal(updated.status, "in_progress");
  assert.equal(updated.internalNote, "هماهنگی جلسه نیازسنجی");
  assert.deepEqual(updated.assignedAdmin, { id: adminId, name: "مدیر فروش" });
  assert.equal(updated.history.length, 2);
  assert.equal(updated.history[1].fromStatus, "new");
  assert.equal(updated.history[1].toStatus, "in_progress");
  const same = await call(`/requests/${requestId}`, { method: "PATCH", body: { status: "in_progress" } });
  assert.equal(same.history.length, 2);
  await call(`/admins/${adminId}`, { method: "PATCH", body: { isActive: false } });
  await call(`/requests/${requestId}`, { method: "PATCH", body: { assignedAdminId: adminId, status: "completed" }, expected: 400 });
  assert.equal((await call(`/requests/${requestId}`)).status, "in_progress");
  const completed = await call(`/requests/${requestId}`, { method: "PATCH", body: { assignedAdminId: null, status: "completed" } });
  assert.equal(completed.assignedAdmin, null);
  assert.equal(completed.history.length, 3);
  assert.equal((await call("/admins?isActive=false")).total, 1);
  const dashboard = await call("/dashboard");
  assert.equal(dashboard.completedRequests, 1);
  assert.equal(dashboard.inProgressRequests, 0);
  assert.equal(dashboard.totalAdmins, 2);
  assert.equal(dashboard.activeAdmins, 1);
});

test("returns safe client errors for missing records, invalid IDs and empty patches", async () => {
  await call("/requests/not-a-uuid", { expected: 400 });
  await call(`/requests/${randomUUID()}`, { expected: 404 });
  await call(`/requests/${requestId}`, { method: "PATCH", body: {}, expected: 400 });
  await call(`/requests/${requestId}`, { method: "PATCH", body: { assignedAdminId: randomUUID() }, expected: 400 });
  await call(`/requests/${requestId}`, { method: "PATCH", body: { internalNote: "a".repeat(4001) }, expected: 400 });
  await call(`/admins/${adminId}`, { method: "PATCH", body: {}, expected: 400 });
  const error = await call(`/admins/${randomUUID()}`, { method: "PATCH", body: { isActive: false }, expected: 404 });
  assert.deepEqual(Object.keys(error).sort(), ["message", "statusCode"]);
  assert.ok(!JSON.stringify(error).includes("SELECT"));
});

test("persists real records across file-backed database restarts and reruns migrations safely", async () => {
  const directory = await mkdtemp(join(tmpdir(), "codoven-api-test-"));
  let diskApp;
  const previous = origin;
  const previousCookie = cookie;
  const previousCsrf = csrf;
  try {
    process.env.PGLITE_DATA_DIR = join(directory, "fresh", "nested", "pglite");
    diskApp = await createApplication({ quiet: true });
    await diskApp.listen(0, "127.0.0.1");
    origin = await diskApp.getUrl();
    await authenticate(diskApp);
    const created = await call("/requests", { method: "POST", expected: 201, body: initialRequest });
    await diskApp.close();
    diskApp = undefined;
    diskApp = await createApplication({ quiet: true });
    await diskApp.listen(0, "127.0.0.1");
    origin = await diskApp.getUrl();
    assert.equal((await call(`/requests/${created.id}`)).phone, "09123456789");
    assert.equal((await call("/dashboard")).totalRequests, 1);
    assert.equal((await call("/services")).items.length, 7);
  } finally {
    await diskApp?.close();
    origin = previous;
    cookie = previousCookie;
    csrf = previousCsrf;
    process.env.PGLITE_DATA_DIR = "memory://";
    await rm(directory, { recursive: true, force: true });
  }
});

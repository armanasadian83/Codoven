const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { randomUUID } = require("node:crypto");
require("reflect-metadata");
const { DatabaseService } = require("../dist/database/database.service.js");
const { AdminsRepository } = require("../dist/admins/admins.repository.js");
const { RequestsRepository } = require("../dist/requests/requests.repository.js");

let db;
let admins;
let requests;
let firstAdmin;
let literalAdmin;
let firstRequest;
let secondRequest;
const hostileText = "%' OR 1=1; DROP TABLE admins; --";
const listQuery = (overrides = {}) => ({ page: 1, pageSize: 10, ...overrides });

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.DB_AUTO_MIGRATE = "true";
  db = new DatabaseService();
  await db.onModuleInit();
  admins = new AdminsRepository(db);
  requests = new RequestsRepository(db);
  firstAdmin = await admins.create({ name: "مسئول فروش", email: "sales@example.test", phone: "09121112233", role: "manager" });
  literalAdmin = await admins.create({ name: "گروه 100%_A", email: "literal@example.test", role: "admin" });
  const inactive = await admins.create({ name: "مسئول مالی", email: "finance@example.test", role: "admin" });
  await admins.update(inactive.id, { isActive: false });
  const insert = (data) => db.transaction((executor) => requests.insert({ ...data, submissionKey: randomUUID() }, "a".repeat(64), executor));
  firstRequest = await insert({ name: "سفارش 100%_A", phone: "09121112233", serviceIds: ["website", "crm"], description: "درخواست راهکار سازمانی برای تیم فروش" });
  secondRequest = await insert({ name: "مجموعه جنوب", phone: "09123334455", serviceIds: ["website"], description: "وب‌سایت متصل به فرایندهای شرکت" });
  await insert({ name: "تیم غرب", phone: "+989125556677", serviceIds: ["ai"], description: "اتصال هوش مصنوعی به فرایندهای تیم" });
  await db.transaction((executor) => requests.update(secondRequest.id, { status: "completed" }, executor));
});

after(async () => { await db?.onModuleDestroy(); });

test("admin search treats SQL-looking text and LIKE metacharacters as literal data", async () => {
  assert.equal((await admins.list({})).total, 3);
  assert.equal((await admins.list({ q: "SALES@EXAMPLE" })).items[0].id, firstAdmin.id);
  assert.equal((await admins.list({ q: "۰۹۱۲۱۱۱۲۲۳۳" })).items[0].id, firstAdmin.id);
  assert.equal((await admins.list({ q: hostileText })).total, 0);
  assert.equal((await admins.list({ q: "()" })).total, 0);
  for (const q of ["%", "_"]) {
    const result = await admins.list({ q });
    assert.deepEqual(result.items.map((row) => row.id), [literalAdmin.id]);
  }
  assert.equal((await admins.list({ q: "\\" })).total, 0);
  assert.equal((await admins.list({ isActive: false })).total, 1);
  assert.equal((await admins.list({ isActive: true })).total, 2);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM admins")).rows[0].count, 3);
});

test("static admin updates keep omitted values and preserve false and empty-string updates", async () => {
  const hostileName = "کنترل'); DROP TABLE admins; --";
  const changed = await admins.update(firstAdmin.id, { name: hostileName, isActive: false });
  assert.equal(changed.name, hostileName);
  assert.equal(changed.isActive, false);
  assert.equal(changed.email, firstAdmin.email);
  assert.equal(changed.role, "manager");
  assert.equal(changed.phone, firstAdmin.phone);
  const cleared = await admins.update(firstAdmin.id, { phone: "" });
  assert.equal(cleared.phone, "");
  assert.equal(cleared.isActive, false);
  assert.equal(cleared.name, hostileName);
  assert.equal((await admins.list({})).total, 3);
  await db.transaction(async (executor) => {
    const locked = await admins.findById(firstAdmin.id, executor, true);
    assert.equal(locked.name, hostileName);
  });
});

test("admin repository executor keeps profile changes within the caller's transaction", async () => {
  await assert.rejects(db.transaction(async (executor) => {
    const temporary = await admins.create({ name: "ادمین موقت", email: "rollback@example.test", role: "admin" }, executor);
    await admins.update(temporary.id, { phone: "09129998877" }, executor);
    assert.equal((await admins.list({ q: "rollback" }, executor)).total, 1);
    throw new Error("rollback probe");
  }), /rollback probe/);
  assert.equal((await admins.list({ q: "rollback" })).total, 0);
  assert.equal((await admins.list({})).total, 3);
});

test("request filters retain correct totals, Persian phone search and pagination without SQL composition", async () => {
  assert.equal((await requests.list(listQuery())).total, 3);
  assert.equal((await requests.list(listQuery({ q: "۰۹۱۲۱۱۱۲۲۳۳" }))).items[0].id, firstRequest.id);
  assert.equal((await requests.list(listQuery({ q: hostileText }))).total, 0);
  assert.equal((await requests.list(listQuery({ q: "()" }))).total, 0);
  for (const q of ["%", "_"]) {
    const result = await requests.list(listQuery({ q }));
    assert.deepEqual(result.items.map((row) => row.id), [firstRequest.id]);
  }
  assert.equal((await requests.list(listQuery({ serviceId: "website" }))).total, 2);
  assert.equal((await requests.list(listQuery({ serviceId: "website' OR 1=1 --" }))).total, 0);
  assert.equal((await requests.list(listQuery({ serviceId: "crm", q: "سفارش", status: "new" }))).total, 1);
  assert.equal((await requests.list(listQuery({ status: "completed" }))).items[0].id, secondRequest.id);
  const first = await requests.list(listQuery({ pageSize: 2 }));
  const last = await requests.list(listQuery({ pageSize: 2, page: 2 }));
  assert.equal(first.total, 3);
  assert.equal(first.items.length, 2);
  assert.equal(last.total, 3);
  assert.equal(last.items.length, 1);
  assert.ok(!first.items.some((row) => row.id === last.items[0].id));
  assert.equal((await requests.list(listQuery({ page: 20 }))).total, 3);
  assert.equal((await db.query("SELECT count(*)::int AS count FROM requests")).rows[0].count, 3);
});

test("request updates store hostile notes verbatim and distinguish clearing an assignee from omission", async () => {
  await db.transaction((executor) => requests.update(firstRequest.id, {
    status: "in_progress", assignedAdminId: literalAdmin.id, internalNote: hostileText,
  }, executor));
  const changed = await requests.findById(firstRequest.id);
  assert.equal(changed.internalNote, hostileText);
  assert.equal(changed.status, "in_progress");
  assert.equal(changed.assignedAdminId, literalAdmin.id);
  assert.equal(changed.name, "سفارش 100%_A");
  assert.equal(changed.services.length, 2);
  await db.transaction((executor) => requests.update(firstRequest.id, { internalNote: "" }, executor));
  const clearedNote = await requests.findById(firstRequest.id);
  assert.equal(clearedNote.internalNote, "");
  assert.equal(clearedNote.assignedAdminId, literalAdmin.id);
  assert.equal(clearedNote.status, "in_progress");
  await db.transaction((executor) => requests.update(firstRequest.id, { assignedAdminId: null }, executor));
  const clearedAssignee = await requests.findById(firstRequest.id);
  assert.equal(clearedAssignee.assignedAdminId, null);
  assert.equal(clearedAssignee.assignedAdmin, null);
  assert.equal(clearedAssignee.status, "in_progress");
  assert.equal(clearedAssignee.internalNote, "");
  assert.equal(clearedAssignee.history.length, 1);
});

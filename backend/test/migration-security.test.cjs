const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { mkdtemp, copyFile, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { DatabaseService } = require("../dist/database/database.service.js");
const { runMigrations, migrationsDirectory } = require("../dist/database/migrations.js");

test("the additive authentication migration preserves pre-auth admin and request records", async () => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DATA_DIR = "memory://";
  process.env.DB_AUTO_MIGRATE = "false";
  const directory = await mkdtemp(join(tmpdir(), "codoven-legacy-migration-"));
  const db = new DatabaseService();
  const adminId = randomUUID();
  const requestId = randomUUID();
  try {
    await copyFile(join(migrationsDirectory, "001_initial_schema.sql"), join(directory, "001_initial_schema.sql"));
    await db.onModuleInit();
    await runMigrations(db, directory);
    await db.query("INSERT INTO admins(id,name,email,role) VALUES($1,$2,$3,'manager')", [adminId, "مدیر قبلی", "legacy@example.test"]);
    await db.query("INSERT INTO requests(id,name,phone,description) VALUES($1,$2,$3,$4)", [requestId, "شرکت قبلی", "09123456789", "درخواست ثبت‌شده پیش از افزودن ورود امن"]);
    await db.query("INSERT INTO request_services(request_id,service_id) VALUES($1,'website')", [requestId]);
    await runMigrations(db);
    await runMigrations(db);
    const admin = (await db.query("SELECT id,name,email,role,password_hash FROM admins WHERE id=$1", [adminId])).rows[0];
    assert.deepEqual(admin, { id: adminId, name: "مدیر قبلی", email: "legacy@example.test", role: "manager", password_hash: null });
    assert.equal((await db.query("SELECT phone FROM requests WHERE id=$1", [requestId])).rows[0].phone, "09123456789");
    assert.equal((await db.query("SELECT service_id FROM request_services WHERE request_id=$1", [requestId])).rows[0].service_id, "website");
    assert.equal((await db.query("SELECT count(*)::int AS count FROM admin_sessions")).rows[0].count, 0);
    assert.equal((await db.query("SELECT count(*)::int AS count FROM schema_migrations")).rows[0].count, 2);
  } finally {
    await db.onModuleDestroy();
    await rm(directory, { recursive: true, force: true });
  }
});

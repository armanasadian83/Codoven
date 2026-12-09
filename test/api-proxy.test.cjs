const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");

let upstream;
let frontend;
let base;
let received;
let startup = "";
const session = "a".repeat(64);
const expiredCookie = "codoven_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0";
const requestId = "e7327331-349b-494b-8ab1-00a2242d1430";

async function unusedPort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

before(async () => {
  upstream = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    received = { path: request.url, method: request.method, headers: request.headers, body: Buffer.concat(chunks).toString() };
    response.setHeader("Content-Type", "application/json");
    if (request.url === "/api/v1/auth/logout") response.setHeader("Set-Cookie", expiredCookie);
    if (request.url === "/api/v1/auth/login") response.setHeader("Set-Cookie", `codoven_session=${session}; Path=/; HttpOnly; SameSite=Strict`);
    if (request.method === "DELETE" && request.url === `/api/v1/requests/${requestId}`) {
      response.writeHead(204).end();
    } else if (request.url === "/api/v1/dashboard?fail=1") {
      response.writeHead(500).end(JSON.stringify({ message: "private upstream exception" }));
    } else if (request.url === "/api/v1/requests?limited=1") {
      response.setHeader("Retry-After", "60");
      response.writeHead(429).end(JSON.stringify({ message: "rate limited" }));
    } else response.end(JSON.stringify({ ok: true }));
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const port = await unusedPort();
  base = `http://127.0.0.1:${port}`;
  frontend = spawn(process.execPath, [path.join(__dirname, "../node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, NODE_ENV: "production", NEST_API_URL: `http://127.0.0.1:${upstream.address().port}/api/v1` },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  frontend.stdout.on("data", (value) => { startup = (startup + value).slice(-6000); });
  frontend.stderr.on("data", (value) => { startup = (startup + value).slice(-6000); });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (frontend.exitCode !== null) throw new Error(`Next.js exited: ${startup}`);
    try { if ((await fetch(base + "/api/backend/health")).ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Build first with npm run build. Server did not become ready: ${startup}`);
});

after(async () => {
  if (frontend && frontend.exitCode === null) {
    const stopped = new Promise((resolve) => frontend.once("exit", resolve));
    frontend.kill("SIGTERM");
    await stopped;
  }
  if (upstream) await new Promise((resolve) => upstream.close(resolve));
});

const send = (route, options = {}) => fetch(base + "/api/backend/" + route, options);
const writeHeaders = () => ({ Origin: base, "Content-Type": "application/json" });

test("proxy allows only known API paths and methods and marks responses private", async () => {
  assert.equal((await send("unknown")).status, 404);
  assert.equal((await send("auth/register", { method: "POST", headers: writeHeaders(), body: "{}" })).status, 404);
  assert.equal((await send("admins/not-a-uuid", { method: "PATCH", headers: writeHeaders(), body: "{}" })).status, 404);
  assert.equal((await send("requests", { method: "DELETE" })).status, 404);
  const response = await send("health");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("x-powered-by"), null);
});

test("proxy refuses missing origins, cross-site writes and non-JSON bodies", async () => {
  assert.equal((await send("auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 403);
  assert.equal((await send("auth/login", { method: "POST", headers: { ...writeHeaders(), "Sec-Fetch-Site": "cross-site" }, body: "{}" })).status, 403);
  assert.equal((await send("auth/login", { method: "POST", headers: { Origin: base, "Content-Type": "text/plain" }, body: "{}" })).status, 415);
});

test("proxy permits DELETE only for one request UUID and preserves its security headers and empty response", async () => {
  for (const route of ["requests", "requests/not-a-uuid", `admins/${requestId}`, `requests/${requestId}/history`]) {
    assert.equal((await send(route, { method: "DELETE", headers: writeHeaders() })).status, 404);
  }
  const route = `requests/${requestId}`;
  assert.equal((await send(route, { method: "DELETE", headers: { "Content-Type": "application/json" } })).status, 403);
  assert.equal((await send(route, { method: "DELETE", headers: { ...writeHeaders(), "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.equal((await send(route, { method: "DELETE", headers: { Origin: base, "Content-Type": "text/plain" } })).status, 415);
  const response = await send(route, {
    method: "DELETE",
    headers: {
      ...writeHeaders(), Cookie: `other_secret=private; __Host-codoven_session=${session}`,
      "X-CSRF-Token": "d".repeat(43), "X-Admin-Role": "manager", Authorization: "Bearer forged",
    },
  });
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.equal(received.path, `/api/v1/${route}`);
  assert.equal(received.method, "DELETE");
  assert.equal(received.headers.cookie, `__Host-codoven_session=${session}`);
  assert.equal(received.headers["x-csrf-token"], "d".repeat(43));
  assert.equal(received.headers.origin, base);
  assert.equal(received.headers.authorization, undefined);
  assert.equal(received.headers["x-admin-role"], undefined);
});

test("proxy forwards only its own session cookie and CSRF header, never identity or IP claims", async () => {
  const response = await send("auth/logout", {
    method: "POST",
    headers: {
      ...writeHeaders(), Cookie: `other_secret=private; codoven_session=${session}`,
      "X-CSRF-Token": "b".repeat(64), Authorization: "Bearer forged",
      "X-Forwarded-For": "1.2.3.4", "X-Real-IP": "1.2.3.4", "X-Admin-Role": "manager",
    }, body: "{}",
  });
  assert.equal(response.status, 200);
  assert.equal(received.headers.cookie, `codoven_session=${session}`);
  assert.equal(received.headers["x-csrf-token"], "b".repeat(64));
  assert.equal(received.headers.origin, base);
  for (const header of ["authorization", "x-forwarded-for", "x-real-ip", "x-admin-role"]) assert.equal(received.headers[header], undefined);
  assert.equal(response.headers.getSetCookie()[0], expiredCookie);
  const login = await send("auth/login", { method: "POST", headers: writeHeaders(), body: "{}" });
  assert.match(login.headers.getSetCookie()[0], /HttpOnly; SameSite=Strict/);
  const secure = await send("health", { headers: { Cookie: `__Host-codoven_session=${session}; unrelated=private` } });
  assert.equal(secure.status, 200);
  assert.equal(received.headers.cookie, `__Host-codoven_session=${session}`);
  assert.equal((await send("auth/me", { headers: { Cookie: `codoven_session=${session}; codoven_session=${session}` } })).status, 401);
});

test("proxy enforces byte limits for advertised and chunked request bodies", async () => {
  const body = JSON.stringify({ description: "x".repeat(32_100) });
  assert.equal((await send("requests", { method: "POST", headers: writeHeaders(), body })).status, 413);
  const status = await new Promise((resolve, reject) => {
    const request = http.request(base + "/api/backend/requests", { method: "POST", headers: { ...writeHeaders(), "Transfer-Encoding": "chunked" } }, (response) => {
      response.resume(); response.on("end", () => resolve(response.statusCode));
    });
    request.on("error", reject);
    request.write(body.slice(0, 16_000)); request.end(body.slice(16_000));
  });
  assert.equal(status, 413);
});

test("proxy supports authenticated password changes, hides server errors and preserves retry hints", async () => {
  assert.equal((await send("auth/password", { method: "PUT", headers: writeHeaders(), body: "{}" })).status, 200);
  assert.equal(received.method, "PUT");
  const failed = await send("dashboard?fail=1");
  assert.equal(failed.status, 503);
  assert.doesNotMatch(await failed.text(), /private upstream exception/);
  const limited = await send("requests?limited=1");
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
});

const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const project = path.join(__dirname, "..");
const fixtureEntry = "portal-" + "a".repeat(32);
const rotatedEntry = "portal-" + "b".repeat(32);
const fixtureBase = "/" + fixtureEntry;
const requestId = "e7327331-349b-494b-8ab1-00a2242d1430";
const servers = [];
let upstream;
let configured;

async function unusedPort() {
  const listener = net.createServer();
  await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function startFrontend(entry) {
  const port = await unusedPort();
  const base = `http://127.0.0.1:${port}`;
  let startup = "";
  let spawnError;
  const child = spawn(process.execPath, [path.join(project, "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: project,
    env: { ...process.env, NODE_ENV: "production", ADMIN_PANEL_ENTRY: entry, NEST_API_URL: `http://127.0.0.1:${upstream.address().port}/api/v1` },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const server = { child, base };
  servers.push(server);
  child.on("error", (error) => { spawnError = error; });
  child.stdout.on("data", (value) => { startup = (startup + value).slice(-6000); });
  child.stderr.on("data", (value) => { startup = (startup + value).slice(-6000); });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null) throw new Error(`Next.js exited: ${startup}`);
    try {
      const response = await fetch(base + "/api/backend/health", { signal: AbortSignal.timeout(1000) });
      await response.text();
      if (response.ok) return server;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Build first with npm run build. Server did not become ready: ${startup}`);
}

async function stopFrontend(server) {
  if (!server || server.child.exitCode !== null || server.child.signalCode !== null) return;
  const stopped = new Promise((resolve) => server.child.once("exit", resolve));
  server.child.kill("SIGTERM");
  await stopped;
}

const get = (server, pathname, options = {}) => fetch(server.base + pathname, { redirect: "manual", signal: AbortSignal.timeout(10_000), ...options });

function assertBrandedNotFound(response, html, pathname, serverRendered) {
  assert.match(response.headers.get("content-type") || "", /text\/html/i, pathname + " must render an HTML page");
  if (serverRendered) {
    // Early proxy responses must work without the app hydrating in the browser.
    assert.ok(/<h1\b[^>]*>این صفحه پیدا نشد\.<\/h1>/.test(html), pathname + " must server-render the branded heading");
    assert.ok(/<a\b[^>]*href=["']\/["']/.test(html), pathname + " needs a working route back home");
    assert.ok(/<a\b[^>]*href=["']\/services["']/.test(html), pathname + " needs a route to the public services");
  } else {
    // Native Next.js fallbacks may carry their markup in the streamed RSC
    // payload. Browser QA verifies those fallbacks actually hydrate and render.
    const references = html.replace(/\\+u003c/gi, "<").replace(/\\+u003e/gi, ">").replace(/\\+"/g, '"');
    assert.ok(html.includes("این صفحه پیدا نشد."), pathname + " must contain the branded fallback");
    assert.ok(/<a\b[^>]*href=["']\/["']/.test(references) || references.includes('"href":"/"'), pathname + " needs a home link reference");
    assert.ok(/<a\b[^>]*href=["']\/services["']/.test(references) || references.includes('"href":"/services"'), pathname + " needs a services link reference");
  }
  assert.ok(html.includes("codoven-icon.svg"), pathname + " must display the Codoven brand");
  assert.ok(Buffer.byteLength(html, "utf8") > 512, pathname + " must have a body instead of a browser-generated error page");
}

async function assertHidden(server, pathname, options) {
  const { serverRendered = true, ...requestOptions } = options || {};
  const response = await get(server, pathname, requestOptions);
  assert.equal(response.status, 404, pathname);
  assert.equal(response.headers.get("location"), null, pathname + " must not disclose a replacement URL");
  const html = await response.text();
  // An error may reflect the URL the caller already supplied; it must never
  // teach a caller a different entry that was absent from that request.
  if (!pathname.includes(fixtureEntry)) assert.ok(!html.includes(fixtureEntry), pathname + " leaked the configured entry");
  if (!pathname.includes(rotatedEntry)) assert.ok(!html.includes(rotatedEntry), pathname + " leaked the rotated entry");
  assert.doesNotMatch(html, /id=["']login-(?:email|password)["']/);
  if ((!requestOptions.method || requestOptions.method === "GET") && !new Headers(requestOptions.headers).has("RSC")) {
    assertBrandedNotFound(response, html, pathname, serverRendered);
  }
}

before(async () => {
  upstream = http.createServer((request, response) => {
    response.setHeader("Content-Type", "application/json");
    if (request.url === "/api/v1/health") response.end(JSON.stringify({ status: "ok" }));
    else response.writeHead(401).end(JSON.stringify({ message: "Unauthorized" }));
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  configured = await startFrontend(fixtureEntry);
});

after(async () => {
  await Promise.all(servers.map(stopFrontend));
  if (upstream) await new Promise((resolve) => upstream.close(resolve));
});

test("return destinations stay within the configured admin screens and preserve safe request selections", () => {
  // The actual pure TypeScript helper is loaded by Node, not reproduced in the test.
  const script = `
    const assert = require('node:assert/strict');
    const { adminRoutes, safeAdminDestination } = require(${JSON.stringify(path.join(project, "lib/admin/navigation.ts"))});
    const base = ${JSON.stringify(fixtureBase)};
    const id = ${JSON.stringify(requestId)};
    assert.deepEqual(adminRoutes(base), {
      dashboard: base, login: base + '/login', requests: base + '/requests', admins: base + '/admins'
    });
    for (const pathname of [base, base + '/requests', base + '/admins']) {
      assert.equal(safeAdminDestination(pathname, base, 'manager'), pathname);
    }
    assert.equal(safeAdminDestination(base + '/requests?request=' + id + '&next=https://evil.example', base, 'manager'), base + '/requests?request=' + id);
    assert.equal(safeAdminDestination(base + '/requests?request=not-a-uuid', base), base + '/requests');
    assert.equal(safeAdminDestination(base + '/admins', base, 'admin'), base);
    assert.equal(safeAdminDestination(base + '/requests?request=' + id, base, 'admin'), base + '/requests?request=' + id);
    for (const value of [null, '', 'https://evil.example', '//evil.example', '/admin', '/admin/requests', '/admin/login', base + '/login', base + '/unknown', base + 'extra/requests', '/portal-' + 'b'.repeat(32) + '/requests', base + '/requests\\\\evil', base + '/requests%5cevil', base + '/requests%0aevil', base + '/requests%00evil', base + '/requests%20evil', base + '/requests%', base + '/requests/../login']) {
      assert.equal(safeAdminDestination(value, base, 'manager'), base, String(value));
    }
  `;
  const result = spawnSync(process.execPath, ["--experimental-strip-types", "-e", script], { cwd: project, encoding: "utf8", windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("legacy and guessed admin URLs return 404 without revealing the private entry", async () => {
  for (const pathname of ["/admin", "/admin/login", "/admin/requests", "/admin/admins", "/admin/login?next=/admin/requests", "/admin/unknown", "/portal-short/login", "/" + rotatedEntry + "/login", fixtureBase + "x/login", fixtureBase + "/unknown"]) {
    await assertHidden(configured, pathname, { serverRendered: pathname !== fixtureBase + "/unknown" });
  }
  await assertHidden(configured, "/admin/login", { method: "HEAD" });
  await assertHidden(configured, "/admin/login", { headers: { RSC: "1", "Next-Router-Prefetch": "1" } });
  await assertHidden(configured, "/" + rotatedEntry + "/login", { headers: { RSC: "1" } });
});

test("unknown public URLs render the same branded 404 with usable public navigation", async () => {
  for (const pathname of ["/not-a-real-codoven-page", "/not-a-real-codoven-page/extra/path", "/services/not-a-real-service"]) {
    await assertHidden(configured, pathname, { serverRendered: false });
  }
});

test("configured admin routes render privately with noindex and no-referrer protections", async () => {
  for (const suffix of ["", "/login", "/requests", "/admins"]) {
    const response = await get(configured, fixtureBase + suffix);
    assert.equal(response.status, 200, suffix || "dashboard");
    assert.equal(response.headers.get("location"), null);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.match(response.headers.get("x-robots-tag") || "", /noindex/);
    assert.match(response.headers.get("cache-control") || "", /no-store/);
    const html = await response.text();
    assert.match(html, /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/);
    if (suffix === "/login") assert.match(html, /ورود به پنل مدیریت/);
  }
  // Knowing the entry URL never replaces the API's authenticated session.
  const api = await get(configured, "/api/backend/dashboard");
  assert.equal(api.status, 401);
  await api.text();
});

test("public pages and their directly referenced scripts do not disclose the private entry", async () => {
  const scripts = new Set();
  for (const pathname of ["/", "/services", "/compare", "/process", "/about", "/contact"]) {
    const response = await get(configured, pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.ok(!html.includes(fixtureEntry), pathname + " leaked the configured entry");
    for (const match of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)) {
      const url = new URL(match[1].replace(/&amp;/g, "&"), configured.base);
      assert.equal(url.origin, configured.base, "script checks must stay on the test server");
      if (url.pathname.startsWith("/_next/static/")) scripts.add(url.pathname + url.search);
    }
  }
  assert.ok(scripts.size > 0, "public Next.js scripts were not found");
  await Promise.all([...scripts].map(async (src) => {
    const response = await get(configured, src);
    assert.equal(response.status, 200, src);
    assert.ok(!(await response.text()).includes(fixtureEntry), src + " leaked the configured entry");
  }));
});

test("an absent or invalid runtime entry fails closed", async () => {
  for (const entry of ["", "portal-too-short"]) {
    const server = await startFrontend(entry);
    try {
      await assertHidden(server, fixtureBase + "/login");
      await assertHidden(server, "/admin/login");
      if (entry) await assertHidden(server, "/" + entry + "/login");
    } finally {
      await stopFrontend(server);
    }
  }
});

test("the private entry can rotate at runtime without rebuilding or redirecting the old entry", async () => {
  const rotated = await startFrontend(rotatedEntry);
  try {
    await assertHidden(rotated, fixtureBase + "/login");
    const response = await get(rotated, "/" + rotatedEntry + "/login");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.match(await response.text(), /ورود به پنل مدیریت/);
  } finally {
    await stopFrontend(rotated);
  }
});

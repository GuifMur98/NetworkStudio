import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import Database from "better-sqlite3";

const ROOT = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");

const tsCache = new Map();
function loadTsModule(relPath, customMocks = {}) {
  const cacheKey = `${relPath}:${Object.keys(customMocks).join(",")}`;
  if (Object.keys(customMocks).length === 0 && tsCache.has(cacheKey)) {
    return tsCache.get(cacheKey);
  }
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  if (Object.keys(customMocks).length === 0) {
    tsCache.set(cacheKey, mod.exports);
  }
  const customRequire = (specifier) => {
    if (customMocks[specifier]) return customMocks[specifier];
    if (specifier.startsWith("@/")) {
      const target = specifier.slice(2);
      const tsCandidate = target.endsWith(".ts") ? target : `${target}.ts`;
      if (fs.existsSync(path.join(ROOT, tsCandidate))) {
        return loadTsModule(tsCandidate, customMocks);
      }
    }
    return require(specifier);
  };
  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`,
    { filename: fullPath }
  );
  fn(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

async function withIsolatedDb(fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ns-sec-db-"));
  const prevDbPath = process.env.DATABASE_PATH;
  const prevGlobalDb = globalThis.__networkstudio_db;
  const prevGlobalDbPath = globalThis.__networkstudio_db_path;
  process.env.DATABASE_PATH = path.join(tmpDir, "sec-test.db");
  delete globalThis.__networkstudio_db;
  delete globalThis.__networkstudio_db_path;

  try {
    return await fn(tmpDir);
  } finally {
    try {
      globalThis.__networkstudio_db?.close();
    } catch {}
    delete globalThis.__networkstudio_db;
    delete globalThis.__networkstudio_db_path;
    if (prevGlobalDb) globalThis.__networkstudio_db = prevGlobalDb;
    if (prevGlobalDbPath) globalThis.__networkstudio_db_path = prevGlobalDbPath;
    if (prevDbPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = prevDbPath;
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    } catch {}
  }
}

test("security: isSafeHttpUrl blocks IPv6-mapped metadata, link-local, 0.0.0.0, [::] while allowing LAN & localhost", () => {
  const sec = loadTsModule("lib/security.ts");

  // Blocked SSRF / metadata / wildcard targets
  assert.equal(sec.isSafeHttpUrl("http://169.254.169.254/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("http://169.254.170.2/v2/credentials"), false);
  assert.equal(sec.isSafeHttpUrl("http://169.254.1.5/"), false);
  assert.equal(sec.isSafeHttpUrl("http://100.100.100.200/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("http://metadata.google.internal/computeMetadata/v1/"), false);
  assert.equal(sec.isSafeHttpUrl("http://metadata.goog/"), false);
  assert.equal(sec.isSafeHttpUrl("http://0.0.0.0:3000/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::]:3000/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[0:0:0:0:0:0:0:0]/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[fe80::1]/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[fe80::1%25eth0]/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::ffff:169.254.169.254]/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::ffff:169.254.170.2]/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::ffff:100.100.100.200]/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::ffff:0.0.0.0]/"), false);
  assert.equal(sec.isSafeHttpUrl("file:///etc/passwd"), false);
  assert.equal(sec.isSafeHttpUrl("javascript:alert(1)"), false);

  // Allowed LAN / loopback GNS3 & Ollama hosts
  assert.equal(sec.isSafeHttpUrl("http://localhost:11434"), true);
  assert.equal(sec.isSafeHttpUrl("http://127.0.0.1:3080"), true);
  assert.equal(sec.isSafeHttpUrl("http://[::1]:3080"), true);
  assert.equal(sec.isSafeHttpUrl("http://192.168.56.10:3080"), true);
  assert.equal(sec.isSafeHttpUrl("http://10.0.0.5:80"), true);
  assert.equal(sec.isSafeHttpUrl("http://172.16.10.20:3080"), true);
  assert.equal(sec.isSafeHttpUrl("https://1drv.ms/u/s!abc"), true);
});

test("security regression: isSafeHttpUrl blocks trailing-dot metadata hosts and IPv4-compatible IPv6 metadata", () => {
  const sec = loadTsModule("lib/security.ts");

  assert.equal(sec.isSafeHttpUrl("http://metadata.google.internal./computeMetadata/v1/"), false);
  assert.equal(sec.isSafeHttpUrl("http://metadata.goog./"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::169.254.169.254]/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[0:0:0:0:0:0:a9fe:a9fe]/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("http://[::100.100.100.200]/latest/meta-data/"), false);
  // Preserves loopback and trailing-dot localhost
  assert.equal(sec.isSafeHttpUrl("http://[::1]:3080"), true);
  assert.equal(sec.isSafeHttpUrl("http://localhost.:11434"), true);
});

test("api-validation: isValidGns3Id, sanitizeUploadFilename, parseJsonBody, isFiniteNonNegInt", async () => {
  const val = loadTsModule("lib/api-validation.ts");

  assert.equal(val.isValidGns3Id("9a7c2b7e-6f1c-4d3b-a91a-123456789abc"), true);
  assert.equal(val.isValidGns3Id("local"), true);
  assert.equal(val.isValidGns3Id("t1"), true);
  assert.equal(val.isValidGns3Id("node_1:eth0.1"), true);
  assert.equal(val.isValidGns3Id(""), false);
  assert.equal(val.isValidGns3Id("../projects"), false);
  assert.equal(val.isValidGns3Id("a/b"), false);
  assert.equal(val.isValidGns3Id("a\\b"), false);
  assert.equal(val.isValidGns3Id("a".repeat(129)), false);
  assert.equal(val.isValidGns3Id(null), false);

  const okFile = val.sanitizeUploadFilename("../../evil/vios-l3.qcow2");
  assert.equal(okFile.ok, true);
  assert.equal(okFile.filename, "vios-l3.qcow2");

  const okBin = val.sanitizeUploadFilename("L2-ADV.bin");
  assert.equal(okBin.ok, true);

  const badExt = val.sanitizeUploadFilename("payload.exe");
  assert.equal(badExt.ok, false);

  const badEmpty = val.sanitizeUploadFilename("   ");
  assert.equal(badEmpty.ok, false);

  const goodJson = await val.parseJsonBody(
    new Request("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ hello: "world" }),
      headers: { "Content-Type": "application/json" },
    })
  );
  assert.equal(goodJson.ok, true);
  assert.equal(goodJson.data.hello, "world");

  const badJson = await val.parseJsonBody(
    new Request("http://localhost/api/test", {
      method: "POST",
      body: "{bad json",
      headers: { "Content-Type": "application/json" },
    })
  );
  assert.equal(badJson.ok, false);
  assert.equal(badJson.response.status, 400);

  const arrayJson = await val.parseJsonBody(
    new Request("http://localhost/api/test", {
      method: "POST",
      body: "[1,2,3]",
      headers: { "Content-Type": "application/json" },
    })
  );
  assert.equal(arrayJson.ok, false);
  assert.equal(arrayJson.response.status, 400);

  assert.equal(val.isFiniteNonNegInt(0, 10), true);
  assert.equal(val.isFiniteNonNegInt(10, 10), true);
  assert.equal(val.isFiniteNonNegInt(11, 10), false);
  assert.equal(val.isFiniteNonNegInt(-1, 10), false);
  assert.equal(val.isFiniteNonNegInt(1.5, 10), false);
});

test("next.config & middleware: poweredByHeader=false, per-request CSP nonce, loopback [::1], Referer fallback", async () => {
  const nextCfgMod = loadTsModule("next.config.ts", {
    "next/constants": { PHASE_DEVELOPMENT_SERVER: "phase-development-server" },
  });
  const cfg = nextCfgMod.default("phase-production-server");
  assert.equal(cfg.poweredByHeader, false);

  const { middleware } = loadTsModule("middleware.ts");

  // Page GET should emit CSP nonce, Permissions-Policy, defensive headers, and forward x-nonce
  const getReq = new NextRequest("http://localhost:3000/");
  const getRes = middleware(getReq);
  assert.equal(getRes.status, 200);
  const csp = getRes.headers.get("Content-Security-Policy") || "";
  assert.match(csp, /script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
  assert.match(csp, /frame-src 'self' http: https:/);
  assert.match(csp, /style-src 'self' 'unsafe-inline'/);
  assert.equal(getRes.headers.get("Permissions-Policy"), "camera=(), microphone=(), geolocation=()");
  assert.equal(getRes.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(getRes.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(getRes.headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert.ok(getRes.headers.get("x-middleware-request-x-nonce"));
  assert.ok(getRes.headers.get("x-middleware-request-content-security-policy"));

  // Cross-site mutation blocked
  const crossSite = middleware(
    new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      headers: { host: "localhost:3000", "sec-fetch-site": "cross-site" },
    })
  );
  assert.equal(crossSite.status, 403);

  // Origin mismatch blocked
  const originMismatch = middleware(
    new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://evil.example:3000" },
    })
  );
  assert.equal(originMismatch.status, 403);

  // Referer mismatch when Origin is absent blocked
  const refererMismatch = middleware(
    new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      headers: { host: "localhost:3000", referer: "http://evil.example/attack.html" },
    })
  );
  assert.equal(refererMismatch.status, 403);

  // Loopback equivalence: [::1]:3000 origin vs localhost:3000 host allowed
  const ipv6Loopback = middleware(
    new NextRequest("http://localhost:3000/api/progress", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://[::1]:3000" },
    })
  );
  assert.equal(ipv6Loopback.status, 200);

  // 127.0.0.1 vs [::1] equivalence via Referer when Origin absent
  const ipv6Referer = middleware(
    new NextRequest("http://127.0.0.1:3000/api/progress", {
      method: "POST",
      headers: { host: "127.0.0.1:3000", referer: "http://[::1]:3000/ccna" },
    })
  );
  assert.equal(ipv6Referer.status, 200);
});

test("db: globalThis.__networkstudio_db singleton, WAL/NORMAL/FK pragmas & auto-switch on DATABASE_PATH change", async () => {
  await withIsolatedDb(async (tmpDir) => {
    const dbMod = loadTsModule("lib/db.ts");
    const db1 = dbMod.getDb();
    assert.equal(globalThis.__networkstudio_db, db1);
    assert.equal(globalThis.__networkstudio_db_path, dbMod.getDbPath());
    assert.equal(db1.pragma("journal_mode", { simple: true }), "wal");
    assert.equal(db1.pragma("synchronous", { simple: true }), 1);
    assert.equal(db1.pragma("busy_timeout", { simple: true }), 5000);
    assert.equal(db1.pragma("foreign_keys", { simple: true }), 1);

    // Switching DATABASE_PATH closes previous handle cleanly and opens new path
    const secondPath = path.join(tmpDir, "second.db");
    process.env.DATABASE_PATH = secondPath;
    const db2 = dbMod.getDb();
    assert.notEqual(db2, db1);
    assert.equal(db1.open, false);
    assert.equal(db2.open, true);
    assert.equal(globalThis.__networkstudio_db, db2);
    assert.equal(globalThis.__networkstudio_db_path, path.resolve(secondPath));
  });
});

test("gns3-client: encodes project/node/link/snapshot/drawing/template IDs in REST paths", async () => {
  await withIsolatedDb(async () => {
    const { GNS3Client } = loadTsModule("lib/gns3-client.ts");
    const requestedUrls = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      requestedUrls.push(String(url));
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    try {
      const client = new GNS3Client("http://localhost:3080", "admin", "");
      await client.getNode("proj/1", "node?2");
      await client.updateLink("proj:1", "link#2", { suspend: true });
      await client.restoreProjectSnapshot("proj 1", "snap/2");
      await client.deleteDrawing("proj/1", "draw?9");
      await client.deleteTemplate("tpl/1");

      assert.ok(requestedUrls[0].endsWith("/v2/projects/proj%2F1/nodes/node%3F2"));
      assert.ok(requestedUrls[1].endsWith("/v2/projects/proj%3A1/links/link%232"));
      assert.ok(requestedUrls[2].endsWith("/v2/projects/proj%201/snapshots/snap%2F2/restore"));
      assert.ok(requestedUrls[3].endsWith("/v2/projects/proj%2F1/drawings/draw%3F9"));
      assert.ok(requestedUrls[4].endsWith("/v2/templates/tpl%2F1"));
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

test("gns3-telnet: settles promptly on early socket close without waiting 18s timeout", async () => {
  const { runDeviceCommandsTelnet, sendTelnetCliLines } = loadTsModule("lib/gns3-telnet.ts");

  const sockets = new Set();
  const srv = net.createServer((sock) => {
    sockets.add(sock);
    sock.on("close", () => sockets.delete(sock));
    sock.write("Router#");
    setTimeout(() => {
      if (!sock.destroyed) sock.destroy();
    }, 60);
  });
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const port = srv.address().port;

  try {
    const t0 = Date.now();
    const out = await runDeviceCommandsTelnet("127.0.0.1", port, "vios-l3", ["show version"]);
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < 4000, `Expected quick close settlement, took ${elapsed}ms`);
    assert.equal(typeof out, "object");

    const t1 = Date.now();
    const pushed = await sendTelnetCliLines("127.0.0.1", port, ["show clock"]);
    const elapsedPush = Date.now() - t1;
    assert.ok(elapsedPush < 4000, `Expected quick sendTelnetCliLines settlement, took ${elapsedPush}ms`);
    assert.equal(typeof pushed.ok, "boolean");
  } finally {
    for (const s of sockets) {
      if (!s.destroyed) s.destroy();
    }
    await new Promise((resolve) => srv.close(resolve));
  }
});

test("api/progress & api/settings & api/sandbox & api/assistant: validation, bounds, transaction, redaction", async () => {
  await withIsolatedDb(async (tmpDir) => {
    const progressRoute = loadTsModule("app/api/progress/route.ts");
    const settingsRoute = loadTsModule("app/api/settings/route.ts");
    const sandboxRoute = loadTsModule("app/api/sandbox/route.ts");
    const assistantCfgRoute = loadTsModule("app/api/assistant/config/route.ts");
    const assistantRoute = loadTsModule("app/api/assistant/route.ts");

    // Progress validation
    const badJsonProg = await progressRoute.POST(
      new Request("http://localhost/api/progress", { method: "POST", body: "{" })
    );
    assert.equal(badJsonProg.status, 400);

    const badSlugProg = await progressRoute.POST(
      new Request("http://localhost/api/progress", {
        method: "POST",
        body: JSON.stringify({
          type: "lesson",
          payload: { moduleSlug: "../etc", lessonSlug: "01-intro", completed: true },
        }),
      })
    );
    assert.equal(badSlugProg.status, 400);

    const badScoreProg = await progressRoute.POST(
      new Request("http://localhost/api/progress", {
        method: "POST",
        body: JSON.stringify({
          type: "lesson",
          payload: {
            moduleSlug: "m01-fundamentos",
            lessonSlug: "intro",
            completed: true,
            quizScore: 99,
            quizTotal: 4,
          },
        }),
      })
    );
    assert.equal(badScoreProg.status, 400);

    const badExamProg = await progressRoute.POST(
      new Request("http://localhost/api/progress", {
        method: "POST",
        body: JSON.stringify({
          type: "exam",
          payload: { examSlug: "ccna-practice", score: -5, maxScore: 90, passed: false },
        }),
      })
    );
    assert.equal(badExamProg.status, 400);

    // Transactional subnet stats updates
    const [s1, s2] = await Promise.all([
      progressRoute.POST(
        new Request("http://localhost/api/progress", {
          method: "POST",
          body: JSON.stringify({ type: "subnet", payload: { isCorrect: true } }),
        })
      ),
      progressRoute.POST(
        new Request("http://localhost/api/progress", {
          method: "POST",
          body: JSON.stringify({ type: "subnet", payload: { isCorrect: true } }),
        })
      ),
    ]);
    assert.equal(s1.status, 200);
    assert.equal(s2.status, 200);
    const getProg = await (await progressRoute.GET()).json();
    assert.equal(getProg.subnetStats.total_attempted, 2);
    assert.equal(getProg.subnetStats.correct_answers, 2);
    assert.equal(getProg.subnetStats.best_streak, 2);

    // Settings download=env strips newlines, download=db sets journal_mode=DELETE & strips secrets
    const settingsMod = loadTsModule("lib/settings.ts");
    settingsMod.saveRuntimeConfig({
      gns3User: "admin\r\nINJECTED=1",
      gns3Pass: "SecretPass!",
      geminiApiKey: "AIzaSecret",
      syncEnvFile: false,
    });
    const envRes = await settingsRoute.GET(new Request("http://localhost/api/settings?download=env"));
    const envTxt = await envRes.text();
    assert.equal(envTxt.includes("INJECTED=1"), true);
    assert.equal(envTxt.includes("\nINJECTED=1"), false);
    assert.equal(envTxt.includes("SecretPass!"), false);

    const dbRes = await settingsRoute.GET(new Request("http://localhost/api/settings?download=db"));
    assert.equal(dbRes.status, 200);
    const dbBuf = Buffer.from(await dbRes.arrayBuffer());
    const exportedPath = path.join(tmpDir, "exported.db");
    fs.writeFileSync(exportedPath, dbBuf);
    const expDb = new Database(exportedPath, { readonly: true });
    try {
      const secrets = expDb
        .prepare("SELECT key FROM user_settings WHERE key IN ('gns3_pass', 'gemini_api_key')")
        .all();
      assert.equal(secrets.length, 0);
      assert.equal(expDb.pragma("journal_mode", { simple: true }), "delete");
    } finally {
      expDb.close();
    }

    // Assistant config rejects SSRF URL
    const badOllama = await assistantCfgRoute.POST(
      new Request("http://localhost/api/assistant/config", {
        method: "POST",
        body: JSON.stringify({ provider: "ollama", ollamaBaseUrl: "http://169.254.169.254" }),
      })
    );
    assert.equal(badOllama.status, 400);

    // Assistant POST validates bounds & sessionId
    const tooLongMsg = await assistantRoute.POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        body: JSON.stringify({ message: "a".repeat(8001) }),
      })
    );
    assert.equal(tooLongMsg.status, 400);

    const badSession = await assistantRoute.POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        body: JSON.stringify({ message: "Hola", sessionId: "../bad" }),
      })
    );
    assert.equal(badSession.status, 400);

    const okAssistant = await assistantRoute.POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        body: JSON.stringify({ message: "Hola tutor", sessionId: "unit-session" }),
      })
    );
    assert.equal(okAssistant.status, 200);
    const okAssistantJson = await okAssistant.json();
    assert.equal(okAssistantJson.reply.includes("28 labs"), false);

    // Sandbox malformed JSON & unsafe DELETE slug
    const badSandboxPost = await sandboxRoute.POST(
      new Request("http://localhost/api/sandbox", { method: "POST", body: "{invalid" })
    );
    assert.equal(badSandboxPost.status, 400);

    const badSandboxDel = await sandboxRoute.DELETE(
      new Request("http://localhost/api/sandbox?slug=../etc", { method: "DELETE" })
    );
    assert.equal(badSandboxDel.status, 400);
  });
});

test("api/gns3/* & api/ova & api/processes & api/search: ID validation, upload allowlist, redirect SSRF, regex normalization", async () => {
  await withIsolatedDb(async () => {
    const projectsRoute = loadTsModule("app/api/gns3/projects/route.ts");
    const studioRoute = loadTsModule("app/api/gns3/studio/route.ts");
    const nodeRoute = loadTsModule("app/api/gns3/node/route.ts");
    const captureRoute = loadTsModule("app/api/gns3/capture/route.ts");
    const backupRoute = loadTsModule("app/api/gns3/backup/route.ts");
    const catalogRoute = loadTsModule("app/api/gns3/catalog/route.ts");
    const evalRoute = loadTsModule("app/api/gns3/evaluate/route.ts");
    const ovaRoute = loadTsModule("app/api/ova/route.ts");
    const processesRoute = loadTsModule("app/api/processes/route.ts");
    const searchRoute = loadTsModule("app/api/search/route.ts");

    assert.equal(
      (await projectsRoute.GET(new Request("http://localhost/api/gns3/projects?projectId=../evil"))).status,
      400
    );
    assert.equal(
      (
        await studioRoute.POST(
          new Request("http://localhost/api/gns3/studio", {
            method: "POST",
            body: JSON.stringify({ action: "delete_node", projectId: "ok-id", nodeId: "../x" }),
          })
        )
      ).status,
      400
    );
    assert.equal(
      (
        await nodeRoute.POST(
          new Request("http://localhost/api/gns3/node", {
            method: "POST",
            body: JSON.stringify({ action: "start", projectId: "ok-id", nodeId: "a/b" }),
          })
        )
      ).status,
      400
    );
    assert.equal(
      (await captureRoute.GET(new Request("http://localhost/api/gns3/capture?projectId=ok&linkId=../x"))).status,
      400
    );
    assert.equal(
      (
        await backupRoute.POST(
          new Request("http://localhost/api/gns3/backup", {
            method: "POST",
            body: JSON.stringify({ projectId: "../bad" }),
          })
        )
      ).status,
      400
    );

    // Upload image with disallowed extension rejected
    const form = new FormData();
    form.append("file", new File([new Uint8Array([1, 2, 3])], "malware.exe"));
    const badUpload = await catalogRoute.POST(
      new Request("http://localhost/api/gns3/catalog", { method: "POST", body: form })
    );
    assert.equal(badUpload.status, 400);

    // Evaluate route handles string & array regexes + rejects invalid labSlug
    const badEval = await evalRoute.POST(
      new Request("http://localhost/api/gns3/evaluate", {
        method: "POST",
        body: JSON.stringify({ labSlug: "../bad" }),
      })
    );
    assert.equal(badEval.status, 400);

    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      if (String(url).includes("/v2/projects")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data/" },
      });
    };

    try {
      const okEval = await evalRoute.POST(
        new Request("http://localhost/api/gns3/evaluate", {
          method: "POST",
          body: JSON.stringify({
            labSlug: "lab-01-configuracion-basica",
            manualConfigs: {
              R1: "hostname R1\nenable secret class\n192.168.10.1 up\n",
              SW1: "hostname SW1\n",
              PC1: "192.168.10.10 192.168.10.1\n",
            },
          }),
        })
      );
      assert.equal(okEval.status, 200);
      const okEvalJson = await okEval.json();
      assert.equal(okEvalJson.passed, true);

      // Test string & array check.regex normalization cleanly via mocked getLab
      const mockedEvalRoute = loadTsModule("app/api/gns3/evaluate/route.ts", {
        "@/lib/content": {
          getLab: () => ({
            slug: "mock-lab",
            devices: [],
            checks: [
              { device: "R1", command: "show ver", contains: [], regex: "^hostname R1$", points: 5 },
              { device: "R1", command: "show ip", contains: [], regex: ["10\\.0\\.0\\.1", "up"], points: 5 },
            ],
          }),
        },
      });
      const regexEvalRes = await mockedEvalRoute.POST(
        new Request("http://localhost/api/gns3/evaluate", {
          method: "POST",
          body: JSON.stringify({
            labSlug: "mock-lab",
            manualConfigs: { R1: "hostname R1\n10.0.0.1 up\n" },
          }),
        })
      );
      assert.equal(regexEvalRes.status, 200);
      const regexEvalJson = await regexEvalRes.json();
      assert.equal(regexEvalJson.earnedPoints, 10);

      // OVA POST blocks IPv6-mapped metadata URL & blocks redirects to metadata
      const badOvaDirect = await ovaRoute.POST(
        new NextRequest("http://localhost/api/ova", {
          method: "POST",
          body: JSON.stringify({ url: "http://[::ffff:169.254.169.254]/vm.ova" }),
        })
      );
      assert.equal(badOvaDirect.status, 400);

      const badRedirectOva = await ovaRoute.POST(
        new NextRequest("http://localhost/api/ova", {
          method: "POST",
          body: JSON.stringify({ url: "https://example.com/vm.ova" }),
        })
      );
      assert.equal(badRedirectOva.status, 400);
    } finally {
      globalThis.fetch = origFetch;
    }

    const procJson = await (await processesRoute.GET()).json();
    assert.equal(procJson.appName, "NetworkStudio");
    assert.ok(typeof procJson.version === "string");

    const searchJson = await (await searchRoute.GET()).json();
    assert.ok(Array.isArray(searchJson.items) && searchJson.items.length > 0);
  });
});

test("desktop/main.js & lib/content.ts: Electron security hooks & getCourseInfo resilience", () => {
  const mainJs = fs.readFileSync(path.join(ROOT, "desktop/main.js"), "utf8");
  assert.match(mainJs, /setPermissionRequestHandler/);
  assert.match(mainJs, /will-attach-webview/);
  assert.match(mainJs, /event\?\.senderFrame/);
  assert.match(mainJs, /frame\.origin/);
  assert.match(mainJs, /onHeadersReceived/);
  assert.match(mainJs, /startsWith\("\\\\\\\\"\)/);

  const contentMod = loadTsModule("lib/content.ts");
  const info = contentMod.getCourseInfo();
  assert.ok(info && typeof info === "object");
});

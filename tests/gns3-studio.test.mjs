import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import Database from "better-sqlite3";

const ROOT = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);

const tsCache = new Map();
function loadTsModule(relPath, customMocks = {}) {
  const cacheKey = `${relPath}:${Object.keys(customMocks).join(",")}`;
  if (Object.keys(customMocks).length === 0 && tsCache.has(cacheKey)) {
    return tsCache.get(cacheKey);
  }
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    fileName: fullPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.React,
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
      const tsxCandidate = target.endsWith(".tsx") ? target : `${target}.tsx`;
      if (fs.existsSync(path.join(ROOT, tsxCandidate))) {
        return loadTsModule(tsxCandidate, customMocks);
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
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ns-studio-db-"));
  const prevDbPath = process.env.DATABASE_PATH;
  const prevGlobalDb = globalThis.__networkstudio_db;
  const prevGlobalDbPath = globalThis.__networkstudio_db_path;
  process.env.DATABASE_PATH = path.join(tmpDir, "studio-test.db");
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

function buildPcapWithFrame(frameBytes) {
  const globalHeader = Buffer.alloc(24);
  globalHeader.writeUInt32LE(0xa1b2c3d4, 0);
  globalHeader.writeUInt16LE(2, 4);
  globalHeader.writeUInt16LE(4, 6);
  globalHeader.writeUInt32LE(65535, 16);
  globalHeader.writeUInt32LE(1, 20);

  const recHeader = Buffer.alloc(16);
  recHeader.writeUInt32LE(1700000000, 0);
  recHeader.writeUInt32LE(0, 4);
  recHeader.writeUInt32LE(frameBytes.length, 8);
  recHeader.writeUInt32LE(frameBytes.length, 12);

  return Buffer.concat([globalHeader, recHeader, frameBytes]);
}

test("external-console: buildExternalConsoleUri soporta ssh, vnc, spice, http, https, telnet, IPv6 y rechaza entradas inválidas", () => {
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: () => "",
      setItem: () => {},
    },
  };
  try {
    const { buildExternalConsoleUri } = loadTsModule("lib/external-console.ts");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 22, "ssh"), "ssh://10.0.0.5:22");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 22, "SSH"), "ssh://10.0.0.5:22");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 5900, "vnc"), "vnc://10.0.0.5:5900");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 5901, "spice"), "spice://10.0.0.5:5901");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 8080, "http"), "http://10.0.0.5:8080");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 8443, "https"), "https://10.0.0.5:8443");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 5001, "telnet"), "telnet://10.0.0.5:5001");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 5001), "telnet://10.0.0.5:5001");

    // IPv6 auto-bracketing
    assert.equal(buildExternalConsoleUri("::1", 5001, "telnet"), "telnet://[::1]:5001");
    assert.equal(buildExternalConsoleUri("2001:db8::1", 22, "ssh"), "ssh://[2001:db8::1]:22");
    assert.equal(buildExternalConsoleUri("[2001:db8::1]", 22, "ssh"), "ssh://[2001:db8::1]:22");

    // Invalid host/port rejection
    assert.equal(buildExternalConsoleUri("", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("   ", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5/evil", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5?x=1", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5#frag", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5 bad", 5001, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 0, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 65536, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5", 5001.5, "telnet"), "");
    assert.equal(buildExternalConsoleUri("10.0.0.5", Number.NaN, "telnet"), "");
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test("pcap-parser: genera hexPreview y asciiPreview legibles en DecodedPacket", () => {
  const { parsePcapBuffer } = loadTsModule("lib/pcap-parser.ts");

  const payloadText = "HELLO_GNS3";
  const frame = Buffer.alloc(14 + 20 + 8 + payloadText.length);
  frame.writeUInt16BE(0x0800, 12);
  frame[14] = 0x45;
  frame[14 + 9] = 17; // UDP
  Buffer.from([192, 168, 1, 10]).copy(frame, 14 + 12);
  Buffer.from([192, 168, 1, 20]).copy(frame, 14 + 16);
  frame.writeUInt16BE(5555, 14 + 20);
  frame.writeUInt16BE(6666, 14 + 22);
  Buffer.from(payloadText, "ascii").copy(frame, 14 + 28);

  const packets = parsePcapBuffer(buildPcapWithFrame(frame));
  assert.equal(packets.length, 1);
  assert.equal(packets[0].protocol, "UDP");
  assert.equal(typeof packets[0].hexPreview, "string");
  assert.equal(typeof packets[0].asciiPreview, "string");
  assert.match(packets[0].hexPreview, /^0000\s+/);
  assert.ok(packets[0].asciiPreview.includes("HELLO_GNS3"));
});

test("db & api/sandbox: migración aditiva drawings_json y compatibilidad hacia atrás", async () => {
  await withIsolatedDb(async (tmpDir) => {
    const dbPath = path.join(tmpDir, "studio-test.db");

    // 1. Simular base de datos legacy SIN columna drawings_json en custom_topologies
    const legacyDb = new Database(dbPath);
    legacyDb.exec(`
      CREATE TABLE custom_topologies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        devices_json TEXT NOT NULL,
        links_json TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      INSERT INTO custom_topologies (slug, title, devices_json, links_json)
      VALUES ('legacy-topo', 'Legacy Topology', '[{"name":"R1","template":"vios-l3","x":0,"y":0}]', '[]');
    `);
    legacyDb.close();

    // 2. getDb() debe migrar agregando drawings_json sin perder filas existentes
    const dbMod = loadTsModule("lib/db.ts");
    const db = dbMod.getDb();
    const cols = db.prepare("PRAGMA table_info(custom_topologies)").all().map((c) => c.name);
    assert.ok(cols.includes("drawings_json"), "custom_topologies debe incluir columna drawings_json");

    // 3. api/sandbox GET debe devolver drawings: [] en filas legacy y persistir drawings nuevos en POST
    const sandboxRoute = loadTsModule("app/api/sandbox/route.ts");
    const getLegacy = await (await sandboxRoute.GET()).json();
    const legacyRow = getLegacy.topologies.find((t) => t.slug === "legacy-topo");
    assert.ok(legacyRow);
    assert.deepEqual(legacyRow.drawings, []);

    const postRes = await sandboxRoute.POST(
      new Request("http://localhost/api/sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "new-drawn-topo",
          title: "Topología con Dibujos",
          devices: [{ name: "R1", template: "vios-l3", x: 0, y: 0, symbol: ":/symbols/router.svg" }],
          links: [],
          drawings: [{ drawingId: "d1", kind: "rect", text: "DMZ", x: -40, y: -40, width: 180, height: 120 }],
        }),
      })
    );
    assert.equal(postRes.status, 200);
    const postJson = await postRes.json();
    assert.equal(postJson.topology.drawings.length, 1);
    assert.equal(postJson.topology.drawings[0].text, "DMZ");

    const getUpdated = await (await sandboxRoute.GET()).json();
    const saved = getUpdated.topologies.find((t) => t.slug === "new-drawn-topo");
    assert.equal(saved.drawings.length, 1);
    assert.equal(saved.drawings[0].kind, "rect");
  });
});

test("gns3-client & studio route: propaga compute_id de plantilla al crear nodos", async () => {
  await withIsolatedDb(async () => {
    const { GNS3Client } = loadTsModule("lib/gns3-client.ts");
    const postedBodies = [];
    const origFetch = globalThis.fetch;

    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      if (init.method === "POST") {
        postedBodies.push({ url: u, body: JSON.parse(String(init.body || "{}")) });
      }
      if (u.endsWith("/projects/p1/nodes")) {
        return new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (u.endsWith("/templates")) {
        return new Response(
          JSON.stringify([
            {
              template_id: "tpl-remote",
              name: "CSR-Remote",
              template_type: "qemu",
              category: "router",
              compute_id: "compute-edge-02",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ node_id: "n-new", name: "CSR-Remote-1", status: "stopped", node_type: "qemu", x: 100, y: 80 }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    };

    try {
      const client = new GNS3Client("http://localhost:3080", "admin", "");
      await client.createNode("p1", "R1", "tpl-1", 10, 20);
      await client.createNode("p1", "R2", "tpl-2", 30, 40, "remote-gns3-vm");

      assert.equal(postedBodies[0].body.compute_id, "local");
      assert.equal(postedBodies[1].body.compute_id, "remote-gns3-vm");

      const studioRoute = loadTsModule("app/api/gns3/studio/route.ts");
      const res = await studioRoute.POST(
        new Request("http://localhost/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "add_node",
            projectId: "p1",
            templateId: "tpl-remote",
            x: 100,
            y: 80,
          }),
        })
      );
      assert.equal(res.status, 200);
      const studioPost = postedBodies[postedBodies.length - 1];
      assert.ok(studioPost.url.endsWith("/v2/projects/p1/templates/tpl-remote"));
      assert.equal(studioPost.body.compute_id, "compute-edge-02");
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

test("gns3-catalog & deploy route: normaliza nombres built-in en resolveTemplate y despliega symbol/drawings", async () => {
  const { resolveGns3Template } = loadTsModule("lib/gns3-catalog.ts");
  const templates = [
    { template_id: "t-sw", name: "Ethernet switch", template_type: "ethernet_switch", category: "switch", default_name_format: "Switch{0}", builtin: true },
    { template_id: "t-hub", name: "Ethernet hub", template_type: "ethernet_hub", category: "switch", default_name_format: "Hub{0}", builtin: true },
    { template_id: "t-cld", name: "Cloud", template_type: "cloud", category: "guest", default_name_format: "Cloud{0}", builtin: true },
    { template_id: "t-nat", name: "NAT", template_type: "nat", category: "guest", default_name_format: "NAT{0}", builtin: true },
    { template_id: "t-vpcs", name: "VPCS", template_type: "vpcs", category: "guest", default_name_format: "PC{0}", builtin: true },
    { template_id: "t-rtr", name: "vios-l3", template_type: "qemu", category: "router", compute_id: "edge-1", default_name_format: "{name}-{0}", builtin: false },
  ];

  assert.equal(resolveGns3Template("ethernet_hub", templates)?.template_id, "t-hub");
  assert.equal(resolveGns3Template("ethernet_switch", templates)?.template_id, "t-sw");
  assert.equal(resolveGns3Template("cloud", templates)?.template_id, "t-cld");
  assert.equal(resolveGns3Template("nat", templates)?.template_id, "t-nat");
  assert.equal(resolveGns3Template("vpcs", templates)?.template_id, "t-vpcs");
  assert.equal(resolveGns3Template("vios-l3", templates)?.template_id, "t-rtr");

  await withIsolatedDb(async () => {
    const deployRoute = loadTsModule("app/api/gns3/deploy/route.ts");
    const calls = [];
    const origFetch = globalThis.fetch;

    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      const method = init.method || "GET";
      const body = init.body ? JSON.parse(String(init.body)) : null;
      calls.push({ url: u, method, body });

      if (u.endsWith("/version")) {
        return new Response(JSON.stringify({ version: "2.2.49" }), { status: 200 });
      }
      if (u.endsWith("/projects") && method === "GET") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (u.endsWith("/projects") && method === "POST") {
        return new Response(JSON.stringify({ project_id: "proj-1", name: body.name, status: "opened" }), { status: 201 });
      }
      if (u.endsWith("/templates")) {
        return new Response(JSON.stringify(templates), { status: 200 });
      }
      if (u.endsWith("/projects/proj-1/nodes") && method === "GET") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (u.includes("/projects/proj-1/templates/")) {
        return new Response(
          JSON.stringify({
            node_id: "node-hub-1",
            name: body.name,
            status: "stopped",
            node_type: "ethernet_hub",
            x: body.x,
            y: body.y,
            ports: [],
          }),
          { status: 201 }
        );
      }
      if (u.endsWith("/projects/proj-1/nodes/node-hub-1") && method === "PUT") {
        return new Response(
          JSON.stringify({
            node_id: "node-hub-1",
            name: "HUB1",
            status: "stopped",
            node_type: "ethernet_hub",
            symbol: body.symbol,
            x: 0,
            y: 0,
            ports: [],
          }),
          { status: 200 }
        );
      }
      if (u.endsWith("/projects/proj-1/drawings") && method === "GET") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (u.endsWith("/projects/proj-1/drawings") && method === "POST") {
        return new Response(JSON.stringify({ drawing_id: "draw-1", ...body }), { status: 201 });
      }
      if (u.endsWith("/projects/proj-1/links")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    };

    try {
      const res = await deployRoute.POST(
        new Request("http://localhost/api/gns3/deploy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sandboxSlug: "hub-test",
            customDevices: [{ name: "HUB1", template: "ethernet_hub", x: 0, y: 0, symbol: ":/symbols/ethernet_hub.svg" }],
            customLinks: [],
            customDrawings: [{ kind: "note", text: "Core Hub", x: 10, y: 20 }],
          }),
        })
      );
      assert.equal(res.status, 200);
      assert.ok(calls.some((c) => c.url.endsWith("/projects/proj-1/templates/t-hub")));
      assert.ok(calls.some((c) => c.url.endsWith("/projects/proj-1/nodes/node-hub-1") && c.method === "PUT" && c.body?.symbol === ":/symbols/ethernet_hub.svg"));
      assert.ok(calls.some((c) => c.url.endsWith("/projects/proj-1/drawings") && c.method === "POST" && c.body?.svg?.includes("Core Hub")));
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

test("NetworkNodeGlyph: clasifica símbolos GNS3 multilayer, hub, nat, wireless y docker", () => {
  const { classifyDeviceKind } = loadTsModule("components/NetworkNodeGlyph.tsx");
  assert.equal(classifyDeviceKind(":/symbols/multilayer_switch.svg"), "multilayer_switch");
  assert.equal(classifyDeviceKind(":/symbols/ethernet_hub.svg"), "hub");
  assert.equal(classifyDeviceKind(":/symbols/nat.svg"), "nat");
  assert.equal(classifyDeviceKind(":/symbols/wireless_router.svg"), "wireless");
  assert.equal(classifyDeviceKind(":/symbols/docker_guest.svg"), "docker");
  assert.equal(classifyDeviceKind(":/symbols/router.svg"), "router");
  assert.equal(classifyDeviceKind(":/symbols/firewall.svg"), "firewall");
});

test("pcap-parser: maneja IHL < 20 de forma segura y escala timestamps nanosegundo (0xa1b23c4d)", () => {
  const { parsePcapBuffer } = loadTsModule("lib/pcap-parser.ts");

  // Nanosecond PCAP header (0xa1b23c4d) with 2 packets 500_000_000 ns apart
  const globalHeader = Buffer.alloc(24);
  globalHeader.writeUInt32LE(0xa1b23c4d, 0);
  globalHeader.writeUInt16LE(2, 4);
  globalHeader.writeUInt16LE(4, 6);
  globalHeader.writeUInt32LE(65535, 16);
  globalHeader.writeUInt32LE(1, 20);

  const malformedIpv4 = Buffer.alloc(14 + 20);
  malformedIpv4.writeUInt16BE(0x0800, 12);
  malformedIpv4[14] = 0x42; // version 4, IHL = 2 (8 bytes < 20)
  malformedIpv4[14 + 9] = 6; // TCP
  Buffer.from([10, 1, 1, 1]).copy(malformedIpv4, 14 + 12);
  Buffer.from([10, 1, 1, 2]).copy(malformedIpv4, 14 + 16);

  const rec1 = Buffer.alloc(16);
  rec1.writeUInt32LE(1700000000, 0);
  rec1.writeUInt32LE(0, 4);
  rec1.writeUInt32LE(malformedIpv4.length, 8);
  rec1.writeUInt32LE(malformedIpv4.length, 12);

  const rec2 = Buffer.alloc(16);
  rec2.writeUInt32LE(1700000000, 0);
  rec2.writeUInt32LE(500_000_000, 4);
  rec2.writeUInt32LE(malformedIpv4.length, 8);
  rec2.writeUInt32LE(malformedIpv4.length, 12);

  const buf = Buffer.concat([globalHeader, rec1, malformedIpv4, rec2, malformedIpv4]);
  const pkts = parsePcapBuffer(buf);
  assert.equal(pkts.length, 2);
  assert.equal(pkts[0].protocol, "IPv4");
  assert.match(pkts[0].info, /Malformed IPv4 header/);
  assert.equal(pkts[0].timeOffset, "0.0000");
  assert.equal(pkts[1].timeOffset, "0.5000");
});

test("gns3-catalog: resolveGns3Template normaliza espacios múltiples y no hace match en cadenas de 1 carácter", () => {
  const { resolveGns3Template } = loadTsModule("lib/gns3-catalog.ts");
  const templates = [
    { template_id: "t-sw", name: "Ethernet switch", template_type: "ethernet_switch", category: "switch", default_name_format: "Switch{0}", builtin: true },
    { template_id: "t-hub", name: "Ethernet hub", template_type: "ethernet_hub", category: "switch", default_name_format: "Hub{0}", builtin: true },
  ];
  assert.equal(resolveGns3Template("ethernet   hub", templates)?.template_id, "t-hub");
  assert.equal(resolveGns3Template("ethernet\tswitch", templates)?.template_id, "t-sw");
  assert.equal(resolveGns3Template("e", templates), undefined);
  assert.equal(resolveGns3Template("x", templates), undefined);
});

test("api/sandbox: resiliencia ante JSON corrupto / 'null' y normalización de slug", async () => {
  await withIsolatedDb(async () => {
    const dbMod = loadTsModule("lib/db.ts");
    const db = dbMod.getDb();
    db.prepare(`
      INSERT INTO custom_topologies (slug, title, devices_json, links_json, drawings_json)
      VALUES ('corrupt-row', 'Corrupt Row', '{not-json', 'null', '123')
    `).run();

    const sandboxRoute = loadTsModule("app/api/sandbox/route.ts");
    const getRes = await sandboxRoute.GET();
    assert.equal(getRes.status, 200);
    const getJson = await getRes.json();
    const row = getJson.topologies.find((t) => t.slug === "corrupt-row");
    assert.ok(row);
    assert.deepEqual(row.devices, []);
    assert.deepEqual(row.links, []);
    assert.deepEqual(row.drawings, []);

    const postRes = await sandboxRoute.POST(
      new Request("http://localhost/api/sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "   ",
          title: "---Mi Lab---",
          devices: [{ name: "R1", template: "vios-l3", x: 0, y: 0 }],
          links: [],
        }),
      })
    );
    assert.equal(postRes.status, 200);
    const postJson = await postRes.json();
    assert.equal(postJson.topology.slug, "mi-lab");
  });
});

test("api/gns3/deploy & api/gns3/studio: validaciones 400 y manejo de fallos 502 en clear_canvas", async () => {
  await withIsolatedDb(async () => {
    const deployRoute = loadTsModule("app/api/gns3/deploy/route.ts");
    const studioRoute = loadTsModule("app/api/gns3/studio/route.ts");

    // Deploy: unknown action -> 400
    const badActionDeploy = await deployRoute.POST(
      new Request("http://localhost/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sandboxPreset: "ccna-free-3r", action: "explode" }),
      })
    );
    assert.equal(badActionDeploy.status, 400);

    // Deploy: malformed customDevices -> 400
    const badCustomDeploy = await deployRoute.POST(
      new Request("http://localhost/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customDevices: [{ name: "R1", template: "" }] }),
      })
    );
    assert.equal(badCustomDeploy.status, 400);

    const emptyCustomDeploy = await deployRoute.POST(
      new Request("http://localhost/api/gns3/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customDevices: [] }),
      })
    );
    assert.equal(emptyCustomDeploy.status, 400);

    // Studio: invalid batch_node_action -> 400
    const badBatch = await studioRoute.POST(
      new Request("http://localhost/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "batch_node_action",
          projectId: "p1",
          nodeIds: ["n1"],
          nodeAction: "destroy_everything",
        }),
      })
    );
    assert.equal(badBatch.status, 400);

    // Studio: invalid add_link port index -> 400
    const badLinkPort = await studioRoute.POST(
      new Request("http://localhost/api/gns3/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_link",
          projectId: "p1",
          nodeAId: "n1",
          adapterA: -1,
          portA: 0,
          nodeBId: "n2",
          adapterB: 0,
          portB: 0,
        }),
      })
    );
    assert.equal(badLinkPort.status, 400);

    // Studio: clear_canvas failure -> 502 with failed count
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      const method = init.method || "GET";
      if (u.endsWith("/nodes/stop")) return new Response("{}", { status: 200 });
      if (u.endsWith("/nodes") && method === "GET") {
        return new Response(JSON.stringify([{ node_id: "n1" }]), { status: 200 });
      }
      if (u.endsWith("/links") && method === "GET") return new Response("[]", { status: 200 });
      if (u.endsWith("/drawings") && method === "GET") return new Response("[]", { status: 200 });
      if (u.endsWith("/nodes/n1") && method === "DELETE") {
        return new Response("Permission denied", { status: 500 });
      }
      return new Response("{}", { status: 200 });
    };
    try {
      const failedClear = await studioRoute.POST(
        new Request("http://localhost/api/gns3/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "clear_canvas", projectId: "p1" }),
        })
      );
      assert.equal(failedClear.status, 502);
      const failedJson = await failedClear.json();
      assert.equal(failedJson.failed, 1);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

test("NodeConfigureModal & Sandbox: preservación de puertos Cloud y utilidades offline", () => {
  const modalSrc = fs.readFileSync(path.join(ROOT, "components/NodeConfigureModal.tsx"), "utf8");
  assert.match(modalSrc, /Array\.isArray\(p\.ports_mapping\)\s*&&\s*p\.ports_mapping\.length\s*>\s*0/);
  assert.match(modalSrc, /node\.ports\.map\(/);

  const sandboxSrc = fs.readFileSync(path.join(ROOT, "app/sandbox/page.tsx"), "utf8");
  assert.match(sandboxSrc, /function getUniqueCopyName/);
  assert.match(sandboxSrc, /deletedLinkIds/);
  assert.match(sandboxSrc, /templateSlug:\s*tpl\.name/);
});

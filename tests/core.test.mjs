import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);

const tsCache = new Map();
function loadTsModule(relPath) {
  if (tsCache.has(relPath)) return tsCache.get(relPath);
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
  tsCache.set(relPath, mod.exports);
  const customRequire = (specifier) => {
    if (specifier.startsWith("@/")) {
      const target = specifier.slice(2);
      const tsCandidate = target.endsWith(".ts") ? target : `${target}.ts`;
      if (fs.existsSync(path.join(ROOT, tsCandidate))) {
        return loadTsModule(tsCandidate);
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

test("subnet-utils: IPv4 subnetting, CIDR/wildcard, VLSM y route summarization", () => {
  const subnet = loadTsModule("lib/subnet-utils.ts");

  const s = subnet.calculateSubnet("192.168.10.45", 26);
  assert.equal(s.network, "192.168.10.0");
  assert.equal(s.broadcast, "192.168.10.63");
  assert.equal(s.mask, "255.255.255.192");
  assert.equal(s.wildcard, "0.0.0.63");
  assert.equal(s.firstHost, "192.168.10.1");
  assert.equal(s.lastHost, "192.168.10.62");
  assert.equal(s.usableHosts, 62);
  assert.equal(subnet.maskToCidr("255.255.255.192"), 26);
  assert.equal(subnet.cidrToMask(26), "255.255.255.192");

  const vlsm = subnet.calculateVLSM("10.10.0.0", 24, [
    { id: "lan", name: "LAN", hostsNeeded: 50 },
    { id: "wan", name: "WAN", hostsNeeded: 2 },
  ]);
  assert.equal(vlsm.allocated.length, 2);
  assert.equal(vlsm.allocated[0].network, "10.10.0.0");
  assert.equal(vlsm.allocated[0].cidr, 26);
  assert.equal(vlsm.allocated[1].network, "10.10.0.64");
  assert.equal(vlsm.allocated[1].cidr, 30);

  const sum = subnet.summarizeRoutes([
    "172.16.4.0",
    "172.16.5.0",
    "172.16.6.0",
    "172.16.7.0",
  ]);
  assert.equal(sum.summaryRoute, "172.16.4.0/22");
  assert.equal(sum.summaryMask, "255.255.252.0");
});

test("pcap-parser: decodifica ICMP IPv4 y OSPF encapsulado en 802.1Q VLAN", () => {
  const { parsePcapBuffer } = loadTsModule("lib/pcap-parser.ts");

  assert.deepEqual(parsePcapBuffer(Buffer.alloc(10)), []);

  // Frame 1: Ethernet(14) + IPv4(20) + ICMP Echo Request(8)
  const icmpFrame = Buffer.alloc(14 + 20 + 8);
  icmpFrame.writeUInt16BE(0x0800, 12);
  icmpFrame[14] = 0x45;
  icmpFrame[14 + 9] = 1; // ICMP
  Buffer.from([10, 0, 0, 1]).copy(icmpFrame, 14 + 12);
  Buffer.from([10, 0, 0, 2]).copy(icmpFrame, 14 + 16);
  icmpFrame[14 + 20] = 8; // Echo request

  const parsedIcmp = parsePcapBuffer(buildPcapWithFrame(icmpFrame));
  assert.equal(parsedIcmp.length, 1);
  assert.equal(parsedIcmp[0].protocol, "ICMP");
  assert.equal(parsedIcmp[0].src, "10.0.0.1");
  assert.equal(parsedIcmp[0].dst, "10.0.0.2");
  assert.equal(parsedIcmp[0].info, "Echo (ping) request");

  // Frame 2: Ethernet(14) + 802.1Q VLAN 20(4) + IPv4(20) + OSPF Hello(2)
  const ospfFrame = Buffer.alloc(14 + 4 + 20 + 4);
  ospfFrame.writeUInt16BE(0x8100, 12);
  ospfFrame.writeUInt16BE(20, 14);
  ospfFrame.writeUInt16BE(0x0800, 16);
  ospfFrame[18] = 0x45;
  ospfFrame[18 + 9] = 89; // OSPF
  Buffer.from([192, 168, 20, 1]).copy(ospfFrame, 18 + 12);
  Buffer.from([224, 0, 0, 5]).copy(ospfFrame, 18 + 16);
  ospfFrame[18 + 20] = 2; // OSPFv2
  ospfFrame[18 + 21] = 1; // Hello

  const parsedOspf = parsePcapBuffer(buildPcapWithFrame(ospfFrame));
  assert.equal(parsedOspf.length, 1);
  assert.equal(parsedOspf[0].vlan, 20);
  assert.equal(parsedOspf[0].protocol, "OSPF");
  assert.equal(parsedOspf[0].info, "Hello Packet");
});

test("catálogo académico v1.2.0: conteos globales, checks RegExp y validador CLI", () => {
  const modDir = path.join(ROOT, "content/ccna/modules");
  const modFolders = fs
    .readdirSync(modDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  assert.equal(modFolders.length, 6);

  let ccnaLessons = 0;
  for (const m of modFolders) {
    const files = fs
      .readdirSync(path.join(modDir, m.name))
      .filter((f) => f.endsWith(".md"));
    ccnaLessons += files.length;
  }
  assert.equal(ccnaLessons, 56);

  const ccnaLabsDir = path.join(ROOT, "content/ccna/labs");
  const ccnaLabDirs = fs
    .readdirSync(ccnaLabsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  assert.equal(ccnaLabDirs.length, 50);

  const tracksDir = path.join(ROOT, "content/tracks");
  const trackDirs = fs
    .readdirSync(tracksDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  assert.equal(trackDirs.length, 5);

  let trackLessons = 0;
  let trackLabs = 0;
  const allLabFiles = ccnaLabDirs.map((d) =>
    path.join(ccnaLabsDir, d.name, "lab.json")
  );

  for (const t of trackDirs) {
    const tLessonsPath = path.join(tracksDir, t.name, "lessons");
    if (fs.existsSync(tLessonsPath)) {
      const modDirs = fs
        .readdirSync(tLessonsPath, { withFileTypes: true })
        .filter((d) => d.isDirectory());
      for (const md of modDirs) {
        trackLessons += fs
          .readdirSync(path.join(tLessonsPath, md.name))
          .filter((f) => f.endsWith(".md")).length;
      }
    }
    const tLabsPath = path.join(tracksDir, t.name, "labs");
    const tLabFolders = fs
      .readdirSync(tLabsPath, { withFileTypes: true })
      .filter((d) => d.isDirectory());
    trackLabs += tLabFolders.length;
    for (const l of tLabFolders) {
      allLabFiles.push(path.join(tLabsPath, l.name, "lab.json"));
    }
  }

  assert.equal(trackLessons, 96);
  assert.equal(trackLabs, 156);
  assert.equal(ccnaLessons + trackLessons, 152);
  assert.equal(ccnaLabDirs.length + trackLabs, 206);

  // Spot-check de nuevas lecciones v1.2.0 alineadas a currículas oficiales
  for (const requiredLessonPath of [
    "content/tracks/ccna-security/lessons/sec-m5-vpn/17-criptografia-simetrica-asimetrica-hash-y-dh.md",
    "content/tracks/ccnp/lessons/ccnp-m2-infra/20-conmutacion-cef-fib-rib-tcam-y-ptp.md",
    "content/tracks/ccnp/lessons/ccnp-m4-spcor/20-arquitecturas-sp-transporte-5g-carrier-ethernet-y-transicion-ipv6.md",
    "content/tracks/ccnp/lessons/ccnp-m4-spcor/21-seguridad-sp-rtbh-flowspec-bgpsec-ztp-y-gnmi.md",
    "content/tracks/fortigate/lessons/fg-m2-servicios-avanzado/16-inspeccion-flujo-vs-proxy-dns-filter-rpf-y-admin.md",
    "content/tracks/linux-rhcsa/lessons/lnx-m1-fundamentos/09-herramientas-esenciales-redireccion-enlaces-tar-y-ayuda.md",
    "content/tracks/linux-rhcsa/lessons/lnx-m2-rhcsa/13-usuarios-grupos-sudoers-umask-y-procesos-nice.md",
    "content/tracks/linux-rhcsa/lessons/lnx-m2-rhcsa/14-sistemas-archivos-xfs-ext4-vfat-nfs-autofs-y-flatpak.md",
    "content/tracks/kali-linux/lessons/kali-m1-auditoria/14-arquitectura-kali-klcp-apt-dpkg-fhs-y-live-build.md",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, requiredLessonPath)), `Falta lección v1.2.0 requerida: ${requiredLessonPath}`);
  }

  // Validar presencia clave de nuevos labs v1.0.4–v1.2.0 por track
  const trackSlugs = new Set(allLabFiles.map((p) => path.basename(path.dirname(p))));
  for (const requiredSlug of [
    "lab-45-wlc-wlan-basico",
    "lab-46-ipv6-first-hop-security",
    "lab-47-rommon-tftp-upgrade-y-password-recovery",
    "lab-48-python-netmiko-inventario-ios",
    "lab-49-restconf-ansible-ios-xe",
    "lab-50-terraform-iac-y-api-rest-auth",
    "ccnp-41-multicast-pim-sm-rp",
    "ccnp-50-csr1000v-flexvpn-ikev2",
    "ccnp-51-eem-syslog-ipsla-tracking-automatizacion",
    "ccnp-52-isis-multiarea-wide-metrics-y-route-leaking",
    "ccnp-53-cef-pbr-ptp-y-bgp-flowspec-rtbh",
    "fg-15-fortimanager-adoms-policy-push",
    "fg-22-security-fabric-root-downstream-integrador",
    "fg-23-vdoms-multi-tenancy-e-inter-vdom",
    "fg-24-virtual-wire-pair-y-local-in-hardening",
    "sec-26-cisco-ftd-fmc-ngfw",
    "sec-32-forense-ataques-wireshark-hardening",
    "sec-33-seguridad-email-web-y-hardening-tls",
    "sec-34-incident-response-siem-y-auditd",
    "lnx-25-particionado-gpt-lvm-basico",
    "lnx-32-simulacro-integrador-ex200",
    "kali-03-nmap-nse-snmp-dns",
    "kali-10-blue-team-suricata-ids-hardening",
    "kali-11-explotacion-reverse-shell-y-postexplotacion",
    "kali-13-ad-wireless-y-reporte-pentest",
  ]) {
    assert.ok(trackSlugs.has(requiredSlug), `Falta lab v1.0.4 requerido: ${requiredSlug}`);
  }

  // Validar todos los checks y patrones regex (string | string[]) de los 206 labs
  for (const labPath of allLabFiles) {
    const lab = JSON.parse(fs.readFileSync(labPath, "utf8"));
    for (const chk of lab.checks || []) {
      assert.ok(chk.device && chk.command, `Check inválido en ${labPath}`);
      assert.ok(chk.points > 0, `Check sin puntos positivos en ${labPath}`);
      const regexList = Array.isArray(chk.regex)
        ? chk.regex
        : typeof chk.regex === "string"
        ? [chk.regex]
        : [];
      for (const pat of regexList) {
        assert.doesNotThrow(
          () => new RegExp(pat, "im"),
          `RegExp inválido en ${labPath}: ${pat}`
        );
      }
    }
  }

  // Verificar bancos de examen (390 preguntas: CCNA 90P, 5 Tracks x 60P)
  const ccnaExam = JSON.parse(
    fs.readFileSync(path.join(ROOT, "content/exams/ccna-practice.json"), "utf8")
  );
  const trackExams = JSON.parse(
    fs.readFileSync(path.join(ROOT, "content/exams/tracks-practice.json"), "utf8")
  );
  const trackQTotal = Object.values(trackExams).reduce(
    (sum, bank) => sum + (Array.isArray(bank?.questions) ? bank.questions.length : 0),
    0
  );
  assert.equal(ccnaExam.questions.length, 90);
  assert.equal(trackExams["ccnp"]?.questions?.length, 60);
  assert.equal(trackExams["fortigate"]?.questions?.length, 60);
  assert.equal(trackExams["ccna-security"]?.questions?.length, 60);
  assert.equal(trackExams["linux-rhcsa"]?.questions?.length, 60);
  assert.equal(trackExams["kali-linux"]?.questions?.length, 60);
  assert.equal(trackQTotal, 300);
  assert.equal(ccnaExam.questions.length + trackQTotal, 390);

  // Verificar manuales (39)
  const manualsCount = fs
    .readdirSync(path.join(ROOT, "content/manuals"))
    .filter((f) => f.endsWith(".md")).length;
  assert.equal(manualsCount, 39);

  // Ejecutar validador oficial
  execFileSync("node", ["tools/validate-content.mjs"], {
    cwd: ROOT,
    stdio: "pipe",
  });
});

test("gns3-catalog: verificación de imágenes disponibles, detección de conflictos de puertos y presets", () => {
  const cat = loadTsModule("lib/gns3-catalog.ts");

  const templates = [
    { template_id: "t1", name: "vios-l3", template_type: "qemu", category: "router", default_name_format: "{name}-{0}", builtin: false, hda_disk_image: "vios-l3.qcow2", adapters: 4 },
    { template_id: "t2", name: "broken-vm", template_type: "qemu", category: "firewall", default_name_format: "{name}-{0}", builtin: false, hda_disk_image: "missing-fw.qcow2", adapters: 4 },
    { template_id: "t3", name: "VPCS", template_type: "vpcs", category: "guest", default_name_format: "PC{0}", builtin: true },
  ];
  const qemuImages = [
    { filename: "vios-l3.qcow2", filesize: 57_000_000 },
    { filename: "csr1000vng-17.03.4a.qcow2", filesize: 1_450_000_000 },
    { filename: "empty20G.qcow2", filesize: 196_000 },
    { filename: "OVMF_CODE.fd", filesize: 3_600_000 },
  ];

  const { catalog, unregisteredImages } = cat.evaluateTemplatesCatalog(templates, qemuImages);
  const vios = catalog.find((c) => c.name === "vios-l3");
  const broken = catalog.find((c) => c.name === "broken-vm");
  const vpcs = catalog.find((c) => c.name === "VPCS");

  assert.equal(vios.available, true);
  assert.equal(broken.available, false);
  assert.match(broken.missingReason, /missing-fw\.qcow2/);
  assert.equal(vpcs.available, true);

  assert.equal(unregisteredImages.length, 1);
  assert.equal(unregisteredImages[0].suggestedName, "cisco-csr1000v");
  assert.equal(unregisteredImages[0].suggestedCategory, "router");

  const links = [
    {
      nodes: [
        { node_id: "n1", adapter_number: 0, port_number: 0 },
        { node_id: "n2", adapter_number: 0, port_number: 0 },
      ],
    },
  ];
  assert.ok(cat.hasLinkPortConflict(links, "n1", 0, 0, "n3", 0, 0));
  assert.ok(cat.hasLinkPortConflict(links, "n1", 1, 0, "n1", 2, 0));
  assert.equal(cat.hasLinkPortConflict(links, "n1", 1, 0, "n2", 1, 0), null);

  // Verificar resolución de nombres reales de interfaces (GigabitEthernet0/0 <-> ether1)
  const nodeR1 = {
    node_id: "r1",
    name: "R1",
    status: "started",
    node_type: "qemu",
    x: 0,
    y: 0,
    ports: [
      { adapter_number: 0, port_number: 0, name: "GigabitEthernet0/0", short_name: "Gi0/0", link_type: "ethernet" },
      { adapter_number: 1, port_number: 0, name: "GigabitEthernet0/1", short_name: "Gi0/1", link_type: "ethernet" },
    ],
  };
  const nodeChr = {
    node_id: "chr1",
    name: "CHR1",
    status: "started",
    node_type: "qemu",
    x: 200,
    y: 0,
    ports: [
      { adapter_number: 0, port_number: 0, name: "ether1", short_name: "ether1", link_type: "ethernet" },
    ],
  };
  const mapById = new Map([
    ["r1", nodeR1],
    ["chr1", nodeChr],
  ]);
  const nameById = new Map([
    ["r1", "R1"],
    ["chr1", "CHR1"],
  ]);
  const realLinks = [
    {
      link_id: "lk-real",
      suspend: true,
      nodes: [
        { node_id: "r1", adapter_number: 0, port_number: 0 },
        { node_id: "chr1", adapter_number: 0, port_number: 0 },
      ],
    },
  ];
  const r1Ports = cat.mapNodePortsWithLinks(nodeR1, realLinks, nameById, mapById);
  assert.equal(r1Ports[0].name, "GigabitEthernet0/0");
  assert.equal(r1Ports[0].shortName, "Gi0/0");
  assert.equal(r1Ports[0].peerNodeName, "CHR1");
  assert.equal(r1Ports[0].peerPortName, "ether1");
  assert.equal(r1Ports[0].linkSuspended, true);

  // Verificar detección de imágenes FMG, FAZ, ISE, FTD, FMC, pfSense, Ubuntu Wireless, IOU y Dynamips
  assert.equal(cat.inferImagePreset("FMG_VM64_KVM-v7.2.0.qcow2", "qemu").suggestedName, "fortimanager");
  assert.equal(cat.inferImagePreset("FAZ_VM64_KVM-v7.2.1.qcow2", "qemu").suggestedName, "fortianalyzer");
  assert.equal(cat.inferImagePreset("ise-3.3.0.430.qcow2", "qemu").suggestedName, "ise-3-3-0-430");
  assert.equal(cat.inferImagePreset("cisco-ftd-7.3.1.qcow2", "qemu").suggestedCategory, "firewall");
  assert.equal(cat.inferImagePreset("pfsense-ce-2.6.0.qcow2", "qemu").suggestedCategory, "firewall");
  assert.equal(cat.inferImagePreset("ubuntu-wireless-24-04-202604.qcow2", "qemu").suggestedCategory, "guest");
  assert.equal(cat.inferImagePreset("L2-ADVENTERPRISEK9-M-15.2.bin", "iou").suggestedCategory, "switch");
  assert.equal(cat.inferImagePreset("c7200-adventerprisek9.image", "dynamips").suggestedCategory, "router");
});

test("sse-client: parseo progresivo de streams SSE y fallback JSON", async () => {
  const { consumeAiTutorResponse } = loadTsModule("lib/sse-client.ts");

  const sseBody = new ReadableStream({
    start(controller) {
      const enc = new TextEncoder();
      controller.enqueue(enc.encode('data: {"delta":"Hola ","provider":"ollama","model":"qwen2.5"}\n\n'));
      controller.enqueue(enc.encode('data: {"delta":"OSPF","provider":"ollama","model":"qwen2.5","done":true}\n\n'));
      controller.close();
    },
  });
  const sseRes = new Response(sseBody, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
  const chunks = [];
  const sseOut = await consumeAiTutorResponse(sseRes, "fallback", (acc, meta, first) => {
    chunks.push({ acc, meta, first });
  });
  assert.equal(sseOut.streamed, true);
  assert.equal(sseOut.content, "Hola OSPF");
  assert.equal(sseOut.provider, "ollama");
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].first, true);
  assert.equal(chunks[1].first, false);

  const jsonRes = new Response(JSON.stringify({ reply: "OK", provider: "local", model: "h" }), {
    headers: { "Content-Type": "application/json" },
  });
  const jsonOut = await consumeAiTutorResponse(jsonRes, "fallback", () => {});
  assert.equal(jsonOut.streamed, false);
  assert.equal(jsonOut.content, "OK");
});

test("subnet-utils: formatIPv6 RFC 5952 compresión y manejo seguro de entradas inválidas", () => {
  const { formatIPv6 } = loadTsModule("lib/subnet-utils.ts");

  const doc = formatIPv6("2001:0db8:0000:0000:0000:ff00:0042:8329");
  assert.equal(doc.expanded, "2001:0db8:0000:0000:0000:ff00:0042:8329");
  assert.equal(doc.compressed, "2001:db8::ff00:42:8329");
  assert.equal(doc.isGlobalUnicast, true);

  const loopback = formatIPv6("::1");
  assert.equal(loopback.expanded, "0000:0000:0000:0000:0000:0000:0000:0001");
  assert.equal(loopback.compressed, "::1");

  const invalid = formatIPv6("2001::1::2");
  assert.equal(invalid.type, "Inválida");

  const tooMany = formatIPv6("1:2:3:4:5:6:7:8:9");
  assert.equal(tooMany.type, "Inválida");
});

test("security & content: validación de slugs, URLs, colores SVG, .env y lectura sin docs", () => {
  const sec = loadTsModule("lib/security.ts");
  assert.equal(sec.isSafeSlug("lab-01-configuracion-basica"), true);
  assert.equal(sec.isSafeSlug("../secret"), false);
  assert.equal(sec.isSafeSlug("a/b"), false);

  assert.equal(sec.isValidGithubRepo("GuifMur98/NetworkStudio"), true);
  assert.equal(sec.isValidGithubRepo("owner/repo?foo=bar"), false);
  assert.equal(sec.isValidGithubRepo("owner/.."), false);

  assert.equal(sec.stripEnvNewlines("abc\r\nEVIL=1"), "abcEVIL=1");
  assert.equal(sec.sanitizeSvgColor("#38f0c8", "#000"), "#38f0c8");
  assert.equal(sec.sanitizeSvgColor('" onload="alert(1)', "#000"), "#000");

  assert.equal(sec.isSafeHttpUrl("https://1drv.ms/u/s!abc"), true);
  assert.equal(sec.isSafeHttpUrl("http://169.254.169.254/latest/meta-data/"), false);
  assert.equal(sec.isSafeHttpUrl("file:///etc/passwd"), false);

  const content = loadTsModule("lib/content.ts");
  assert.equal(content.getLab("../package.json"), null);
  assert.equal(content.getManual("../../.env"), null);
  const metaLabs = content.getAllLabs(false);
  assert.equal(metaLabs.length, 50);
  assert.equal(metaLabs[0].guide, "");
});

test("gns3-telnet: detección de backup commands, limpieza ANSI e IAC", () => {
  const telnet = loadTsModule("lib/gns3-telnet.ts");
  assert.equal(telnet.getBackupCommandForTemplate("fortigate"), "show full-configuration");
  assert.equal(telnet.getBackupCommandForTemplate("vpcs"), "show");
  assert.equal(telnet.getBackupCommandForTemplate("ubuntu-wireless-24-04-202604"), "ip -brief addr && ip route");
  assert.equal(telnet.getBackupCommandForTemplate("vios-l3"), "show running-config");

  const iacPayload = Buffer.from([0xff, 0xfd, 0x03, 0x52, 0x31, 0x23, 0xff, 0xfa, 0x18, 0x01, 0xff, 0xf0]);
  assert.equal(telnet.stripTelnetIac(iacPayload), "R1#");
  assert.equal(telnet.cleanTerminalText("\x1b[32mOK\x1b[0m\r\n"), "OK\n");
});

test("db & settings: inicialización SQLite aislada, redacción de secretos y reset", () => {
  const os = require("node:os");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ns-test-db-"));
  const prevDbPath = process.env.DATABASE_PATH;
  const prevGns3Host = process.env.GNS3_HOST;
  const prevGlobalDb = globalThis.__networkstudio_db;
  process.env.DATABASE_PATH = path.join(tmpDir, "test.db");
  delete process.env.GNS3_HOST;
  delete globalThis.__networkstudio_db;

  let db;
  try {
    const dbMod = loadTsModule("lib/db.ts");
    db = dbMod.getDb();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((r) => r.name);
    assert.ok(tables.includes("user_settings"));
    assert.ok(tables.includes("lesson_progress"));
    assert.ok(tables.includes("lab_progress"));
    assert.ok(tables.includes("subnet_stats"));

    const settings = loadTsModule("lib/settings.ts");
    assert.equal(settings.getPublicRuntimeConfig().needsSetup, true);

    settings.saveRuntimeConfig({
      gns3Host: "192.168.56.10:3080",
      gns3Pass: "SuperSecretPass!",
      geminiApiKey: "AIzaFakeTestKey123",
      githubRepo: "GuifMur98/NetworkStudio",
      setupCompleted: true,
      syncEnvFile: false,
    });

    const pub = settings.getPublicRuntimeConfig();
    assert.equal(pub.gns3Host, "http://192.168.56.10:3080");
    assert.equal(pub.hasGns3Pass, true);
    assert.equal(pub.hasGeminiKey, true);
    assert.equal(pub.needsSetup, false);
    assert.equal("gns3Pass" in pub, false);
    assert.equal("geminiApiKey" in pub, false);

    settings.resetSettingsToEnvDefaults();
    const runtimeAfterReset = settings.getRuntimeConfig();
    assert.notEqual(runtimeAfterReset.gns3Pass, "SuperSecretPass!");
    assert.equal(settings.getPublicRuntimeConfig().needsSetup, true);
  } finally {
    try {
      db?.close();
    } catch {}
    delete globalThis.__networkstudio_db;
    if (prevGlobalDb) globalThis.__networkstudio_db = prevGlobalDb;
    if (prevDbPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = prevDbPath;
    if (prevGns3Host === undefined) delete process.env.GNS3_HOST;
    else process.env.GNS3_HOST = prevGns3Host;
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    } catch {}
  }
});

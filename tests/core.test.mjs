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

function loadTsModule(relPath) {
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
  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`,
    { filename: fullPath }
  );
  fn(mod.exports, require, mod, fullPath, path.dirname(fullPath));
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

test("catálogo académico v1.0.3: conteos globales, checks RegExp y validador CLI", () => {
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
  assert.equal(ccnaLessons, 51);

  const ccnaLabsDir = path.join(ROOT, "content/ccna/labs");
  const ccnaLabDirs = fs
    .readdirSync(ccnaLabsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  assert.equal(ccnaLabDirs.length, 47);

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

  assert.equal(trackLessons, 61);
  assert.equal(trackLabs, 146);
  assert.equal(ccnaLessons + trackLessons, 112);
  assert.equal(ccnaLabDirs.length + trackLabs, 193);

  // Validar presencia clave de nuevos labs v1.0.4 por track
  const trackSlugs = new Set(allLabFiles.map((p) => path.basename(path.dirname(p))));
  for (const requiredSlug of [
    "lab-45-wlc-wlan-basico",
    "lab-46-ipv6-first-hop-security",
    "lab-47-rommon-tftp-upgrade-y-password-recovery",
    "ccnp-41-multicast-pim-sm-rp",
    "ccnp-50-csr1000v-flexvpn-ikev2",
    "fg-15-fortimanager-adoms-policy-push",
    "fg-22-security-fabric-root-downstream-integrador",
    "sec-26-cisco-ftd-fmc-ngfw",
    "sec-32-forense-ataques-wireshark-hardening",
    "lnx-25-particionado-gpt-lvm-basico",
    "lnx-32-simulacro-integrador-ex200",
    "kali-03-nmap-nse-snmp-dns",
    "kali-10-blue-team-suricata-ids-hardening",
  ]) {
    assert.ok(trackSlugs.has(requiredSlug), `Falta lab v1.0.4 requerido: ${requiredSlug}`);
  }

  // Validar todos los checks y patrones regex de los 193 labs
  for (const labPath of allLabFiles) {
    const lab = JSON.parse(fs.readFileSync(labPath, "utf8"));
    for (const chk of lab.checks || []) {
      assert.ok(chk.device && chk.command, `Check inválido en ${labPath}`);
      assert.ok(chk.points > 0, `Check sin puntos positivos en ${labPath}`);
      if (chk.regex) {
        assert.doesNotThrow(
          () => new RegExp(chk.regex, "im"),
          `RegExp inválido en ${labPath}: ${chk.regex}`
        );
      }
    }
  }

  // Verificar bancos de examen (250 preguntas incluyendo Kali Linux 40P)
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
  assert.equal(trackExams["kali-linux"]?.questions?.length, 40);
  assert.equal(trackQTotal, 160);
  assert.equal(ccnaExam.questions.length + trackQTotal, 250);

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

  // Verificar detección de imágenes FMG, FAZ, ISE, IOU y Dynamips
  assert.equal(cat.inferImagePreset("FMG_VM64_KVM-v7.2.0.qcow2", "qemu").suggestedName, "fortimanager");
  assert.equal(cat.inferImagePreset("FAZ_VM64_KVM-v7.2.1.qcow2", "qemu").suggestedName, "fortianalyzer");
  assert.equal(cat.inferImagePreset("ise-3.3.0.430.qcow2", "qemu").suggestedName, "ise-3-3-0-430");
  assert.equal(cat.inferImagePreset("L2-ADVENTERPRISEK9-M-15.2.bin", "iou").suggestedCategory, "switch");
  assert.equal(cat.inferImagePreset("c7200-adventerprisek9.image", "dynamips").suggestedCategory, "router");
});

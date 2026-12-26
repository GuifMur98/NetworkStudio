import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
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

test("isValidIpv4 y isValidSubnetMask: validan octetos y máscaras contiguas estrictamente", () => {
  const { isValidIpv4, isValidSubnetMask } = loadTsModule("lib/subnet-utils.ts");

  assert.equal(isValidIpv4("192.168.10.1"), true);
  assert.equal(isValidIpv4("0.0.0.0"), true);
  assert.equal(isValidIpv4("255.255.255.255"), true);
  assert.equal(isValidIpv4(" 10.0.0.1 "), true);

  assert.equal(isValidIpv4("256.0.0.1"), false);
  assert.equal(isValidIpv4("999.999.999.999"), false);
  assert.equal(isValidIpv4("192.168.1"), false);
  assert.equal(isValidIpv4("192.168.1.1.1"), false);
  assert.equal(isValidIpv4("abc.def.0.1"), false);
  assert.equal(isValidIpv4("-1.0.0.0"), false);
  assert.equal(isValidIpv4(""), false);

  assert.equal(isValidSubnetMask("255.255.255.0"), true);
  assert.equal(isValidSubnetMask("255.255.255.192"), true);
  assert.equal(isValidSubnetMask("255.255.255.254"), true);
  assert.equal(isValidSubnetMask("255.255.255.255"), true);
  assert.equal(isValidSubnetMask("0.0.0.0"), true);

  assert.equal(isValidSubnetMask("255.255.255.100"), false);
  assert.equal(isValidSubnetMask("255.0.255.0"), false);
  assert.equal(isValidSubnetMask("0.255.255.255"), false);
  assert.equal(isValidSubnetMask("255.255.255.256"), false);
});

test("tryCalculateSubnet y wildcardToMask: soportan /0-/32 y rechazan entradas inválidas", () => {
  const { tryCalculateSubnet, wildcardToMask } = loadTsModule("lib/subnet-utils.ts");

  const r31 = tryCalculateSubnet("10.0.0.1", 31);
  assert.ok(r31);
  assert.equal(r31.network, "10.0.0.0");
  assert.equal(r31.firstHost, "10.0.0.0");
  assert.equal(r31.lastHost, "10.0.0.1");
  assert.equal(r31.usableHosts, 2);

  const r32 = tryCalculateSubnet("10.0.0.5", 32);
  assert.ok(r32);
  assert.equal(r32.network, "10.0.0.5");
  assert.equal(r32.broadcast, "10.0.0.5");
  assert.equal(r32.usableHosts, 1);

  assert.equal(tryCalculateSubnet("999.1.1.1", 24), null);
  assert.equal(tryCalculateSubnet("192.168.1", 24), null);
  assert.equal(tryCalculateSubnet("192.168.1.1", 33), null);
  assert.equal(tryCalculateSubnet("192.168.1.1", -1), null);
  assert.equal(tryCalculateSubnet("192.168.1.1", 24.5), null);

  assert.equal(wildcardToMask("0.0.0.255"), "255.255.255.0");
  assert.equal(wildcardToMask("0.0.0.63"), "255.255.255.192");
  assert.equal(wildcardToMask("0.0.0.0"), "255.255.255.255");
  assert.equal(wildcardToMask("255.255.255.255"), "0.0.0.0");
  assert.equal(wildcardToMask("0.0.1.0"), null);
  assert.equal(wildcardToMask("999.0.0.0"), null);
});

test("calculateVLSM: alinea bloque base, sanea hosts y detecta desbordamientos", () => {
  const { calculateVLSM } = loadTsModule("lib/subnet-utils.ts");

  // Alineación de host IP 192.168.1.50/24 -> debe iniciar en 192.168.1.0 sin solapamientos
  const aligned = calculateVLSM("192.168.1.50", 24, [
    { id: "a", name: "LAN_A", hostsNeeded: 60 },
    { id: "b", name: "LAN_B", hostsNeeded: 20 },
    { id: "c", name: "WAN_1", hostsNeeded: 0 }, // saneado a 1 -> /30
    { id: "d", name: "WAN_2", hostsNeeded: Number.NaN }, // saneado a 1 -> /30
  ]);
  assert.equal(aligned.overflow, undefined);
  assert.equal(aligned.allocated.length, 4);
  assert.equal(aligned.allocated[0].network, "192.168.1.0");
  assert.equal(aligned.allocated[0].cidr, 26);
  assert.equal(aligned.allocated[1].network, "192.168.1.64");
  assert.equal(aligned.allocated[1].cidr, 27);
  assert.equal(aligned.allocated[2].network, "192.168.1.96");
  assert.equal(aligned.allocated[2].cidr, 30);
  assert.equal(aligned.allocated[3].network, "192.168.1.100");
  assert.equal(aligned.allocated[3].cidr, 30);

  // Desbordamiento de capacidad dentro de /24
  const overflow = calculateVLSM("192.168.1.0", 24, [
    { id: "a", name: "BIG_1", hostsNeeded: 150 },
    { id: "b", name: "BIG_2", hostsNeeded: 100 },
  ]);
  assert.equal(overflow.overflow, true);
  assert.ok(overflow.error && overflow.error.length > 0);
  assert.ok(overflow.totalUsed > overflow.totalAvailable);
  assert.equal(overflow.allocated.length, 1);

  // Desbordamiento al borde de 255.255.255.255 (no debe envolver a 0.0.0.0)
  const topBoundary = calculateVLSM("255.255.255.0", 24, [
    { id: "a", name: "TOP_1", hostsNeeded: 120 },
    { id: "b", name: "TOP_2", hostsNeeded: 120 },
    { id: "c", name: "TOP_3", hostsNeeded: 10 },
  ]);
  assert.equal(topBoundary.overflow, true);
  assert.equal(topBoundary.allocated.length, 2);

  // Base inválida o CIDR fuera de rango 0..30
  const invalidBase = calculateVLSM("999.1.1.1", 24, [{ id: "1", name: "X", hostsNeeded: 10 }]);
  assert.equal(invalidBase.overflow, true);
  assert.equal(invalidBase.allocated.length, 0);

  const invalidCidr = calculateVLSM("10.0.0.0", 31, [{ id: "1", name: "X", hostsNeeded: 2 }]);
  assert.equal(invalidCidr.overflow, true);
  assert.equal(invalidCidr.allocated.length, 0);
});

test("summarizeRoutes: respeta prefijos /cidr y valida octetos 0..255", () => {
  const { summarizeRoutes } = loadTsModule("lib/subnet-utils.ts");

  const mixedPrefixes = summarizeRoutes(["10.0.0.0/8", "10.0.0.0/24"]);
  assert.equal(mixedPrefixes.summaryRoute, "10.0.0.0/8");
  assert.equal(mixedPrefixes.summaryMask, "255.0.0.0");
  assert.equal(mixedPrefixes.summaryCidr, 8);

  const hostIpsWithPrefix = summarizeRoutes(["192.168.1.55/24", "192.168.2.99/24"]);
  assert.equal(hostIpsWithPrefix.summaryRoute, "192.168.0.0/22");
  assert.equal(hostIpsWithPrefix.summaryMask, "255.255.252.0");

  const invalidOctet = summarizeRoutes(["999.999.999.999", "192.168.1.256/24"]);
  assert.deepEqual(invalidOctet.routesCovered, []);
  assert.ok(invalidOctet.error);
});

test("macToEUI64 y macToEui64: expanden prefijos cortos (/64) a IPv6 RFC 5952 válidos", () => {
  const { macToEUI64, macToEui64, formatIPv6 } = loadTsModule("lib/subnet-utils.ts");

  const linkLocal = macToEUI64("00:1A:2B:3C:4D:5E", "fe80::");
  assert.equal(linkLocal, "fe80::21a:2bff:fe3c:4d5e");
  const parsedLL = formatIPv6(linkLocal);
  assert.equal(parsedLL.isLinkLocal, true);
  assert.equal(parsedLL.expanded.split(":").length, 8);

  const docShort = macToEUI64("00:1A:2B:3C:4D:5E", "2001:db8::");
  assert.equal(docShort, "2001:db8::21a:2bff:fe3c:4d5e");
  const parsedDoc = formatIPv6(docShort);
  assert.equal(parsedDoc.isGlobalUnicast, true);
  assert.equal(parsedDoc.expanded.split(":").length, 8);

  const fullPrefix = macToEui64("00:1A:2B:3C:4D:5E", "2001:db8:acad:1::");
  assert.equal(fullPrefix.interfaceId, "021a:2bff:fe3c:4d5e");
  assert.equal(fullPrefix.fullIpv6, "2001:db8:acad:1:21a:2bff:fe3c:4d5e/64");
  assert.equal(fullPrefix.linkLocal, "fe80::21a:2bff:fe3c:4d5e/64");

  assert.match(macToEUI64("zz:1A:2B:3C:4D:5E", "fe80::"), /MAC inválida/);
  assert.match(macToEUI64("00:1A:2B:3C:4D:5E", "2001::1::2"), /Prefijo IPv6 inválido/);
});

test("generateSubnetQuestion: soporta dificultad/enfoque y produce 4 opciones únicas consistentes", () => {
  const { generateSubnetQuestion, isValidIpv4, isValidSubnetMask } = loadTsModule(
    "lib/subnet-utils.ts"
  );

  for (let i = 0; i < 20; i++) {
    const basic = generateSubnetQuestion({ difficulty: "basic" });
    assert.ok(basic.cidr >= 24 && basic.cidr <= 30);
    assert.equal(basic.options.length, 4);
    assert.equal(new Set(basic.options).size, 4);
    assert.ok(basic.options.includes(basic.correctAnswer));
  }

  for (let i = 0; i < 20; i++) {
    const interMask = generateSubnetQuestion({ difficulty: "intermediate", focus: "mask" });
    assert.ok(interMask.cidr >= 16 && interMask.cidr <= 23);
    assert.equal(interMask.type, "mask");
    assert.equal(interMask.options.length, 4);
    assert.equal(new Set(interMask.options).size, 4);
    assert.ok(interMask.options.includes(interMask.correctAnswer));
    for (const opt of interMask.options) {
      assert.equal(isValidSubnetMask(opt), true);
      // Para /16-/23 las máscaras deben terminar en .0 en el 4to octeto (no distractores /25-/30)
      assert.ok(opt.endsWith(".0"), `Distractor inesperado para /${interMask.cidr}: ${opt}`);
    }
  }

  for (const focus of ["network", "broadcast", "first_host", "last_host"]) {
    const q = generateSubnetQuestion({ difficulty: "all", focus });
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correctAnswer));
    for (const opt of q.options) {
      assert.equal(isValidIpv4(opt), true);
    }
  }

  const hostsQ = generateSubnetQuestion({ focus: "usable_hosts" });
  assert.equal(hostsQ.options.length, 4);
  assert.equal(new Set(hostsQ.options).size, 4);
  for (const opt of hostsQ.options) {
    assert.match(opt, /^\d+$/);
  }
});

test("QuizWidget y SubnettingPractice: contratos de persistencia y accesibilidad", () => {
  const quizWidgetSrc = fs.readFileSync(path.join(ROOT, "components/QuizWidget.tsx"), "utf8");
  assert.match(quizWidgetSrc, /quizTotal:\s*quiz\.length/);
  assert.match(quizWidgetSrc, /if\s*\(!res\.ok\)/);

  const practiceSrc = fs.readFileSync(
    path.join(ROOT, "app/practice/subnetting/page.tsx"),
    "utf8"
  );
  assert.equal(practiceSrc.includes("🔥"), false);
  assert.equal(practiceSrc.includes("if (!quiz) return null"), false);
  assert.match(practiceSrc, /Reiniciar sesión/);
  assert.match(practiceSrc, /Dificultad/);
});

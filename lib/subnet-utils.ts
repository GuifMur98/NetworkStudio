/**
 * Utilidades matemáticas y de cálculo de redes IPv4 e IPv6
 */

export interface SubnetResult {
  ip: string;
  cidr: number;
  mask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  totalHosts: number;
  usableHosts: number;
  ipClass: string;
  ipType: string;
  binaryIp: string;
  binaryMask: string;
  binaryNetwork: string;
  binaryBroadcast: string;
  magicNumber: number;
}

export interface VLSMSubnetReq {
  id: string;
  name: string;
  hostsNeeded: number;
}

export interface VLSMSubnetAllocated {
  name: string;
  hostsNeeded: number;
  allocatedHosts: number;
  cidr: number;
  mask: string;
  network: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
  wildcard: string;
}

export function ipToLong(ip: string): number {
  return ip
    .split(".")
    .reduce((acc, octet) => ((acc << 8) + parseInt(octet, 10)) >>> 0, 0);
}

export function longToIp(long: number): string {
  return [
    (long >>> 24) & 255,
    (long >>> 16) & 255,
    (long >>> 8) & 255,
    long & 255,
  ].join(".");
}

export function cidrToMask(cidr: number): string {
  if (cidr === 0) return "0.0.0.0";
  const mask = ((0xffffffff << (32 - cidr)) >>> 0);
  return longToIp(mask);
}

export function maskToCidr(mask: string): number {
  const long = ipToLong(mask);
  let count = 0;
  for (let i = 31; i >= 0; i--) {
    if ((long & (1 << i)) !== 0) count++;
    else break;
  }
  return count;
}

export function getWildcard(mask: string): string {
  const maskLong = ipToLong(mask);
  const wildcardLong = ~maskLong >>> 0;
  return longToIp(wildcardLong);
}

export function toBinaryString(ip: string): string {
  return ip
    .split(".")
    .map((octet) => parseInt(octet, 10).toString(2).padStart(8, "0"))
    .join(".");
}

export function calculateSubnet(ip: string, cidr: number): SubnetResult {
  const ipLong = ipToLong(ip);
  const maskLong = cidr === 0 ? 0 : ((0xffffffff << (32 - cidr)) >>> 0);
  const networkLong = (ipLong & maskLong) >>> 0;
  const wildcardLong = ~maskLong >>> 0;
  const broadcastLong = (networkLong | wildcardLong) >>> 0;

  const totalHosts = Math.pow(2, 32 - cidr);
  let usableHosts = totalHosts >= 2 ? totalHosts - 2 : totalHosts;
  if (cidr === 31) usableHosts = 2; // RFC 3021
  if (cidr === 32) usableHosts = 1;

  let firstHostLong = networkLong + 1;
  let lastHostLong = broadcastLong - 1;

  if (cidr === 31) {
    firstHostLong = networkLong;
    lastHostLong = broadcastLong;
  } else if (cidr === 32) {
    firstHostLong = networkLong;
    lastHostLong = networkLong;
  }

  // Clase de IP
  const firstOctet = parseInt(ip.split(".")[0], 10);
  let ipClass = "A";
  if (firstOctet >= 128 && firstOctet <= 191) ipClass = "B";
  else if (firstOctet >= 192 && firstOctet <= 223) ipClass = "C";
  else if (firstOctet >= 224 && firstOctet <= 239) ipClass = "D (Multicast)";
  else if (firstOctet >= 240) ipClass = "E (Experimental)";

  // Tipo de IP
  let ipType = "Pública";
  if (firstOctet === 10) ipType = "Privada (RFC 1918 - Clase A)";
  else if (firstOctet === 172 && parseInt(ip.split(".")[1], 10) >= 16 && parseInt(ip.split(".")[1], 10) <= 31) {
    ipType = "Privada (RFC 1918 - Clase B)";
  } else if (firstOctet === 192 && parseInt(ip.split(".")[1], 10) === 168) {
    ipType = "Privada (RFC 1918 - Clase C)";
  } else if (firstOctet === 127) {
    ipType = "Loopback (127.0.0.0/8)";
  } else if (firstOctet === 169 && parseInt(ip.split(".")[1], 10) === 254) {
    ipType = "Link-Local / APIPA (169.254.0.0/16)";
  }

  // Número mágico (tamaño de bloque del octeto de interés)
  const remainderBits = cidr % 8;
  const magicNumber = remainderBits === 0 ? 256 : Math.pow(2, 8 - remainderBits);

  return {
    ip,
    cidr,
    mask: longToIp(maskLong),
    wildcard: longToIp(wildcardLong),
    network: longToIp(networkLong),
    broadcast: longToIp(broadcastLong),
    firstHost: longToIp(firstHostLong),
    lastHost: longToIp(lastHostLong),
    totalHosts,
    usableHosts,
    ipClass,
    ipType,
    binaryIp: toBinaryString(ip),
    binaryMask: toBinaryString(longToIp(maskLong)),
    binaryNetwork: toBinaryString(longToIp(networkLong)),
    binaryBroadcast: toBinaryString(longToIp(broadcastLong)),
    magicNumber,
  };
}

export function calculateVLSM(
  baseNetwork: string,
  baseCidr: number,
  subnetsReq: VLSMSubnetReq[]
): { allocated: VLSMSubnetAllocated[]; totalUsed: number; totalAvailable: number } {
  // Ordenar de mayor a menor cantidad de hosts requeridos
  const sorted = [...subnetsReq].sort((a, b) => b.hostsNeeded - a.hostsNeeded);
  let currentIpLong = ipToLong(baseNetwork);
  const allocated: VLSMSubnetAllocated[] = [];

  for (const sub of sorted) {
    // Determinar bits de host necesarios: 2^h - 2 >= hostsNeeded
    let hostBits = 1;
    while (Math.pow(2, hostBits) - 2 < sub.hostsNeeded) {
      hostBits++;
    }
    if (sub.hostsNeeded === 1) hostBits = 2; // Para enlaces punto a punto o /30 estándar
    if (sub.hostsNeeded === 2) hostBits = 2;

    const cidr = 32 - hostBits;
    const subnetInfo = calculateSubnet(longToIp(currentIpLong), cidr);

    allocated.push({
      name: sub.name,
      hostsNeeded: sub.hostsNeeded,
      allocatedHosts: subnetInfo.usableHosts,
      cidr,
      mask: subnetInfo.mask,
      network: subnetInfo.network,
      firstHost: subnetInfo.firstHost,
      lastHost: subnetInfo.lastHost,
      broadcast: subnetInfo.broadcast,
      wildcard: subnetInfo.wildcard,
    });

    // Avanzar al siguiente bloque
    const blockSize = Math.pow(2, hostBits);
    currentIpLong = (currentIpLong + blockSize) >>> 0;
  }

  const totalAvailable = Math.pow(2, 32 - baseCidr);
  const totalUsed = allocated.reduce((acc, cur) => acc + (cur.allocatedHosts + 2), 0);

  return { allocated, totalUsed, totalAvailable };
}

export function summarizeRoutes(routes: string[]): {
  summaryRoute: string;
  summaryMask: string;
  summaryCidr: number;
  routesCovered: string[];
} {
  if (routes.length === 0) {
    return { summaryRoute: "0.0.0.0", summaryMask: "0.0.0.0", summaryCidr: 0, routesCovered: [] };
  }

  const cleanedRoutes = routes
    .map((r) => r.trim().split("/")[0])
    .filter((r) => /^(\d{1,3}\.){3}\d{1,3}$/.test(r));

  if (cleanedRoutes.length === 0) {
    return { summaryRoute: "0.0.0.0", summaryMask: "0.0.0.0", summaryCidr: 0, routesCovered: [] };
  }

  const binaryList = cleanedRoutes.map((ip) => {
    return ip
      .split(".")
      .map((octet) => parseInt(octet, 10).toString(2).padStart(8, "0"))
      .join("");
  });

  // Encontrar longitud del prefijo común más largo
  let commonBits = 0;
  const first = binaryList[0];
  for (let i = 0; i < 32; i++) {
    const bit = first[i];
    const allMatch = binaryList.every((b) => b[i] === bit);
    if (allMatch) commonBits++;
    else break;
  }

  const summaryMaskLong = commonBits === 0 ? 0 : ((0xffffffff << (32 - commonBits)) >>> 0);
  const firstIpLong = ipToLong(cleanedRoutes[0]);
  const summaryNetLong = (firstIpLong & summaryMaskLong) >>> 0;

  return {
    summaryRoute: `${longToIp(summaryNetLong)}/${commonBits}`,
    summaryMask: longToIp(summaryMaskLong),
    summaryCidr: commonBits,
    routesCovered: cleanedRoutes,
  };
}

export function formatIPv6(ip: string): {
  compressed: string;
  expanded: string;
  type: string;
  isMulticast: boolean;
  isLinkLocal: boolean;
  isGlobalUnicast: boolean;
} {
  const clean = ip.trim().toLowerCase().split("/")[0].split("%")[0];
  let parts: string[] = [];
  let valid = true;

  if (!clean) {
    valid = false;
  } else if (clean.includes("::")) {
    const segments = clean.split("::");
    if (segments.length > 2) {
      valid = false;
    } else {
      const [left, right] = segments;
      const leftParts = left ? left.split(":") : [];
      const rightParts = right ? right.split(":") : [];
      const missing = 8 - (leftParts.length + rightParts.length);
      if (missing < 1) {
        valid = false;
      } else {
        parts = [...leftParts, ...new Array(missing).fill("0000"), ...rightParts];
      }
    }
  } else {
    parts = clean.split(":");
    if (parts.length !== 8) valid = false;
  }

  if (!valid || parts.some((p) => !/^[0-9a-f]{1,4}$/.test(p))) {
    return {
      compressed: "Dirección IPv6 inválida",
      expanded: "Dirección IPv6 inválida",
      type: "Inválida",
      isMulticast: false,
      isLinkLocal: false,
      isGlobalUnicast: false,
    };
  }

  const padded = parts.map((p) => p.padStart(4, "0"));
  const expanded = padded.join(":");

  // Compresión RFC 5952: eliminar ceros a la izquierda y comprimir el bloque más largo de >= 2 "0"
  const shortGroups = padded.map((p) => p.replace(/^0+/, "") || "0");
  let bestStart = -1;
  let bestLen = 0;
  let currStart = -1;
  let currLen = 0;
  for (let i = 0; i < shortGroups.length; i++) {
    if (shortGroups[i] === "0") {
      if (currStart === -1) currStart = i;
      currLen++;
      if (currLen > bestLen) {
        bestStart = currStart;
        bestLen = currLen;
      }
    } else {
      currStart = -1;
      currLen = 0;
    }
  }

  let compressed: string;
  if (bestLen >= 2) {
    const before = shortGroups.slice(0, bestStart).join(":");
    const after = shortGroups.slice(bestStart + bestLen).join(":");
    compressed = `${before}::${after}`;
  } else {
    compressed = shortGroups.join(":");
  }

  const isLinkLocal = expanded.startsWith("fe80");
  const isMulticast = expanded.startsWith("ff");
  const isGlobalUnicast = expanded.startsWith("2001") || expanded.startsWith("2") || expanded.startsWith("3");

  let type = "Desconocida";
  if (isLinkLocal) type = "Link-Local Unicast (FE80::/10)";
  else if (isMulticast) type = "Multicast (FF00::/8)";
  else if (isGlobalUnicast) type = "Global Unicast (2000::/3)";
  else if (expanded === "0000:0000:0000:0000:0000:0000:0000:0001") type = "Loopback (::1)";
  else if (expanded === "0000:0000:0000:0000:0000:0000:0000:0000") type = "Unspecified (::)";
  else if (expanded.startsWith("fc") || expanded.startsWith("fd")) type = "Unique Local (FC00::/7)";

  return {
    compressed,
    expanded,
    type,
    isMulticast,
    isLinkLocal,
    isGlobalUnicast,
  };
}

export function macToEUI64(mac: string, prefix = "fe80::"): string {
  const cleanMac = mac.replace(/[^a-fA-F0-9]/g, "").toLowerCase();
  if (cleanMac.length !== 12) return "MAC inválida (debe tener 12 dígitos hexadecimales)";

  // Dividir en dos mitades de 6 hex e insertar 'fffe' en medio
  const firstHalf = cleanMac.slice(0, 6);
  const secondHalf = cleanMac.slice(6);
  const combined = firstHalf + "fffe" + secondHalf;

  // Invertir el 7mo bit (bit universal/local) del primer octeto
  const firstByte = parseInt(combined.slice(0, 2), 16);
  const modifiedFirstByte = (firstByte ^ 0x02).toString(16).padStart(2, "0");
  const eui64Raw = modifiedFirstByte + combined.slice(2);

  // Formatear en 4 grupos de 4 hex
  const g1 = eui64Raw.slice(0, 4);
  const g2 = eui64Raw.slice(4, 8);
  const g3 = eui64Raw.slice(8, 12);
  const g4 = eui64Raw.slice(12, 16);

  return `${prefix.replace(/\/.*$/, "").replace(/::$/, "")}:${g1}:${g2}:${g3}:${g4}`;
}

export interface SubnetQuestion {
  id: string;
  type: string;
  title: string;
  ip: string;
  cidr: number;
  question: string;
  correctAnswer: string;
  options: string[];
  explanation: string;
}

export function generateSubnetQuestion(): SubnetQuestion {
  const types = ["network", "broadcast", "first_host", "last_host", "mask", "usable_hosts"];
  const type = types[Math.floor(Math.random() * types.length)];

  const firstOctetCandidates = [10, 172, 192];
  const firstOctet = firstOctetCandidates[Math.floor(Math.random() * firstOctetCandidates.length)];
  let secondOctet = Math.floor(Math.random() * 254) + 1;
  let thirdOctet = Math.floor(Math.random() * 254) + 1;
  let fourthOctet = Math.floor(Math.random() * 254) + 1;

  if (firstOctet === 172) secondOctet = Math.floor(Math.random() * 16) + 16;
  if (firstOctet === 192) secondOctet = 168;

  const ip = `${firstOctet}.${secondOctet}.${thirdOctet}.${fourthOctet}`;
  // CIDRs interesantes para CCNA: /24 a /30, y algunos /16 a /23
  const cidrOptions = [24, 25, 26, 27, 28, 29, 30, 20, 22, 23];
  const cidr = cidrOptions[Math.floor(Math.random() * cidrOptions.length)];

  const calc = calculateSubnet(ip, cidr);

  let questionText = "";
  let correctAnswer = "";
  let explanation = "";

  const remainder = cidr % 8;
  const magic = remainder === 0 ? 256 : Math.pow(2, 8 - remainder);

  if (type === "network") {
    questionText = `¿Cuál es la dirección de red para la IP ${ip}/${cidr}?`;
    correctAnswer = calc.network;
    explanation = `Con máscara /${cidr} (${calc.mask}), el número mágico en el octeto afectado es ${magic}. Los múltiplos de ${magic} contienen la red ${calc.network}.`;
  } else if (type === "broadcast") {
    questionText = `¿Cuál es la dirección de broadcast de la subred a la que pertenece ${ip}/${cidr}?`;
    correctAnswer = calc.broadcast;
    explanation = `La red es ${calc.network} con un tamaño de bloque de ${magic}. La siguiente subred comienza en ${magic} unidades más, por lo que el broadcast es ${calc.broadcast}.`;
  } else if (type === "first_host") {
    questionText = `¿Cuál es el primer host utilizable para la subred de ${ip}/${cidr}?`;
    correctAnswer = calc.firstHost;
    explanation = `El primer host utilizable siempre es la dirección de red + 1: ${calc.network} + 1 = ${calc.firstHost}.`;
  } else if (type === "last_host") {
    questionText = `¿Cuál es el último host utilizable para la subred de ${ip}/${cidr}?`;
    correctAnswer = calc.lastHost;
    explanation = `El último host utilizable es la dirección de broadcast - 1: ${calc.broadcast} - 1 = ${calc.lastHost}.`;
  } else if (type === "mask") {
    questionText = `¿Cuál es la máscara de subred en notación decimal con puntos para /${cidr}?`;
    correctAnswer = calc.mask;
    explanation = `Un prefijo /${cidr} significa ${cidr} bits en '1' consecutivos, lo que equivale a ${calc.mask}.`;
  } else {
    questionText = `¿Cuántos hosts válidos (asignables) admite una subred con prefijo /${cidr}?`;
    correctAnswer = calc.usableHosts.toString();
    explanation = `Fórmula 2^(32 - ${cidr}) - 2 = 2^${32 - cidr} - 2 = ${calc.usableHosts} hosts válidos.`;
  }

  // Generar opciones de distracción
  const optionsSet = new Set<string>();
  optionsSet.add(correctAnswer);

  if (type === "usable_hosts") {
    optionsSet.add((calc.usableHosts + 2).toString());
    optionsSet.add((Math.pow(2, 32 - cidr + 1) - 2).toString());
    optionsSet.add(Math.max(2, Math.floor(calc.usableHosts / 2)).toString());
  } else if (type === "mask") {
    const distractors = ["255.255.255.0", "255.255.255.128", "255.255.255.192", "255.255.255.224", "255.255.255.240", "255.255.255.248", "255.255.255.252"];
    for (const d of distractors) {
      if (optionsSet.size < 4 && d !== correctAnswer) optionsSet.add(d);
    }
  } else {
    // Distractores de IP
    const netLong = ipToLong(calc.network);
    optionsSet.add(longToIp((netLong + magic) >>> 0));
    optionsSet.add(longToIp(Math.max(0, netLong - 1)));
    optionsSet.add(longToIp((ipToLong(calc.broadcast) + 1) >>> 0));
  }

  const options = Array.from(optionsSet);
  // Asegurar 4 opciones
  while (options.length < 4) {
    options.push(`${firstOctet}.${secondOctet}.${thirdOctet}.${Math.floor(Math.random() * 254)}`);
  }
  // Barajar opciones
  options.sort(() => Math.random() - 0.5);

  return {
    id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    type,
    title: `Subneteo /${cidr}`,
    ip,
    cidr,
    question: questionText,
    correctAnswer,
    options,
    explanation,
  };
}

export interface SubnetTableRow {
  cidr: number;
  mask: string;
  wildcard: string;
  totalHosts: number;
  usableHosts: number;
  class: string;
}

export const SUBNET_TABLE: SubnetTableRow[] = Array.from({ length: 25 }, (_, i) => {
  const cidr = i + 8;
  const mask = cidrToMask(cidr);
  const wildcard = getWildcard(mask);
  const total = Math.pow(2, 32 - cidr);
  const usable = cidr >= 31 ? (cidr === 31 ? 2 : 1) : total - 2;
  let cls = "Sin Clase";
  if (cidr <= 15) cls = "Clase A";
  else if (cidr <= 23) cls = "Clase B";
  else if (cidr <= 30) cls = "Clase C";
  return {
    cidr,
    mask,
    wildcard,
    totalHosts: total,
    usableHosts: usable,
    class: cls,
  };
});

export function cidrToWildcard(cidr: number): string {
  return getWildcard(cidrToMask(cidr));
}

export function calculateWildcard(mask: string): string {
  return getWildcard(mask);
}

export function macToEui64(
  mac: string,
  prefix = "2001:db8:acad:1::"
): { interfaceId: string; fullIpv6: string; linkLocal: string } {
  const full = macToEUI64(mac, prefix);
  const link = macToEUI64(mac, "fe80::");
  const parts = full.split(":");
  const interfaceId = parts.slice(parts.length - 4).join(":");
  return {
    interfaceId,
    fullIpv6: `${full}/64`,
    linkLocal: `${link}/64`,
  };
}

export type SubnetQuiz = SubnetQuestion;
export const generateSubnetQuiz = generateSubnetQuestion;

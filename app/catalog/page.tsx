import Link from "next/link";
import {
  Layers,
  Compass,
  Shield,
  Server,
  Terminal,
  Award,
  Calculator,
  ArrowRight,
  CheckCircle,
  ExternalLink,
  BookOpen,
  Box,
} from "lucide-react";
import { getAllModules, getAllLabs, getAllManuals, getAllTracks, getCCNAExam, getTrackExams } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo de Rutas y Laboratorios | NetworkStudio",
  description:
    "Catálogo completo de rutas de certificación: Cisco CCNA 200-301, CCNA Security, CCNP ENCOR/SPCOR, Fortinet FortiGate, Linux RHCSA y Kali Linux.",
};

export default function CatalogPage() {
  const modules = getAllModules();
  const labs = getAllLabs(false);
  const manuals = getAllManuals();
  const trackMap = new Map(getAllTracks(false).map((t) => [t.slug, t]));
  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const ccnaQ = Array.isArray(getCCNAExam()?.questions) ? getCCNAExam().questions.length : 0;
  const trackQ = Object.values(getTrackExams() || {}).reduce(
    (acc: number, ex: any) => acc + (Array.isArray(ex?.questions) ? ex.questions.length : 0),
    0
  );
  const totalExamQuestions = ccnaQ + trackQ;

  const countTrack = (slug: string) => {
    const t = trackMap.get(slug);
    const lessons = t ? t.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) : 0;
    const tLabs = t ? t.labs.length : 0;
    return { lessons, labs: tLabs, modules: t ? t.modules.length : 0 };
  };
  const secC = countTrack("ccna-security");
  const ccnpC = countTrack("ccnp");
  const fgtC = countTrack("fortigate");
  const lnxC = countTrack("linux-rhcsa");
  const kaliC = countTrack("kali-linux");

  const tracks = [
    {
      id: "ccna",
      title: "Cisco CCNA 200-301 v1.1",
      badge: `Completo 100% • ${totalLessons} Temas • ${labs.length} Labs`,
      color: "#38f0c8",
      description:
        "Ruta troncal de certificación oficial. Cubre los 6 dominios al 100%: Fundamentos (TCP/UDP, PoE, VLSM), Acceso a la Red (VLANs, RSTP/PortFast, LACP, Wireless WPA3), Conectividad IP (OSPFv2/v3, HSRP, EIGRP, eBGP, Flotantes), Servicios IP (NAT, DHCP, QoS, DNS/TFTP), Seguridad y Automatización (SDN, REST, IA NetOps).",
      labsCount: labs.length,
      studyCount: totalLessons,
      link: "/ccna",
      actionText: "Ver Ruta y Laboratorios",
      features: [
        `Estudio Guiado con ${totalLessons} lecciones con audio y quizzes`,
        `${labs.length} Laboratorios con topologías completas en GNS3`,
        "Examen de simulación con preguntas tipo Cisco",
        `${manuals.length} Manuales de referencia técnica disponibles`,
      ],
    },
    {
      id: "security",
      title: "CCNA Security / Ciberseguridad",
      badge: `${secC.lessons} Lecciones • ${secC.labs} Labs • ${secC.modules} Módulos`,
      color: "#f87171",
      description:
        "Seguridad perimetral y de infraestructura: Endurecimiento de routers (OSPF MD5, SSH, Syslog), AAA con TACACS+ y RADIUS, mitigación de ataques de borde con ACLs, seguridad L2 (Port Security, DAI, DHCP Snooping), Firewalls ZPF, Cisco ASA, FortiGate 7.6 y VPNs IPsec.",
      labsCount: secC.labs,
      studyCount: secC.lessons,
      link: "/tracks/ccna-security",
      actionText: `Abrir ${secC.labs} Labs de Seguridad`,
      features: [
        "Módulo 1: Routers seguros y AAA (TACACS+/RADIUS)",
        "Módulo 2: ACLs extendidas, anti-DoS e IPv6",
        "Módulo 3: Seguridad Capa 2 (STP guard, DAI, DHCP Snooping)",
        "Módulo 4: Firewalls ZPF, Cisco ASA y FortiGate 7.6",
        "Módulo 5: VPNs IPsec sitio a sitio entre routers y ASAv",
        "Módulo 6: Servidores Linux (Permisos, SSH por clave, firewalld)",
        "Módulo 7: Desafío Integrador multi-tecnología",
      ],
    },
    {
      id: "ccnp",
      title: "Cisco CCNP Enterprise & Service Provider",
      badge: `${ccnpC.lessons} Lecciones • ${ccnpC.labs} Labs (ENCOR + SPCOR)`,
      color: "#60a5fa",
      description:
        "Laboratorios de nivel profesional avanzado: eBGP multihoming con dos proveedores, redistribución mutua, OSPF multiárea y NSSA, MST y BPDU Guard, QoS con MQC, VRF-lite y GRE sobre IPsec, NETCONF/RESTCONF con YANG, y núcleo MPLS con L3VPN y Segment Routing.",
      labsCount: ccnpC.labs,
      studyCount: ccnpC.lessons,
      link: "/tracks/ccnp",
      actionText: `Abrir ${ccnpC.labs} Labs CCNP ENCOR/SPCOR`,
      features: [
        "eBGP con dos ISPs: Selección de mejor camino, Route-Maps y atributos",
        "OSPFv2 y OSPFv3: Áreas Stub/NSSA, Virtual-Link y filtros LSA",
        "QoS MQC: Clasificación, marcado DSCP y colas prioritarias",
        "Automatización con modelos YANG, NETCONF y RESTCONF",
        "Núcleo de telecomunicaciones MPLS, VRF, L3VPN y Segment Routing",
      ],
    },
    {
      id: "fortigate",
      title: "Fortinet FortiGate (FortiOS 7.x)",
      badge: `${fgtC.lessons} Lecciones • ${fgtC.labs} Labs + 16 Manuales`,
      color: "#34d399",
      description:
        "Capacitación en el firewall de nueva generación (NGFW) más implementado: Despliegue de FortiOS 7.x en GNS3, políticas de firewall con NAT/VIP, BGP/OSPF, VPN IPsec sitio a sitio, SD-WAN con doble enlace ascendente, Alta Disponibilidad HA y filtrado UTM.",
      labsCount: fgtC.labs,
      studyCount: fgtC.lessons,
      link: "/tracks/fortigate",
      actionText: `Abrir ${fgtC.labs} Labs FortiGate en GNS3`,
      features: [
        "Primeros pasos, GUI y CLI de FortiOS + Diagnóstico debug flow",
        "Políticas de Firewall, NAT estático/VIP y PAT",
        "VPN IPsec sitio a sitio y eBGP con Cisco IOS",
        "SD-WAN con monitoreo de SLA y cluster HA Active-Passive",
        "Autenticación FSSO, Antivirus, SSL Inspection e IPS",
      ],
    },
    {
      id: "linux",
      title: "GNU/Linux & Preparación RHCSA EX200",
      badge: `${lnxC.lessons} Lecciones • ${lnxC.labs} Labs • Rocky Linux 9 & Ubuntu`,
      color: "#fbbf24",
      description:
        "Administración integral de servidores Linux empresariales: Manejo de texto, scripting en Bash, permisos octales y ACLs POSIX, SELinux, usuarios, sudoers, systemd, journald, crontab, redes con nmcli, firewalld, Nginx/DNS/DHCP y contenedores Podman.",
      labsCount: lnxC.labs,
      studyCount: lnxC.lessons,
      link: "/tracks/linux-rhcsa",
      actionText: `Abrir ${lnxC.labs} Labs Linux / RHCSA`,
      features: [
        "Fundamentos en Ubuntu 24.04 (Archivos, permisos, procesos, bash)",
        "Preparación RHCSA en Rocky Linux 9 (systemd, crontab, journald)",
        "Almacenamiento y redes con nmcli, firewalld, Nginx TLS y DNS/DHCP",
        "Contenedores OCI con Podman sin daemon root",
        "Automatización SSH/Python hacia routers Cisco y PowerShell 7",
      ],
    },
    {
      id: "kali",
      title: "Kali Linux: Reconocimiento y Auditoría de Red",
      badge: `${kaliC.lessons} Lecciones • ${kaliC.labs} Labs (10+ Ejercicios)`,
      color: "#c084fc",
      description:
        "Auditoría técnica de seguridad en topología Cisco y FortiGate: Descubrimiento de red con Nmap, traceroute ICMP/UDP, fingerprinting web, Nikto, Gobuster, Wireshark y mitigación Blue Team con ACLs y firewall.",
      labsCount: kaliC.labs,
      studyCount: kaliC.lessons,
      link: "/tracks/kali-linux",
      actionText: "Abrir Auditoría y Blue Team",
      features: [
        "Metodología Pentesting Red Team vs Defensa Blue Team",
        "Descubrimiento de hosts y versiones de servicios con Nmap",
        "Huella web, Nikto y enumeración con Gobuster",
        "Captura de credenciales en claro y defensa activa con ACLs/FortiGate",
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-signal text-xs font-semibold uppercase tracking-wider">
          <Layers className="h-4 w-4" />
          Catálogo General de Aprendizaje
        </div>
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
          Rutas de Especialización y Laboratorios
        </h1>
        <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
          Estructura integral inspirada en el catálogo completo de CertiPlat. Todos los temarios
          y laboratorios son 100% reales, alineados con certificaciones oficiales de Cisco, Fortinet y Red Hat, desbloqueados para tu autoaprendizaje.
        </p>
      </div>

      {/* Grid de rutas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tracks.map((t) => (
          <div
            key={t.id}
            className="flex flex-col justify-between rounded-2xl border border-ink-800 bg-ink-900/70 p-6 shadow-lg backdrop-blur-sm transition hover:border-signal/40 hover:bg-ink-900 hover:shadow-glow space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-mono font-bold"
                  style={{ backgroundColor: `${t.color}20`, color: t.color }}
                >
                  {t.badge}
                </span>
              </div>

              <h3 className="text-xl font-bold text-white">{t.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{t.description}</p>

              {/* Lista de características */}
              <div className="pt-2 border-t border-ink-800/80 space-y-1.5">
                {t.features.map((feat, fIdx) => (
                  <div key={fIdx} className="flex items-start gap-2 text-[11px] text-slate-400">
                    <CheckCircle
                      className="h-3.5 w-3.5 shrink-0 mt-0.5"
                      style={{ color: t.color }}
                    />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href={t.link}
              className="flex items-center justify-center gap-2 rounded-xl border border-ink-700 bg-ink-950 py-2.5 text-xs font-bold text-white transition hover:border-signal hover:text-signal hover:shadow-sm"
            >
              <span>{t.actionText}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>

      {/* Extras Banner */}
      <div className="rounded-2xl border border-ink-800 bg-ink-950 p-6 sm:p-8 space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Box className="h-5 w-5 text-signal" />
          Herramientas y Extras Incluidos en NetworkStudio
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          <Link
            href="/calculators"
            className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 hover:border-signal transition space-y-1"
          >
            <div className="text-signal text-xs font-bold flex items-center gap-1.5">
              <Calculator className="h-4 w-4" />
              8 Calculadoras de Red
            </div>
            <div className="text-xs text-slate-400">
              Subredes, VLSM, CIDR, Wildcard, Sumarización, IPv6, Binario y Tabla maestra.
            </div>
          </Link>

          <Link
            href="/practice/subnetting"
            className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 hover:border-signal transition space-y-1"
          >
            <div className="text-signal text-xs font-bold flex items-center gap-1.5">
              <Terminal className="h-4 w-4" />
              Práctica de Subneteo
            </div>
            <div className="text-xs text-slate-400">
              Ejercicios dinámicos infinitos con contador de racha y solución paso a paso.
            </div>
          </Link>

          <Link
            href="/exam/ccna"
            className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 hover:border-signal transition space-y-1"
          >
            <div className="text-signal text-xs font-bold flex items-center gap-1.5">
              <Award className="h-4 w-4" />
              Simulador CCNA 200-301
            </div>
            <div className="text-xs text-slate-400">
              6 bancos ({totalExamQuestions} preguntas) con temporizador, flashcards, puntaje sobre 1000 y desglose por dominio.
            </div>
          </Link>

          <Link
            href="/sandbox"
            className="rounded-xl border border-ink-800 bg-ink-900/60 p-4 hover:border-signal transition space-y-1"
          >
            <div className="text-signal text-xs font-bold flex items-center gap-1.5">
              <Server className="h-4 w-4" />
              Laboratorio Libre (Sandbox)
            </div>
            <div className="text-xs text-slate-400">
              Crea tus propias topologías personalizadas en el servidor local GNS3.
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

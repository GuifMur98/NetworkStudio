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
import { getAllModules, getAllLabs, getAllManuals } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo de Rutas y Laboratorios | NetworkStudio",
  description:
    "Catálogo completo de rutas de certificación: Cisco CCNA 200-301, CCNA Security, CCNP ENCOR/SPCOR, Fortinet FortiGate, Linux RHCSA y Kali Linux.",
};

export default function CatalogPage() {
  const modules = getAllModules();
  const labs = getAllLabs();
  const manuals = getAllManuals();
  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);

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
      badge: "20 Laboratorios • 7 Módulos",
      color: "#f87171",
      description:
        "Seguridad perimetral y de infraestructura: Endurecimiento de routers (OSPF MD5, SSH, Syslog), AAA con TACACS+ y RADIUS, mitigación de ataques de borde con ACLs, seguridad L2 (Port Security, DAI, DHCP Snooping), Firewalls ZPF, Cisco ASA, FortiGate 7.6 y VPNs IPsec.",
      labsCount: 20,
      studyCount: 7,
      link: "/tracks/ccna-security",
      actionText: "Abrir 20 Labs de Seguridad",
      features: [
        "Módulo 1: Routers seguros y AAA (TACACS+/RADIUS)",
        "Módulo 2: ACLs extendidas, anti-DoS e IPv6",
        "Módulo 3: Seguridad Capa 2 (STP guard, DAI, DHCP Snooping)",
        "Módulo 4: Firewalls ZPF, Cisco ASA y FortiGate 7.6",
        "Módulo 5: VPNs IPsec sitio a sitio entre routers",
        "Módulo 6: Servidores Linux (Permisos, SSH por clave, firewalld)",
        "Módulo 7: Desafío Integrador multi-tecnología",
      ],
    },
    {
      id: "ccnp",
      title: "Cisco CCNP Enterprise & Service Provider",
      badge: "34 Laboratorios (23 ENCOR + 11 SPCOR)",
      color: "#60a5fa",
      description:
        "Laboratorios de nivel profesional avanzado: eBGP multihoming con dos proveedores, OSPF multiárea con filtros de ruta, MST y BPDU Guard, QoS con MQC, VRF-lite y GRE sobre IPsec, NETCONF/RESTCONF con YANG, y núcleo MPLS con L3VPN y Segment Routing.",
      labsCount: 34,
      studyCount: 14,
      link: "/tracks/ccnp",
      actionText: "Abrir 34 Labs CCNP ENCOR/SPCOR",
      features: [
        "eBGP con dos ISPs: Selección de mejor camino y atributos",
        "OSPFv2 y OSPFv3: Áreas, resúmenes LSA y filtros",
        "QoS MQC: Clasificación, marcado DSCP y colas prioritarias",
        "Automatización con modelos YANG, NETCONF y RESTCONF",
        "Núcleo de telecomunicaciones MPLS, VRF y L3VPN",
      ],
    },
    {
      id: "fortigate",
      title: "Fortinet FortiGate (FortiOS 7.x)",
      badge: "8 Laboratorios + 16 Manuales",
      color: "#34d399",
      description:
        "Capacitación en el firewall de nueva generación (NGFW) más implementado: Despliegue de FortiOS 7.x en GNS3, políticas de firewall con NAT, objetos de dirección, VPN IPsec sitio a sitio, SD-WAN con doble enlace ascendente y filtrado web.",
      labsCount: 8,
      studyCount: 16,
      link: "/tracks/fortigate",
      actionText: "Abrir 8 Labs FortiGate en GNS3",
      features: [
        "Primeros pasos, GUI y CLI de FortiOS",
        "Políticas de Firewall, NAT estático y PAT",
        "VPN IPsec sitio a sitio con Cisco IOS",
        "SD-WAN con monitoreo de SLA y balanceo de tráfico",
        "Autenticación FSSO, Antivirus e IPS",
      ],
    },
    {
      id: "linux",
      title: "GNU/Linux & Preparación RHCSA EX200",
      badge: "21 Laboratorios • Rocky Linux 9 & Ubuntu",
      color: "#fbbf24",
      description:
        "Administración integral de servidores Linux empresariales: Manejo de texto, scripting en Bash, permisos octales y ACLs POSIX, usuarios, sudoers, procesos y prioridades, servicios systemd, logs journald/rsyslog, crontab, redes con nmcli, firewalld y contenedores Podman.",
      labsCount: 21,
      studyCount: 10,
      link: "/tracks/linux-rhcsa",
      actionText: "Abrir 21 Labs Linux / RHCSA",
      features: [
        "Fundamentos en Ubuntu 24.04 (Archivos, permisos, procesos, bash)",
        "Preparación RHCSA en Rocky Linux 9 (systemd, crontab, journald)",
        "Almacenamiento y redes con nmcli y firewalld",
        "Contenedores OCI con Podman sin daemon root",
        "Práctica en consola PowerShell 7",
      ],
    },
    {
      id: "kali",
      title: "Kali Linux: Reconocimiento y Auditoría de Red",
      badge: "1 Lab Maestro con 9 Ejercicios",
      color: "#c084fc",
      description:
        "Auditoría técnica de seguridad en topología Cisco: Descubrimiento de red con Nmap, trazado de rutas ICMP/UDP, fingerprinting web con WhatWeb, escaneo con Nikto, enumeración con Gobuster, análisis de paquetes Telnet con Wireshark y mitigación con ACLs en router de borde.",
      labsCount: 1,
      studyCount: 9,
      link: "/tracks/kali-linux",
      actionText: "Abrir Lab Maestro (9 Ejercicios)",
      features: [
        "Ejercicio 1-2: Conoce tu red y descubre hosts con Nmap",
        "Ejercicio 3-4: Traceroute y escaneo de versiones de servicios",
        "Ejercicio 5-7: Huella web, Nikto y fuerza bruta con Gobuster",
        "Ejercicio 8-9: Demostración de Telnet inseguro y defensa con ACLs",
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
              15 preguntas reales con temporizador, puntaje sobre 1000 y desglose por dominio.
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

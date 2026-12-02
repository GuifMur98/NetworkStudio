import Link from "next/link";
import {
  Compass,
  Server,
  Shield,
  Layers,
  Terminal,
  Award,
  Calculator,
  Bot,
  ArrowRight,
  Cpu,
  BookOpen,
  Box,
  FileText,
  Play,
  Activity,
} from "lucide-react";
import { getAllModules, getAllLabs, getAllManuals, getPlatformTotals } from "@/lib/content";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const modules = getAllModules();
  const labs = getAllLabs();
  const manuals = getAllManuals();
  const totals = getPlatformTotals();
  const featuredLabs = [
    labs.find((l) => l.slug === "lab-01-configuracion-basica"),
    labs.find((l) => l.slug === "lab-11-ospf-area-unica"),
    labs.find((l) => l.slug === "lab-27-eigrp-enrutamiento-avanzado"),
    labs.find((l) => l.slug === "lab-28-ebgp-multihoming-isp"),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-10">
      {/* Hero NOC Telemetry Header */}
      <section className="noc-panel animate-reveal relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
              <span className="h-2 w-2 rounded-full bg-signal animate-pulse" />
              CISCO CCNA 200-301 v1.1 · FORTINET · LINUX · CCNP
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.12] tracking-tight text-white">
              Estudio Técnico y Laboratorios en{" "}
              <span className="text-signal">GNS3 Real</span>
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              Plataforma personal auto-hospedada con{" "}
              <strong className="text-white">{totals.totalLessons} lecciones</strong> guiadas,{" "}
              <strong className="text-white">{totals.totalLabs} laboratorios</strong> listos para
              desplegar en tu servidor GNS3,{" "}
              <strong className="text-white">{manuals.length} manuales</strong> técnicos
              completos, 8 calculadoras IP y evaluador CLI automático.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/ccna"
                className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs sm:text-sm font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow"
              >
                <Compass className="h-4 w-4" />
                Explorar Ruta CCNA
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/manuals"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-ink-850 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 transition hover:border-signal/60 hover:text-signal"
              >
                <FileText className="h-4 w-4" />
                Biblioteca de Manuales ({manuals.length})
              </Link>
              <Link
                href="/exam/ccna"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-ink-850 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
              >
                <Award className="h-4 w-4 text-amber-400" />
                Simulador Examen
              </Link>
            </div>
          </div>

          {/* Hardware Telemetry Console Card */}
          <div className="w-full lg:w-[340px] rounded-xl border border-slate-800/90 bg-[#05080f]/90 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/90 pb-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Cpu className="h-4 w-4 text-signal" />
                NODOS & PLANTILLAS GNS3
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LISTO
              </span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Motor Virtualización:</span>
                <span className="text-white font-semibold">GNS3 REST API v2</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Configuración:</span>
                <span className="text-emerald-400 font-semibold">SQLite + /settings</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Imágenes QEMU:</span>
                <span className="text-signal">IOSv-L3/L2 · ASAv · FGT</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Evaluación CLI:</span>
                <span className="text-white">Telnet Automático</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/sandbox"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-signal/35 bg-signal/10 py-2 text-xs font-bold text-signal hover:bg-signal/20 transition"
              >
                <Box className="h-3.5 w-3.5" />
                Sandbox
              </Link>
              <Link
                href="/calculators"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-ink-850 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white transition"
              >
                <Calculator className="h-3.5 w-3.5" />
                Calculadoras
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-reveal" style={{ animationDelay: "60ms" }}>
        <Link href="/ccna#estudio" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>ESTUDIO GUIADO</span>
            <BookOpen className="h-4 w-4 text-signal" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-signal transition">
            {totals.totalLessons} Temas
          </div>
          <div className="mt-1 text-[11px] text-slate-400">CCNA + 5 Tracks · audio + quiz</div>
        </Link>

        <Link href="/catalog" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>LABS PRÁCTICOS</span>
            <Terminal className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-emerald-300 transition">
            {totals.totalLabs} Labs GNS3
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Despliegue 1 clic + evaluación</div>
        </Link>

        <Link href="/manuals" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>BIBLIOTECA TÉCNICA</span>
            <FileText className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-amber-300 transition">
            {manuals.length} Manuales
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Redes IP · 16 FortiGate · Kali</div>
        </Link>

        <Link href="/practice/subnetting" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>HERRAMIENTAS</span>
            <Activity className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-violet-300 transition">
            8 Calculadoras
          </div>
          <div className="mt-1 text-[11px] text-slate-400">VLSM · Wildcard · Práctica infinita</div>
        </Link>
      </section>

      {/* Acceso Directo a Laboratorios Clave */}
      <section className="space-y-4 animate-reveal" style={{ animationDelay: "120ms" }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Play className="h-4.5 w-4.5 text-signal fill-current" />
              Inicio Rápido de Laboratorios en GNS3
            </h2>
            <p className="text-xs text-slate-400">
              Inicia cualquiera de los laboratorios principales directamente sobre tu servidor local.
            </p>
          </div>
          <Link
            href="/ccna#labs"
            className="text-xs font-semibold text-signal hover:underline flex items-center gap-1"
          >
            Ver los {labs.length} labs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredLabs.map((lab) => (
            <Link
              key={lab!.slug}
              href={`/ccna/labs/${lab!.slug}`}
              className="noc-panel group rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-signal/50 transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="rounded bg-signal/15 px-2 py-0.5 font-bold text-signal">
                    LAB {lab!.order}
                  </span>
                  <span className="text-slate-400">{lab!.duration} min</span>
                </div>
                <h3 className="font-display text-sm font-bold text-white group-hover:text-signal transition line-clamp-2">
                  {lab!.title}
                </h3>
                <p className="text-[11px] text-slate-400 line-clamp-2">{lab!.summary}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 text-[11px] font-mono text-signal">
                <span>{lab!.devices.length} nodos</span>
                <span className="flex items-center gap-1 group-hover:translate-x-0.5 transition">
                  Iniciar <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6 Modules of CCNA */}
      <section className="space-y-4 animate-reveal" style={{ animationDelay: "160ms" }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-signal" />
              Estudio Guiado CCNA 200-301
            </h2>
            <p className="text-xs text-slate-400">
              Los 6 módulos oficiales del examen incluyendo OSPFv2/v3, HSRP, EIGRP y eBGP.
            </p>
          </div>
          <Link
            href="/ccna"
            className="text-xs font-semibold text-signal hover:underline flex items-center gap-1"
          >
            Ver temario completo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((m) => (
            <Link
              key={m.slug}
              href={`/ccna#${m.slug}`}
              className="noc-panel group rounded-xl p-5 transition hover:border-signal/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span
                  className="rounded px-2 py-0.5 text-[10px] font-mono font-bold"
                  style={{ backgroundColor: `${m.accent}20`, color: m.accent }}
                >
                  Módulo {m.order} • {m.weight}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {m.lessons.length} temas
                </span>
              </div>

              <h3 className="font-display font-bold text-white text-base group-hover:text-signal transition">
                {m.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {m.description}
              </p>

              <div className="pt-2 flex items-center justify-between text-xs font-semibold text-slate-300 border-t border-slate-800/80">
                <span className="font-mono text-[11px] text-slate-500">{m.domain}</span>
                <span className="text-signal flex items-center gap-1 group-hover:translate-x-1 transition">
                  Estudiar <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Catalog Tracks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-signal" />
              Rutas y Especializaciones
            </h2>
            <p className="text-xs text-slate-400">
              Acceso directo a manuales y laboratorios por tecnología.
            </p>
          </div>
          <Link
            href="/catalog"
            className="text-xs font-semibold text-signal hover:underline flex items-center gap-1"
          >
            Catálogo completo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/manuals/ccna-security-hardening-asa-zpf"
            className="noc-panel rounded-xl p-4 space-y-2 hover:border-rose-400/50 transition"
          >
            <div className="flex items-center gap-2 text-rose-400 text-xs font-bold">
              <Shield className="h-4 w-4" />
              CCNA Security / Kali
            </div>
            <div className="font-display text-lg font-bold text-white">ZPF · ASA · Kali Linux</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Firewalls ZPF, Cisco ASA con DMZ, auditoría con Nmap/Nikto/Wireshark y hardening.
            </p>
          </Link>

          <Link
            href="/manuals/diseno-redes-proveedor"
            className="noc-panel rounded-xl p-4 space-y-2 hover:border-blue-400/50 transition"
          >
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold">
              <Server className="h-4 w-4" />
              CCNP ENCOR & SPCOR
            </div>
            <div className="font-display text-lg font-bold text-white">eBGP · MPLS · VRF</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Diseño Carrier, eBGP multihoming, VRF-lite, MPLS L3VPN y Segment Routing.
            </p>
          </Link>

          <Link
            href="/manuals"
            className="noc-panel rounded-xl p-4 space-y-2 hover:border-emerald-400/50 transition"
          >
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
              <Shield className="h-4 w-4" />
              Fortinet FortiGate
            </div>
            <div className="font-display text-lg font-bold text-white">16 Manuales FortiOS</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Desde primeros pasos, NAT/VIP, FSSO e IPS hasta IPsec, SD-WAN, HA y FortiSASE.
            </p>
          </Link>

          <Link
            href="/manuals/comandos-esenciales-linux"
            className="noc-panel rounded-xl p-4 space-y-2 hover:border-amber-400/50 transition"
          >
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
              <Terminal className="h-4 w-4" />
              Linux / RHCSA EX200
            </div>
            <div className="font-display text-lg font-bold text-white">GNU/Linux Esencial</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Permisos POSIX, systemd, journald, nmcli, firewalld, SSH y administración de red.
            </p>
          </Link>
        </div>
      </section>

      {/* AI Tutor Banner */}
      <section className="noc-panel rounded-2xl border-signal/25 p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h3 className="font-display text-lg sm:text-xl font-bold text-white">
            ¿Atascado en un laboratorio o comando Cisco/FortiGate?
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            Consulta al <strong>Tutor Técnico IA</strong> para diagnóstico guiado de OSPF, EIGRP, BGP,
            ACLs, NAT y cálculo de subredes paso a paso.
          </p>
        </div>
        <Link
          href="/assistant"
          className="flex items-center gap-2 rounded-xl bg-signal px-6 py-3 text-xs sm:text-sm font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow shrink-0"
        >
          <Bot className="h-4 w-4" />
          Abrir Tutor IA
        </Link>
      </section>
    </div>
  );
}

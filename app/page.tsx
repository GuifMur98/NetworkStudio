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
import {
  getAllModules,
  getAllLabs,
  getAllManuals,
  getAllTracks,
  getCCNAExam,
  getPlatformTotals,
  getTrackExams,
} from "@/lib/content";
import { getDb } from "@/lib/db";
import { Badge, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const modules = getAllModules();
  const labs = getAllLabs(false);
  const manuals = getAllManuals();
  const tracks = getAllTracks(false);
  const totals = getPlatformTotals();
  const ccnaQ = Array.isArray(getCCNAExam()?.questions) ? getCCNAExam().questions.length : 0;
  const trackQ = Object.values(getTrackExams() || {}).reduce(
    (acc: number, ex: any) => acc + (Array.isArray(ex?.questions) ? ex.questions.length : 0),
    0
  );
  const totalExamQuestions = ccnaQ + trackQ;

  let completedLessonsCount = 0;
  let completedLabsCount = 0;
  let lastExamScore: { examId: string; score: number; passed: boolean } | null = null;
  const completedLabSet = new Set<string>();
  const completedLessonSet = new Set<string>();

  try {
    const db = getDb();
    const lRows = db.prepare("SELECT module_slug, lesson_slug FROM lesson_progress WHERE completed = 1").all() as {
      module_slug: string;
      lesson_slug: string;
    }[];
    completedLessonsCount = lRows.length;
    lRows.forEach((r) => completedLessonSet.add(`${r.module_slug}:${r.lesson_slug}`));

    const bRows = db.prepare("SELECT lab_slug FROM lab_progress WHERE completed = 1 OR status = 'completed'").all() as {
      lab_slug: string;
    }[];
    completedLabsCount = bRows.length;
    bRows.forEach((r) => completedLabSet.add(r.lab_slug));

    const lastExam = db
      .prepare("SELECT exam_id, score, passed FROM exam_attempts ORDER BY created_at DESC LIMIT 1")
      .get() as { exam_id: string; score: number; passed: number } | undefined;
    if (lastExam) {
      lastExamScore = { examId: lastExam.exam_id, score: lastExam.score, passed: lastExam.passed === 1 };
    }
  } catch {}

  const globalPct =
    totals.totalLessons + totals.totalLabs > 0
      ? Math.min(100, Math.round(((completedLessonsCount + completedLabsCount) / (totals.totalLessons + totals.totalLabs)) * 100))
      : 0;

  const trackBySlug = new Map(tracks.map((t) => [t.slug, t]));

  const featuredLabs = [
    labs.find((l) => l.slug === "lab-01-configuracion-basica"),
    labs.find((l) => l.slug === "lab-11-ospf-area-unica"),
    labs.find((l) => l.slug === "lab-45-wlc-wlan-basico"),
    labs.find((l) => l.slug === "lab-46-ipv6-first-hop-security"),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-10">
      {/* Hero NOC Telemetry Header */}
      <section className="noc-surface-hero animate-reveal relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-signal/12 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/35 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
              <span className="h-2 w-2 rounded-full bg-signal animate-pulse" />
              CCNA · CCNP · FORTINET · SECURITY · LINUX · KALI
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.1] tracking-tight text-white">
              Estudio Técnico y Laboratorios en{" "}
              <span className="text-signal">GNS3 Real</span>
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              Plataforma personal auto-hospedada con{" "}
              <strong className="text-white tabular-nums">{totals.totalLessons} lecciones</strong> guiadas,{" "}
              <strong className="text-white tabular-nums">{totals.totalLabs} laboratorios</strong> listos para
              desplegar en tu servidor GNS3,{" "}
              <strong className="text-white tabular-nums">{manuals.length} manuales</strong> técnicos,
              6 bancos de examen (<strong className="text-white tabular-nums">{totalExamQuestions}P</strong>) y 8 calculadoras IP.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/ccna"
                className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs sm:text-sm font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow sm:whitespace-nowrap"
              >
                <Compass className="h-4 w-4" />
                Explorar Ruta CCNA
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/sandbox"
                className="inline-flex items-center gap-2 rounded-xl border border-signal/35 bg-signal/10 px-4 py-2.5 text-xs sm:text-sm font-bold text-signal transition hover:bg-signal/20 sm:whitespace-nowrap"
              >
                <Box className="h-4 w-4" />
                Abrir GNS3 Studio
              </Link>
              <Link
                href="/exam"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-ink-850 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white sm:whitespace-nowrap"
              >
                <Award className="h-4 w-4 text-amber-400" />
                Simulador ({totalExamQuestions}P)
              </Link>
            </div>
          </div>

          {/* Live SQLite Telemetry Console Card */}
          <Panel variant="well" className="w-full lg:w-[360px] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/90 pb-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Cpu className="h-4 w-4 text-signal" />
                TELEMETRÍA DE ESTUDIO
              </div>
              <Badge tone="signal" className="rounded-full px-2.5 tabular-nums">
                {globalPct}% GLOBAL
              </Badge>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Lecciones dominadas:</span>
                <span className="text-white font-bold tabular-nums">
                  {completedLessonsCount} / {totals.totalLessons}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Labs GNS3 aprobados:</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {completedLabsCount} / {totals.totalLabs}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Último simulacro:</span>
                {lastExamScore ? (
                  <span className={lastExamScore.passed ? "text-emerald-400 font-bold tabular-nums" : "text-amber-300 font-bold tabular-nums"}>
                    {lastExamScore.score}/1000 ({lastExamScore.examId})
                  </span>
                ) : (
                  <span className="text-slate-400">Sin intentos aún</span>
                )}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90 mt-1">
                <div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-signal-dim via-signal to-emerald-400 transition-transform duration-300 ease-[var(--ease-out)]"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, globalPct / 100))})` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/progress"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-signal/35 bg-signal/10 py-2 text-xs font-bold text-signal hover:bg-signal/20 transition"
              >
                <Activity className="h-3.5 w-3.5" />
                Analíticas
              </Link>
              <Link
                href="/calculators"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-ink-850 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white transition"
              >
                <Calculator className="h-3.5 w-3.5" />
                Calculadoras
              </Link>
            </div>
          </Panel>
        </div>
      </section>

      {/* KPI Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-reveal" style={{ animationDelay: "60ms" }}>
        <Link href="/ccna#estudio" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>ESTUDIO GUIADO</span>
            <BookOpen className="h-4 w-4 text-signal" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-signal transition tabular-nums">
            {totals.totalLessons} Temas
          </div>
          <div className="mt-1 text-[11px] text-slate-400">CCNA + 5 Tracks · audio + quiz</div>
        </Link>

        <Link href="/catalog" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>LABS PRÁCTICOS</span>
            <Terminal className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-emerald-300 transition tabular-nums">
            {totals.totalLabs} Labs GNS3
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Despliegue 1 clic + evaluación</div>
        </Link>

        <Link href="/manuals" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>BIBLIOTECA TÉCNICA</span>
            <FileText className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-amber-300 transition tabular-nums">
            {manuals.length} Manuales
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Redes IP · 16 FortiGate · Kali</div>
        </Link>

        <Link href="/practice/subnetting" className="noc-panel rounded-xl p-4 hover:border-signal/50 transition group">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>HERRAMIENTAS</span>
            <Activity className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-white group-hover:text-violet-300 transition tabular-nums">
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
                <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                  <Badge tone="signal">LAB {lab!.order}</Badge>
                  <span className="text-slate-400">{lab!.duration} min</span>
                </div>
                <h3 className="font-display text-sm font-bold text-white group-hover:text-signal transition line-clamp-2">
                  {lab!.title}
                </h3>
                <p className="text-[11px] text-slate-400 line-clamp-2">{lab!.summary}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 text-[11px] font-mono text-signal tabular-nums">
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
                <span className="text-xs font-mono text-slate-400 tabular-nums">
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
                <span className="font-mono text-[11px] text-slate-400">{m.domain}</span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              slug: "ccna-security",
              href: "/tracks/ccna-security",
              label: "CCNA Security",
              title: "FTD/FMC · AAA · PKI · pfSense",
              desc: "Firewalls NGFW, Cisco ASA/FTD, FreeRADIUS/TACACS+, 802.1X/MAB, OpenSSL PKI IKEv2 y forense PCAP.",
              border: "hover:border-rose-400/50",
              accent: "text-rose-400",
              bar: "bg-rose-400",
            },
            {
              slug: "ccnp",
              href: "/tracks/ccnp",
              label: "CCNP ENCOR & SPCOR",
              title: "Multicast · DMVPN · EVPN · MPLS",
              desc: "eBGP multihoming, VXLAN BGP EVPN, SD-WAN Viptela, MPLS TE/6VPE, RESTCONF/YANG y FlexVPN.",
              border: "hover:border-sky-400/50",
              accent: "text-sky-400",
              bar: "bg-sky-400",
            },
            {
              slug: "fortigate",
              href: "/tracks/fortigate",
              label: "Fortinet FortiGate",
              title: "FMG · FAZ · ADVPN · SD-WAN",
              desc: "FortiManager, FortiAnalyzer SIEM, SSL-VPN Split-Tunnel, FSSO/LDAP, ADVPN BGP, Explicit Proxy y HA.",
              border: "hover:border-emerald-400/50",
              accent: "text-emerald-400",
              bar: "bg-emerald-400",
            },
            {
              slug: "linux-rhcsa",
              href: "/tracks/linux-rhcsa",
              label: "GNU/Linux & RHCSA EX200",
              title: "LVM · SELinux · Podman · GRUB2",
              desc: "Particionado GPT/LVM, SELinux fcontext/port, rd.break recovery, AutoFS/Samba, Podman rootless y EX200.",
              border: "hover:border-amber-400/50",
              accent: "text-amber-400",
              bar: "bg-amber-400",
            },
            {
              slug: "kali-linux",
              href: "/tracks/kali-linux",
              label: "Kali Linux Auditoría Ética",
              title: "Nmap NSE · DAI · Pivoting · Suricata",
              desc: "Enumeración SNMP/DNS, ARP Spoofing vs DAI, Gobuster/Nikto, Hydra vs Fail2ban, SOCKS5/Socat y Suricata IDS.",
              border: "hover:border-purple-400/50",
              accent: "text-purple-400",
              bar: "bg-purple-400",
            },
            {
              slug: "__manuals__",
              href: "/manuals",
              label: "Biblioteca Técnica",
              title: `${manuals.length} Manuales de Referencia`,
              desc: "Guías de bolsillo IOS, IPv4/VLSM, IPv6, 16 módulos FortiOS, ASA/ZPF, Linux, Service Provider y Netmiko.",
              border: "hover:border-signal/50",
              accent: "text-signal",
              bar: "bg-signal",
            },
          ].map((card) => {
            const tr = trackBySlug.get(card.slug);
            const tLessons = tr ? tr.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) : 0;
            const tLabs = tr ? tr.labs.length : 0;
            const tDone =
              (tr ? tr.modules.reduce((acc, m) => acc + (m.lessons || []).filter((l) => completedLessonSet.has(`${m.slug}:${l.slug}`)).length, 0) : 0) +
              (tr ? tr.labs.filter((l) => completedLabSet.has(l.slug)).length : 0);
            const tTotal = tLessons + tLabs;
            const tPct = tTotal > 0 ? Math.round((tDone / tTotal) * 100) : 0;

            return (
              <Link
                key={card.href}
                href={card.href}
                className={`noc-panel rounded-xl p-4 space-y-2.5 transition flex flex-col justify-between ${card.border}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-1.5 text-xs font-bold ${card.accent}`}>
                      <Shield className="h-3.5 w-3.5" />
                      {card.label}
                    </span>
                    {tTotal > 0 && (
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {tLessons}L · {tLabs} Labs
                      </span>
                    )}
                  </div>
                  <div className="font-display text-base font-bold text-white">{card.title}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                </div>
                {tTotal > 0 && (
                  <div className="pt-2 space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                      <span>Progreso</span>
                      <span>
                        {tDone}/{tTotal} ({tPct}%)
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-[var(--ease-out)] ${card.bar}`}
                        style={{ transform: `scaleX(${Math.max(0, Math.min(1, tPct / 100))})` }}
                      />
                    </div>
                  </div>
                )}
              </Link>
            );
          })}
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
          className="flex items-center gap-2 rounded-xl bg-signal px-6 py-3 text-xs sm:text-sm font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow shrink-0 sm:whitespace-nowrap"
        >
          <Bot className="h-4 w-4" />
          Abrir Tutor IA
        </Link>
      </section>
    </div>
  );
}

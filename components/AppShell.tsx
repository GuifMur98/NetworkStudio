"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Award,
  Bot,
  Box,
  Calculator,
  ChevronRight,
  Compass,
  Crosshair,
  ExternalLink,
  FileText,
  Flame,
  Layers,
  LayoutDashboard,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Server,
  Shield,
  Terminal,
  X,
  Settings,
  ArrowUpCircle,
  Rocket,
  Search,
} from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { ToastContainer } from "@/components/ToastContainer";

interface AppShellProps {
  children: React.ReactNode;
  appVersion?: string;
  totalLessons: number;
  totalLabs: number;
  totalManuals: number;
  totalExamQuestions?: number;
  ccnaLessons?: number;
  ccnaLabs?: number;
  trackCounts?: Record<string, { lessons: number; labs: number }>;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  accent?: string;
}

export function AppShell({
  children,
  appVersion = "1.2.0",
  totalLessons,
  totalLabs,
  totalManuals,
  totalExamQuestions,
  ccnaLessons,
  ccnaLabs,
  trackCounts,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [gns3Status, setGns3Status] = useState<{
    online: boolean;
    version?: string;
    host?: string;
    loading: boolean;
  }>({ online: false, loading: true });

  const [stats, setStats] = useState<{ completed: number; total: number }>({
    completed: 0,
    total: totalLessons + totalLabs,
  });

  const [needsSetup, setNeedsSetup] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<{
    currentVersion: string;
    latestVersion: string;
    updateAvailable: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ns_sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("ns_sidebar_collapsed", next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const checkGns3 = async () => {
    try {
      setGns3Status((prev) => ({ ...prev, loading: true }));
      const res = await fetch("/api/gns3/status");
      const data = await res.json();
      setGns3Status({
        online: !!data.online,
        version: data.version,
        host: data.host,
        loading: false,
      });
    } catch {
      setGns3Status({ online: false, loading: false });
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/progress");
      const data = await res.json();
      if (data.overall) {
        setStats({
          completed: data.overall.completedItems,
          total: data.overall.totalItems || totalLessons + totalLabs,
        });
      }
    } catch {}
  };

  const refreshSettingsState = async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      setNeedsSetup(!!d.needsSetup);
    } catch {}
  };

  useEffect(() => {
    checkGns3();
    fetchStats();
    refreshSettingsState();
    fetch("/api/updates")
      .then((r) => r.json())
      .then((u) => {
        if (u.currentVersion) setUpdateInfo(u);
      })
      .catch(() => {});
    const onProgressUpdated = () => {
      fetchStats();
    };
    const onSettingsUpdated = () => {
      refreshSettingsState();
      checkGns3();
    };
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("ns:progress-updated", onProgressUpdated);
    window.addEventListener("ns:settings-updated", onSettingsUpdated);
    window.addEventListener("keydown", onGlobalKey);
    const interval = setInterval(checkGns3, 30000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("ns:progress-updated", onProgressUpdated);
      window.removeEventListener("ns:settings-updated", onSettingsUpdated);
      window.removeEventListener("keydown", onGlobalKey);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    refreshSettingsState();
  }, [pathname]);

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: "Plataforma",
      items: [
        { href: "/", label: "Panel Principal", icon: LayoutDashboard },
        { href: "/progress", label: "Analíticas y Progreso", icon: Activity },
        { href: "/catalog", label: "Catálogo Completo", icon: Layers },
      ],
    },
    {
      title: "Rutas y Currículo",
      items: [
        {
          href: "/ccna",
          label: "CCNA 200-301",
          icon: Compass,
          accent: "text-signal",
          badge: `${ccnaLessons ?? totalLessons}·${ccnaLabs ?? totalLabs}`,
        },
        {
          href: "/tracks/ccna-security",
          label: "CCNA Security",
          icon: Shield,
          accent: "text-rose-400",
          badge: trackCounts?.["ccna-security"]
            ? `${trackCounts["ccna-security"].lessons}·${trackCounts["ccna-security"].labs}`
            : undefined,
        },
        {
          href: "/tracks/fortigate",
          label: "Fortinet FortiGate",
          icon: Flame,
          accent: "text-emerald-400",
          badge: trackCounts?.["fortigate"]
            ? `${trackCounts["fortigate"].lessons}·${trackCounts["fortigate"].labs}`
            : undefined,
        },
        {
          href: "/tracks/linux-rhcsa",
          label: "Linux / RHCSA",
          icon: Terminal,
          accent: "text-amber-400",
          badge: trackCounts?.["linux-rhcsa"]
            ? `${trackCounts["linux-rhcsa"].lessons}·${trackCounts["linux-rhcsa"].labs}`
            : undefined,
        },
        {
          href: "/tracks/ccnp",
          label: "CCNP ENCOR/SP",
          icon: Network,
          accent: "text-sky-400",
          badge: trackCounts?.["ccnp"]
            ? `${trackCounts["ccnp"].lessons}·${trackCounts["ccnp"].labs}`
            : undefined,
        },
        {
          href: "/tracks/kali-linux",
          label: "Kali Linux",
          icon: Crosshair,
          accent: "text-purple-400",
          badge: trackCounts?.["kali-linux"]
            ? `${trackCounts["kali-linux"].lessons}·${trackCounts["kali-linux"].labs}`
            : undefined,
        },
        {
          href: "/manuals",
          label: "Manuales Técnicos",
          icon: FileText,
          badge: `${totalManuals}`,
        },
      ],
    },
    {
      title: "Laboratorio & Práctica",
      items: [
        { href: "/sandbox", label: "Sandbox GNS3", icon: Box },
        { href: "/calculators", label: "8 Calculadoras IP", icon: Calculator },
        { href: "/practice/subnetting", label: "Práctica Subneteo", icon: Terminal },
        { href: "/exam", label: "Simulador Examen", icon: Award },
      ],
    },
    {
      title: "Sistema & Asistencia",
      items: [
        { href: "/assistant", label: "Tutor Técnico IA", icon: Bot },
        {
          href: "/settings",
          label: "Configuración & Updates",
          icon: Settings,
          badge: updateInfo?.updateAvailable ? "NEW" : undefined,
        },
      ],
    },
  ];

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const getCurrentLabel = () => {
    if (pathname === "/") return "Panel de Control NOC";
    if (pathname.startsWith("/ccna/labs/")) return "Estudio de Laboratorio CCNA · GNS3";
    if (pathname.startsWith("/ccna/study/")) return "Lector de Estudio CCNA";
    if (pathname.startsWith("/ccna")) return "Ruta Cisco CCNA 200-301";
    if (pathname.startsWith("/tracks/")) {
      const segs = pathname.split("/").filter(Boolean);
      const trackNames: Record<string, string> = {
        ccnp: "Cisco CCNP ENCOR / SPCOR",
        fortigate: "Fortinet FortiGate (FortiOS 7.x)",
        "ccna-security": "CCNA Security / Ciberseguridad",
        "linux-rhcsa": "GNU/Linux & RHCSA EX200",
        "kali-linux": "Kali Linux Auditoría Ética",
      };
      const base = trackNames[segs[1] || ""] || "Track Especializado";
      if (pathname.includes("/labs/")) return `${base} · Laboratorio GNS3`;
      if (pathname.includes("/study/")) return `${base} · Estudio`;
      return base;
    }
    if (pathname.startsWith("/manuals")) return "Biblioteca de Manuales Técnicos";
    if (pathname.startsWith("/catalog")) return "Catálogo de Certificaciones";
    if (pathname.startsWith("/calculators")) return "Suite de 8 Calculadoras IP";
    if (pathname.startsWith("/practice/subnetting")) return "Entrenador de Subneteo IPv4";
    if (pathname.startsWith("/exam"))
      return totalExamQuestions
        ? `Simulador Multi-Certificación (${totalExamQuestions}P)`
        : "Simulador Multi-Certificación";
    if (pathname.startsWith("/assistant")) return "Asistente Técnico IA";
    if (pathname.startsWith("/sandbox")) return "GNS3 Studio · Sandbox Libre";
    if (pathname.startsWith("/progress")) return "Analíticas y Progreso";
    if (pathname.startsWith("/settings")) return "Configuración y Actualizaciones";
    if (pathname.startsWith("/setup")) return "Asistente de Instalación";
    return "NetworkStudio";
  };

  const pct =
    stats.total > 0 ? Math.min(100, Math.round((stats.completed / stats.total) * 100)) : 0;

  const cleanHost = gns3Status.host
    ? gns3Status.host.replace(/^https?:\/\//, "").replace(/\/+$/, "")
    : "Sin configurar";

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full w-full flex-col bg-[#070b14] text-slate-200 select-none overflow-hidden">
        {/* Top Brand Header (shrink-0) */}
        <div className="shrink-0 flex h-14 items-center justify-between border-b border-slate-800/80 px-3.5">
          <Link
            href="/"
            className={`group flex items-center overflow-hidden min-w-0 ${
              isCompact ? "justify-center w-full" : "gap-2.5"
            }`}
            title="NetworkStudio"
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-signal/35 bg-[#0d1524] shadow-glow transition-colors duration-200 group-hover:border-signal">
              <img
                src="/brand/networkstudio-icon.svg"
                alt="NetworkStudio"
                className="h-7 w-7 rounded-lg"
              />
              <span
                className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#070b14] ${
                  gns3Status.online ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                }`}
              />
            </div>
            <div
              className={`overflow-hidden whitespace-nowrap transition-[opacity,transform] duration-200 ease-[var(--ease-out)] ${
                isCompact
                  ? "w-0 opacity-0 -translate-x-2 pointer-events-none"
                  : "opacity-100 translate-x-0"
              }`}
            >
              <div className="font-display text-sm font-extrabold tracking-tight text-white">
                Network<span className="text-signal">Studio</span>
              </div>
              <div className="font-mono text-[10px] tracking-wider text-slate-400">
                v{appVersion} · NOC STUDIO
              </div>
            </div>
          </Link>

          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/70 hover:text-white transition"
              aria-label="Cerrar menú"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups (flex-1 min-h-0 fills remaining space dynamically; scrollbar hidden cleanly) */}
        <nav
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isCompact ? "px-2 py-2 space-y-1.5" : "px-2.5 py-2.5 space-y-2.5"
          }`}
        >
          {navGroups.map((group, groupIdx) => (
            <div key={group.title} className="space-y-0.5">
              {isCompact ? (
                groupIdx > 0 && <div className="mx-3 my-1 border-t border-slate-800/70" />
              ) : (
                <div className="px-2.5 mb-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-400 whitespace-nowrap">
                  {group.title}
                </div>
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    title={isCompact ? item.label : undefined}
                    className={`group relative flex h-8 items-center rounded-xl text-[12.5px] font-medium transition-colors duration-200 ${
                      isCompact ? "justify-center px-0" : "px-2.5"
                    } ${
                      active
                        ? "bg-[#101c2e] text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] border border-signal/35"
                        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent"
                    }`}
                  >
                    {active && !isCompact && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-signal shadow-[0_0_10px_#38f0c8]" />
                    )}

                    <div
                      className={`flex items-center min-w-0 ${
                        isCompact ? "justify-center" : "flex-1"
                      }`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                        <Icon
                          className={`h-4 w-4 transition-colors duration-200 ${
                            active
                              ? item.accent || "text-signal"
                              : item.accent
                                ? `${item.accent} opacity-75 group-hover:opacity-100`
                                : "text-slate-400 group-hover:text-slate-200"
                          }`}
                        />
                      </span>
                      {!isCompact && (
                        <span className="ml-2 truncate whitespace-nowrap">
                          {item.label}
                        </span>
                      )}
                      {isCompact && (
                        <span className="pointer-events-none absolute left-[62px] z-50 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0b1220] px-2.5 py-1 font-mono text-[11px] font-semibold text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
                          {item.label}
                        </span>
                      )}
                    </div>

                    {!isCompact && item.badge && (
                      <span
                        className={`ml-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          active
                            ? "bg-signal/15 text-signal"
                            : "bg-slate-800/80 text-slate-400"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Telemetry Rack (shrink-0, compact & proportioned when collapsed) */}
        <div
          className={`shrink-0 border-t border-slate-800/80 bg-[#060911] ${
            isCompact ? "p-2 space-y-1.5 flex flex-col items-center" : "p-3 space-y-2.5"
          }`}
        >
          {!isCompact ? (
            <>
              {/* Global Mastery Meter */}
              <Link
                href="/progress"
                className="block rounded-xl border border-slate-800/90 bg-[#0b1220] p-3 hover:border-signal/40 transition"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-slate-300">
                    <Activity className="h-3.5 w-3.5 text-signal" />
                    Progreso Global
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {stats.completed}/{stats.total} <span className="text-signal">({pct}%)</span>
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-signal-dim to-signal transition-transform duration-300 ease-[var(--ease-out)]"
                    style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }}
                  />
                </div>
              </Link>

              {/* GNS3 Telemetry Status */}
              <div
                className={`rounded-xl border p-2.5 text-[11px] font-mono ${
                  gns3Status.online
                    ? "border-emerald-500/30 bg-emerald-950/20"
                    : "border-rose-500/30 bg-rose-950/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        gns3Status.online
                          ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                          : "bg-rose-400"
                      }`}
                    />
                    <span
                      className={
                        gns3Status.online ? "font-bold text-emerald-300" : "font-bold text-rose-300"
                      }
                    >
                      GNS3 {gns3Status.online ? `v${gns3Status.version || "OK"}` : "Offline"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {gns3Status.online && gns3Status.host && (
                      <a
                        href={gns3Status.host}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded p-1 text-emerald-300/80 hover:bg-emerald-500/20 hover:text-emerald-200"
                        title="Abrir GNS3 Web UI"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={checkGns3}
                      aria-label="Verificar conexión GNS3"
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                      title="Verificar conexión GNS3"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${gns3Status.loading ? "animate-spin" : ""}`}
                      />
                    </button>
                  </div>
                </div>
                <div className="mt-1 truncate text-[10px] text-slate-400">{cleanHost}</div>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/progress"
                title={`Progreso Global: ${stats.completed}/${stats.total} (${pct}%)`}
                className="flex h-9 w-11 flex-col items-center justify-center rounded-xl border border-slate-800/90 bg-[#0b1220] hover:border-signal/40 transition-colors"
              >
                <span className="font-mono text-[10px] font-bold text-signal tabular-nums">{pct}%</span>
              </Link>
              <button
                type="button"
                onClick={checkGns3}
                aria-label={`GNS3 ${gns3Status.online ? "Online" : "Offline"} (${cleanHost})`}
                title={`GNS3 ${gns3Status.online ? "Online" : "Offline"} (${cleanHost})`}
                className={`flex h-9 w-11 items-center justify-center rounded-xl border transition-colors ${
                  gns3Status.online
                    ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300"
                    : "border-rose-500/40 bg-rose-950/30 text-rose-300"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    gns3Status.online ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                  }`}
                />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-[100dvh] bg-ink-950 text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink-950 shadow-glow"
      >
        Saltar al contenido principal
      </a>

      {/* Desktop Persistent Sidebar */}
      <aside
        id="desktop-sidebar"
        className={`hidden lg:flex relative shrink-0 border-r border-slate-800/80 transition-[width] duration-200 ease-[var(--ease-out)] sticky top-0 h-[100dvh] z-40 overflow-visible ${
          collapsed ? "w-[74px]" : "w-[264px]"
        }`}
      >
        {/* Single fixed-height toggle anchored consistently at top-right sidebar edge */}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-expanded={!collapsed}
          aria-controls="desktop-sidebar"
          className="noc-hover-scale hidden lg:flex absolute top-[14px] -right-3.5 z-50 h-7 w-7 items-center justify-center rounded-full border border-slate-700/90 bg-[#0b1220] text-slate-300 shadow-lg hover:border-signal hover:text-signal active:scale-95 transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)]"
          title={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
          aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
        >
          <PanelLeftClose
            className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              collapsed ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>

        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id="mobile-drawer"
            aria-label="Navegación móvil"
            className="relative z-10 w-[276px] max-w-[85vw] border-r border-slate-800 shadow-2xl"
          >
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col noc-canvas">
        {/* Top Context Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800/80 bg-[#05080f]/85 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-drawer"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0b1220] text-slate-300 hover:border-signal hover:text-signal lg:hidden"
              aria-label="Abrir navegación"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Workspace
              </span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="truncate font-display text-sm font-semibold text-slate-100">
                {getCurrentLabel()}
              </span>
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Abrir buscador rápido (Ctrl+K)"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0b1220] px-2.5 py-1.5 text-xs text-slate-300 hover:border-signal/60 hover:text-signal transition-colors"
              title="Buscador rápido (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-signal" />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden md:inline rounded border border-slate-700 bg-[#05080f] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                Ctrl+K
              </kbd>
            </button>

            <Link
              href="/ccna#labs"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0b1220] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-signal/50 hover:text-signal transition"
            >
              <Terminal className="h-3.5 w-3.5 text-signal" />
              <span>Labs GNS3 ({totalLabs})</span>
            </Link>

            <Link
              href="/manuals"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0b1220] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-signal/50 hover:text-signal transition"
            >
              <FileText className="h-3.5 w-3.5 text-signal" />
              <span>Manuales ({totalManuals})</span>
            </Link>

            {updateInfo?.updateAvailable && (
              <Link
                href="/settings#updates"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-mono font-bold text-amber-300 hover:bg-amber-500/25 transition"
                title={`Nueva versión v${updateInfo.latestVersion} disponible`}
              >
                <ArrowUpCircle className="h-3.5 w-3.5" />
                <span>v{updateInfo.latestVersion}</span>
              </Link>
            )}

            <button
              onClick={checkGns3}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-mono transition ${
                gns3Status.online
                  ? "border-emerald-500/35 bg-emerald-950/30 text-emerald-300 hover:border-emerald-400"
                  : "border-rose-500/35 bg-rose-950/30 text-rose-300 hover:border-rose-400"
              }`}
              title={`GNS3 ${cleanHost} — clic para verificar`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  gns3Status.online ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                }`}
              />
              <span>{gns3Status.online ? "GNS3 Online" : "GNS3 Offline"}</span>
            </button>
          </div>
        </header>

        {/* Setup Onboarding Banner if unconfigured */}
        {needsSetup && !gns3Status.online && !pathname.startsWith("/setup") && !pathname.startsWith("/settings") && (
          <div className="border-b border-signal/30 bg-signal/10 px-6 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-200">
              <Rocket className="h-4 w-4 text-signal shrink-0" />
              <span>
                Bienvenido a NetworkStudio. Configura la IP y credenciales de tu servidor GNS3 para habilitar los laboratorios.
              </span>
            </div>
            <Link
              href="/setup"
              className="rounded-lg bg-signal px-3 py-1 font-bold text-ink-950 hover:bg-signal-dim transition-colors sm:whitespace-nowrap"
            >
              Abrir Asistente (/setup)
            </Link>
          </div>
        )}

        {/* Page Viewport */}
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 w-full focus:outline-none">
          {children}
        </main>

        {/* Minimal NOC Footer (oculto en vistas IDE 100dvh como /sandbox y /assistant) */}
        {!pathname.startsWith("/sandbox") && !pathname.startsWith("/assistant") && (
          <footer className="border-t border-slate-800/70 bg-[#05080f]/80 px-6 py-5 text-xs text-slate-400">
            <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold text-slate-200">NetworkStudio</span>
                <span className="text-slate-500" aria-hidden="true">/</span>
                <span>Laboratorio Personal Auto-Hospedado CCNA · FortiGate · Linux · CCNP</span>
              </div>
              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                v{appVersion} · {totalLessons} Temas · {totalLabs} Labs GNS3 · {totalManuals} Manuales
              </div>
            </div>
          </footer>
        )}
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ToastContainer />
    </div>
  );
}

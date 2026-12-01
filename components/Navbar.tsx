"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Server,
  Terminal,
  Calculator,
  Compass,
  FileText,
  Bot,
  Layers,
  Award,
  Activity,
  RefreshCw,
  Box,
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const [gns3Status, setGns3Status] = useState<{
    online: boolean;
    version?: string;
    host?: string;
    loading: boolean;
  }>({ online: false, loading: true });

  const [stats, setStats] = useState<{ completed: number; total: number }>({
    completed: 0,
    total: 61,
  });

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
          total: data.overall.totalItems || 61,
        });
      }
    } catch {}
  };

  useEffect(() => {
    checkGns3();
    fetchStats();
    const interval = setInterval(checkGns3, 30000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { href: "/catalog", label: "Catálogo", icon: Layers },
    { href: "/ccna", label: "Ruta CCNA", icon: Compass },
    { href: "/calculators", label: "Calculadoras", icon: Calculator },
    { href: "/practice/subnetting", label: "Subneteo", icon: Terminal },
    { href: "/exam/ccna", label: "Simulador", icon: Award },
    { href: "/manuals", label: "Manuales", icon: FileText },
    { href: "/assistant", label: "Tutor IA", icon: Bot },
    { href: "/sandbox", label: "Sandbox", icon: Box },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ink-800 bg-ink-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-signal/30 bg-ink-900 shadow-glow transition group-hover:border-signal">
              <Server className="h-5 w-5 text-signal" />
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 animate-pulse rounded-full bg-signal" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                Network<span className="text-signal">Studio</span>
              </span>
              <span className="ml-2 hidden rounded border border-ink-700 bg-ink-800 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 sm:inline">
                CCNA v1.1
              </span>
            </div>
          </Link>

          {/* Links */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? "border border-signal/30 bg-signal/10 text-signal shadow-sm"
                      : "text-slate-300 hover:bg-ink-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right status badges */}
        <div className="flex items-center gap-3">
          {/* Progress pill */}
          <Link
            href="/ccna"
            className="hidden items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-3 py-1 text-xs text-slate-300 transition hover:border-slate-500 sm:flex"
            title="Progreso global CCNA"
          >
            <Activity className="h-3.5 w-3.5 text-signal" />
            <span>
              Progreso:{" "}
              <strong className="text-white">
                {stats.completed}/{stats.total}
              </strong>
            </span>
          </Link>

          {/* GNS3 telemetry status */}
          <button
            onClick={checkGns3}
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-mono transition ${
              gns3Status.online
                ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:border-emerald-400"
                : "border-rose-500/40 bg-rose-950/30 text-rose-300 hover:border-rose-400"
            }`}
            title={`Servidor GNS3: ${gns3Status.host || 'desconectado'}. Clic para refrescar.`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                gns3Status.online
                  ? "animate-pulse bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  : "bg-rose-400"
              }`}
            />
            <span className="hidden sm:inline">
              GNS3 {gns3Status.online ? "Online" : "Offline"}
            </span>
            <RefreshCw
              className={`h-3 w-3 ${
                gns3Status.loading ? "animate-spin" : "opacity-60"
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Terminal,
  Clock,
  ArrowRight,
  CheckCircle2,
  Search,
  Filter,
  Compass,
} from "lucide-react";
import type { Module, Lab } from "@/lib/content";
import { EmptyState } from "@/components/ui";

interface Props {
  modules: Module[];
  labs: Lab[];
}

export function CCNAClientView({ modules, labs }: Props) {
  const [query, setQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [completedLabs, setCompletedLabs] = useState<Set<string>>(new Set());

  const totalLessons = useMemo(
    () => modules.reduce((acc, m) => acc + m.lessons.length, 0),
    [modules]
  );

  useEffect(() => {
    fetch("/api/progress")
      .then((res) => res.json())
      .then((data) => {
        const lSet = new Set<string>();
        for (const l of data.lessons || []) {
          if (l.completed === 1) {
            lSet.add(`${l.module_slug}/${l.lesson_slug}`);
          }
        }
        setCompletedLessons(lSet);

        const labSet = new Set<string>();
        for (const lb of data.labs || []) {
          if (lb.completed === 1 || lb.status === "completed") {
            labSet.add(lb.lab_slug);
          }
        }
        setCompletedLabs(labSet);
      })
      .catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return modules
      .filter((m) => selectedModule === "all" || m.slug === selectedModule)
      .map((m) => ({
        ...m,
        lessons: m.lessons.filter((l) => {
          const isDone = completedLessons.has(`${m.slug}/${l.slug}`);
          if (statusFilter === "completed" && !isDone) return false;
          if (statusFilter === "pending" && isDone) return false;
          return (
            !q ||
            l.title.toLowerCase().includes(q) ||
            m.title.toLowerCase().includes(q) ||
            l.slug.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((m) => m.lessons.length > 0);
  }, [modules, selectedModule, q, statusFilter, completedLessons]);

  const filteredLabs = useMemo(() => {
    return labs.filter((lab) => {
      const isDone = completedLabs.has(lab.slug);
      if (statusFilter === "completed" && !isDone) return false;
      if (statusFilter === "pending" && isDone) return false;
      const matchMod = selectedModule === "all" || lab.module === selectedModule;
      const matchQ =
        !q ||
        lab.title.toLowerCase().includes(q) ||
        lab.summary.toLowerCase().includes(q) ||
        lab.slug.toLowerCase().includes(q) ||
        lab.devices.some((d) => d.name.toLowerCase().includes(q));
      return matchMod && matchQ;
    });
  }, [labs, selectedModule, q, statusFilter, completedLabs]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="noc-panel animate-reveal flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-2xl p-6 sm:p-8">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
            <Compass className="h-3.5 w-3.5" />
            CERTIFICACIÓN OFICIAL CISCO 200-301 v1.1
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Ruta Completa Cisco CCNA
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Temario completo con{" "}
            <strong className="text-white">{totalLessons} lecciones teóricas</strong> (incluyendo
            OSPFv2/v3, HSRP, EIGRP y eBGP) con audio y autoevaluación, más{" "}
            <strong className="text-white">{labs.length} laboratorios reales</strong> desplegables en GNS3.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 w-full md:w-auto">
          <a
            href="#estudio"
            className="flex items-center justify-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 transition hover:bg-signal-dim shadow-glow"
          >
            <BookOpen className="h-4 w-4" />
            Ir a Lecciones ({totalLessons})
          </a>
          <a
            href="#labs"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-ink-850 px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-signal hover:text-signal"
          >
            <Terminal className="h-4 w-4" />
            Ir a Laboratorios GNS3 ({labs.length})
          </a>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="noc-panel rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              aria-label="Filtrar lecciones y laboratorios CCNA"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar por tema, protocolo o lab (ej: OSPF, EIGRP, BGP, VLAN, ACL, NAT)..."
              className="w-full rounded-lg border border-slate-800 bg-[#05080f] pl-9 pr-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-signal focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#05080f] p-0.5 text-[11px] font-mono">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "pending", label: "Pendientes" },
                  { id: "completed", label: "Completados" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    statusFilter === st.id
                      ? "bg-signal text-ink-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
              <Filter className="h-3.5 w-3.5 text-signal" />
              <span>{filteredModules.reduce((a, m) => a + m.lessons.length, 0)} temas</span>
              <span>·</span>
              <span>{filteredLabs.length} labs</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedModule("all")}
            className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
              selectedModule === "all"
                ? "bg-signal text-ink-950 font-bold"
                : "border border-slate-800 bg-[#05080f] text-slate-400 hover:text-white"
            }`}
          >
            Todos los Módulos
          </button>
          {modules.map((m) => (
            <button
              key={m.slug}
              onClick={() => setSelectedModule(m.slug)}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                selectedModule === m.slug
                  ? "bg-signal text-ink-950 font-bold"
                  : "border border-slate-800 bg-[#05080f] text-slate-400 hover:text-white"
              }`}
            >
              M{m.order} · {m.title}
            </button>
          ))}
        </div>
      </div>

      {/* SECCIÓN 1: ESTUDIO GUIADO */}
      <section id="estudio" className="space-y-6 scroll-mt-20">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-signal">
            <BookOpen className="h-4 w-4" />
            Parte 1 • Material Teórico
          </div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight mt-1">
            Estudio Guiado CCNA: {modules.length} Módulos y {totalLessons} Temas
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Cada tema incluye objetivos oficiales, comandos Cisco IOS, narración en audio y evaluación de 4 preguntas.
          </p>
        </div>

        <div className="space-y-6">
          {filteredModules.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5 text-signal" />}
              title="Sin temas para los filtros actuales"
              description="Prueba limpiando el buscador o seleccionando Todos los Módulos."
            />
          ) : (
            filteredModules.map((m) => (
            <div
              key={m.slug}
              id={m.slug}
              className="noc-panel rounded-2xl p-6 space-y-4 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-xs font-mono font-bold"
                      style={{ backgroundColor: `${m.accent}20`, color: m.accent }}
                    >
                      Módulo {m.order}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Peso en Examen: {m.weight}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white mt-1">{m.title}</h3>
                  <p className="text-xs text-slate-400">{m.description}</p>
                </div>
                <div className="text-xs font-mono text-slate-400 shrink-0">
                  {m.lessons.length} temas disponibles
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {m.lessons.map((lesson) => {
                  const done = completedLessons.has(`${m.slug}/${lesson.slug}`);
                  return (
                    <Link
                      key={lesson.slug}
                      href={`/ccna/study/${m.slug}/${lesson.slug}`}
                      className={`group flex flex-col justify-between rounded-xl border p-4 transition space-y-2 ${
                        done
                          ? "border-emerald-500/35 bg-emerald-950/15 hover:border-emerald-400"
                          : "border-slate-800/90 bg-[#05080f]/80 hover:border-signal/50 hover:bg-[#0b1220]"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className={done ? "text-emerald-400 font-semibold" : "text-slate-500"}>
                            Tema {lesson.order}
                          </span>
                          <span className="flex items-center gap-1 text-slate-500">
                            {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                            <Clock className="h-3 w-3" />
                            {lesson.duration} min
                          </span>
                        </div>
                        <h4 className="font-display text-sm font-semibold text-slate-100 group-hover:text-signal transition line-clamp-2">
                          {lesson.title}
                        </h4>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/70">
                        <span className="text-[11px] font-mono text-slate-500">
                          {done ? "Completado" : "Audio + Quiz"}
                        </span>
                        <span className="text-signal flex items-center gap-1 font-medium group-hover:translate-x-1 transition text-xs">
                          Leer <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
            ))
          )}
        </div>
      </section>

      {/* SECCIÓN 2: LABORATORIOS GNS3 */}
      <section id="labs" className="space-y-6 scroll-mt-20 pt-8 border-t border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-signal">
            <Terminal className="h-4 w-4" />
            Parte 2 • Práctica en Laboratorios Reales
          </div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight mt-1">
            {labs.length} Laboratorios Prácticos en GNS3
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Topologías reales ejecutadas sobre routers, switches y hosts en tu servidor local GNS3 con verificación automática por Telnet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLabs.map((lab) => {
            const done = completedLabs.has(lab.slug);
            return (
              <Link
                key={lab.slug}
                href={`/ccna/labs/${lab.slug}`}
                className={`noc-panel group flex flex-col justify-between rounded-xl p-5 transition space-y-3 ${
                  done
                    ? "border-emerald-500/40 hover:border-emerald-400"
                    : "hover:border-signal/50"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-signal/15 px-2 py-0.5 text-[10px] font-mono font-bold text-signal">
                      Lab {lab.order}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                      <span className="capitalize">{lab.level}</span>
                      <span>•</span>
                      <span>{lab.duration} min</span>
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-white text-base group-hover:text-signal transition">
                    {lab.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {lab.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {lab.devices.map((d) => (
                      <span
                        key={d.name}
                        className="rounded border border-slate-800 bg-[#05080f] px-2 py-0.5 text-[10px] font-mono text-slate-300"
                      >
                        {d.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-slate-500">
                    {done ? "Aprobado" : `${lab.checks.length} verificaciones`}
                  </span>
                  <span className="text-signal font-semibold flex items-center gap-1 group-hover:translate-x-1 transition">
                    Abrir Laboratorio <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

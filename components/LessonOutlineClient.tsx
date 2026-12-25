"use client";

import React, { useEffect, useState } from "react";
import { ListTree } from "lucide-react";

export interface TocHeading {
  id: string;
  title: string;
  level: 2 | 3;
}

export function LessonOutlineClient({
  headings,
  title = "En esta lección",
}: {
  headings: TocHeading[];
  title?: string;
}) {
  const [scrollPct, setScrollPct] = useState(0);
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || "");

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));
      setScrollPct(pct);

      for (let i = headings.length - 1; i >= 0; i--) {
        const el = document.getElementById(headings[i].id);
        if (el && el.getBoundingClientRect().top <= 130) {
          setActiveId(headings[i].id);
          break;
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [headings]);

  return (
    <>
      {/* Top Viewport Reading Progress Line */}
      <div className="no-print fixed top-14 left-0 right-0 lg:left-[74px] z-20 h-[2px] bg-transparent pointer-events-none">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-signal-dim via-signal to-cyan-300 transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, scrollPct / 100))})` }}
        />
      </div>

      {/* Desktop Right Sticky Outline */}
      {headings.length > 0 && (
        <aside className="no-print hidden xl:block w-64 shrink-0 self-start sticky top-20 noc-panel rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-signal">
              <ListTree className="h-3.5 w-3.5" />
              <span>{title}</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">{scrollPct}%</span>
          </div>

          <nav className="space-y-1 max-h-[65vh] overflow-y-auto pr-1 text-xs">
            {headings.map((h) => {
              const active = activeId === h.id;
              return (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block rounded-lg py-1 transition leading-snug ${
                    h.level === 3 ? "pl-4 pr-2 text-[11px]" : "px-2 font-medium"
                  } ${
                    active
                      ? "bg-signal/12 text-signal border-l-2 border-signal"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                  }`}
                >
                  {h.title}
                </a>
              );
            })}
          </nav>
        </aside>
      )}
    </>
  );
}

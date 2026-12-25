import { NextResponse } from "next/server";
import {
  getAllLabs,
  getAllManuals,
  getAllModules,
  getAllTracks,
  getCCNAExam,
  getTrackExams,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export interface SearchEntry {
  title: string;
  href: string;
  kind: "lesson" | "lab" | "manual" | "tool";
  badge: string;
}

export async function GET() {
  const ccnaExamCount = Array.isArray(getCCNAExam()?.questions)
    ? getCCNAExam().questions.length
    : 0;
  const trackExamCount = Object.values(getTrackExams() || {}).reduce(
    (sum: number, bank: any) => sum + (Array.isArray(bank?.questions) ? bank.questions.length : 0),
    0
  );
  const totalExamQuestions = ccnaExamCount + trackExamCount;

  const items: SearchEntry[] = [
    { title: "Panel de Control NOC", href: "/", kind: "tool", badge: "Inicio" },
    { title: "Asistente de Instalación (/setup) y Descarga GNS3 VM (.ova)", href: "/setup", kind: "tool", badge: "Setup" },
    { title: "Configuración en UI (/settings) y Actualizaciones", href: "/settings", kind: "tool", badge: "Sistema" },
    { title: "Sandbox Visual Libre en GNS3", href: "/sandbox", kind: "tool", badge: "GNS3" },
    {
      title: `Simuladores de Examen (${totalExamQuestions} Preguntas: CCNA, CCNP, FortiGate, Security, Linux, Kali)`,
      href: "/exam/ccna",
      kind: "tool",
      badge: "Examen",
    },
    { title: "8 Calculadoras IPv4/IPv6/VLSM/Wildcard", href: "/calculators", kind: "tool", badge: "IP" },
    { title: "Entrenador Infinito de Subneteo IPv4", href: "/practice/subnetting", kind: "tool", badge: "Práctica" },
    { title: "Tutor Técnico IA (Ollama / Gemini / Local)", href: "/assistant", kind: "tool", badge: "IA" },
    { title: "Analíticas y Progreso Global", href: "/progress", kind: "tool", badge: "Métricas" },
  ];

  for (const mod of getAllModules()) {
    for (const l of mod.lessons) {
      items.push({
        title: l.title,
        href: `/ccna/study/${mod.slug}/${l.slug}`,
        kind: "lesson",
        badge: `CCNA · M${mod.order}`,
      });
    }
  }

  for (const lab of getAllLabs(false)) {
    items.push({
      title: lab.title,
      href: `/ccna/labs/${lab.slug}`,
      kind: "lab",
      badge: `CCNA Lab ${lab.order}`,
    });
  }

  for (const track of getAllTracks(false)) {
    for (const mod of track.modules) {
      for (const l of mod.lessons || []) {
        items.push({
          title: l.title,
          href: `/tracks/${track.slug}/study/${mod.slug}/${l.slug}`,
          kind: "lesson",
          badge: `${track.slug.toUpperCase()} · L${l.order}`,
        });
      }
    }
    for (const lab of track.labs) {
      items.push({
        title: lab.title,
        href: `/tracks/${track.slug}/labs/${lab.slug}`,
        kind: "lab",
        badge: `${track.slug.toUpperCase()} Lab ${lab.order}`,
      });
    }
  }

  for (const m of getAllManuals()) {
    items.push({
      title: m.title,
      href: `/manuals/${m.slug}`,
      kind: "manual",
      badge: m.category || "Manual",
    });
  }

  return NextResponse.json({ items });
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { getAllTracks, getPlatformTotals } from "@/lib/content";

const displayFont = localFont({
  src: "./fonts/PlusJakartaSans.woff2",
  variable: "--font-display",
  weight: "600 800",
  display: "swap",
});

const sansFont = localFont({
  src: "./fonts/IBMPlexSans.woff2",
  variable: "--font-sans",
  weight: "400 700",
  display: "swap",
});

const monoFont = localFont({
  src: "./fonts/JetBrainsMono.woff2",
  variable: "--font-mono",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NetworkStudio | NOC Workbench & Laboratorios CCNA 200-301",
  description:
    "Plataforma completa de estudio de redes y ciberseguridad con integración GNS3: Estudio Guiado CCNA (33 temas), 28 laboratorios prácticos, 21 manuales técnicos, 8 calculadoras IP y simulador de examen.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const totals = getPlatformTotals();
  const tracks = getAllTracks();
  const trackCounts: Record<string, { lessons: number; labs: number }> = {};
  for (const t of tracks) {
    trackCounts[t.slug] = {
      lessons: t.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0),
      labs: t.labs.length,
    };
  }

  return (
    <html
      lang="es"
      className={`dark ${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-screen bg-ink-950 font-sans text-slate-100 antialiased selection:bg-signal selection:text-ink-950">
        <AppShell
          totalLessons={totals.totalLessons}
          totalLabs={totals.totalLabs}
          totalManuals={totals.totalManuals}
          ccnaLessons={totals.ccnaLessons}
          ccnaLabs={totals.ccnaLabs}
          trackCounts={trackCounts}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { getAllModules, getAllLabs, getAllManuals } from "@/lib/content";

const displayFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700", "800"],
});

const sansFont = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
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
  const modules = getAllModules();
  const labs = getAllLabs();
  const manuals = getAllManuals();
  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <html
      lang="es"
      className={`dark ${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-screen bg-ink-950 font-sans text-slate-100 antialiased selection:bg-signal selection:text-ink-950">
        <AppShell
          totalLessons={totalLessons}
          totalLabs={labs.length}
          totalManuals={manuals.length}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}

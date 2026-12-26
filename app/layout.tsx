import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { getAllTracks, getCCNAExam, getPlatformTotals, getTrackExams } from "@/lib/content";
import pkg from "@/package.json";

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
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "NetworkStudio | NOC Workbench · CCNA, CCNP, FortiGate, Security, Linux & Kali",
  description:
    "Plataforma integral auto-hospedada con lecciones guiadas, laboratorios GNS3 desplegables en 1 clic, manuales técnicos ilustrados, simulador multi-certificación, 8 calculadoras IP y Sandbox Studio.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "NetworkStudio | NOC Workbench · CCNA, CCNP, FortiGate, Security, Linux & Kali",
    description:
      "Plataforma integral auto-hospedada para entrenamiento práctico en redes GNS3, ciberseguridad y sistemas Linux.",
    images: ["/brand/networkstudio-identity.png"],
  },
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const totals = getPlatformTotals();
  const tracks = getAllTracks(false);
  const trackCounts: Record<string, { lessons: number; labs: number }> = {};
  for (const t of tracks) {
    trackCounts[t.slug] = {
      lessons: t.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0),
      labs: t.labs.length,
    };
  }

  const ccnaQuestions = Array.isArray(getCCNAExam()?.questions) ? getCCNAExam().questions.length : 0;
  const trackQuestions = Object.values(getTrackExams() || {}).reduce(
    (acc: number, ex: any) => acc + (Array.isArray(ex?.questions) ? ex.questions.length : 0),
    0
  );
  const totalExamQuestions = ccnaQuestions + trackQuestions;
  const appVersion = pkg.version || "1.2.0";

  return (
    <html
      lang="es"
      className={`dark ${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="min-h-[100dvh] bg-ink-950 font-sans text-slate-100 antialiased selection:bg-signal selection:text-ink-950">
        <AppShell
          appVersion={appVersion}
          totalLessons={totals.totalLessons}
          totalLabs={totals.totalLabs}
          totalManuals={totals.totalManuals}
          totalExamQuestions={totalExamQuestions}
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

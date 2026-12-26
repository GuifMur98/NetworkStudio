import { getCCNAExam, getTrackExams } from "@/lib/content";
import { ExamSimulatorClient } from "./ccna/ExamSimulatorClient";

export const metadata = {
  title: "Simulador de Exámenes de Certificación | NetworkStudio",
  description:
    "Simulador multi-certificación calibrado por dominios: Cisco CCNA 200-301, CCNP ENCOR/SPCOR, Fortinet FortiGate, CCNA Security/SCOR, Linux RHCSA y Kali Linux Red/Blue Team.",
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams?: Promise<{ bank?: string | string[] }>;
}

export default async function MultiExamPage({ searchParams }: Props) {
  const sp = searchParams ? await searchParams : undefined;
  const rawBank = Array.isArray(sp?.bank) ? sp.bank[0] : sp?.bank;
  const exam = getCCNAExam();
  const trackExams = getTrackExams();
  return <ExamSimulatorClient exam={exam} trackExams={trackExams} initialBank={rawBank} />;
}

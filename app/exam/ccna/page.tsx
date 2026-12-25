import { getCCNAExam, getTrackExams } from "@/lib/content";
import { ExamSimulatorClient } from "./ExamSimulatorClient";

export const metadata = {
  title: "Simulador de Exámenes de Certificación | NetworkStudio",
  description:
    "Simulador oficial calibrado por dominios: Cisco CCNA 200-301, CCNP ENCOR/SPCOR, Fortinet FortiGate, CCNA Security/SCOR, Linux RHCSA y Kali Linux Red/Blue Team.",
};

export const dynamic = "force-dynamic";

export default function ExamPage() {
  const exam = getCCNAExam();
  const trackExams = getTrackExams();
  return <ExamSimulatorClient exam={exam} trackExams={trackExams} />;
}

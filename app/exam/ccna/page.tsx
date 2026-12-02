import { getCCNAExam, getTrackExams } from "@/lib/content";
import { ExamSimulatorClient } from "./ExamSimulatorClient";

export const metadata = {
  title: "Simulador de Exámenes de Certificación | NetworkStudio",
  description:
    "Simulador oficial con 210 preguntas calibradas: Cisco CCNA 200-301 (90P), CCNP ENCOR/SPCOR (30P), Fortinet FortiGate (30P), CCNA Security (30P) y Linux RHCSA (30P).",
};

export const dynamic = "force-dynamic";

export default function ExamPage() {
  const exam = getCCNAExam();
  const trackExams = getTrackExams();
  return <ExamSimulatorClient exam={exam} trackExams={trackExams} />;
}

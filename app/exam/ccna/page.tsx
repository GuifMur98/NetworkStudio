import { getCCNAExam } from "@/lib/content";
import { ExamSimulatorClient } from "./ExamSimulatorClient";

export const metadata = {
  title: "Simulador de Examen de Prueba CCNA 200-301 | NetworkStudio",
  description:
    "Simulador oficial de examen CCNA de 15 preguntas con temporizador de 30 minutos, desglose por dominios oficiales de Cisco y modo de revisión técnica.",
};

export const dynamic = "force-dynamic";

export default function ExamPage() {
  const exam = getCCNAExam();
  return <ExamSimulatorClient exam={exam} />;
}

import { getAllModules, getAllLabs } from "@/lib/content";
import { CCNAClientView } from "./CCNAClientView";

export const metadata = {
  title: "Ruta Oficial Cisco CCNA 200-301 v1.1 | NetworkStudio",
  description:
    "Ruta completa CCNA: Estudio guiado de 33 temas teóricos con audio y quizzes, y 28 laboratorios prácticos ejecutados en GNS3.",
};

export const dynamic = "force-dynamic";

export default function CCNAPage() {
  const modules = getAllModules();
  const labs = getAllLabs();

  return <CCNAClientView modules={modules} labs={labs} />;
}

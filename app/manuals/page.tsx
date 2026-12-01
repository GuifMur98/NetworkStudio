import { getAllManuals } from "@/lib/content";
import { ManualsClientView } from "./ManualsClientView";

export const metadata = {
  title: "Manuales Técnicos de Redes, FortiGate & Ciberseguridad | NetworkStudio",
  description:
    "Biblioteca completa de manuales técnicos en español: Fundamentos de Redes IP, 16 módulos Fortinet FortiGate, Comandos GNU/Linux, Diseño Service Provider, Cisco ZPF/ASA y Kali Linux.",
};

export const dynamic = "force-dynamic";

export default function ManualsIndexPage() {
  const manuals = getAllManuals();
  return <ManualsClientView manuals={manuals} />;
}

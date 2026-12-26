import { Calculator } from "lucide-react";
import { NetworkCalculators } from "@/components/Calculators/NetworkCalculators";
import { Badge } from "@/components/ui";

export const metadata = {
  title: "8 Calculadoras de Redes IP & Subneteo | NetworkStudio",
  description:
    "Suite completa de herramientas de cálculo de redes: Subredes IPv4, Planificador VLSM, CIDR, Máscara Wildcard, Sumarización de rutas, IPv6/EUI-64, IP a Binario y Tabla Maestra.",
};

export default function CalculatorsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-2 border-b border-ink-800 pb-5">
        <Badge tone="signal">
          <Calculator className="h-3.5 w-3.5" />
          Herramientas de Ingeniería
        </Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Suite de 8 Calculadoras de Red
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
          Calculadoras de precisión técnica para IPv4, IPv6, planificación VLSM, máscaras wildcard para OSPF/ACLs y sumarización de rutas.
        </p>
      </div>

      <NetworkCalculators />
    </div>
  );
}

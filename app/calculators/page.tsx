import { Calculator } from "lucide-react";
import { NetworkCalculators } from "@/components/Calculators/NetworkCalculators";

export const metadata = {
  title: "8 Calculadoras de Redes IP & Subneteo | NetworkStudio",
  description:
    "Suite completa de herramientas de cálculo de redes: Subredes IPv4, Planificador VLSM, CIDR, Máscara Wildcard, Sumarización de rutas, IPv6/EUI-64, IP a Binario y Tabla Maestra.",
};

export default function CalculatorsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-xs font-semibold text-signal">
          <Calculator className="h-3.5 w-3.5" />
          Herramientas de Ingeniería
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Suite de 8 Calculadoras de Red
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl">
          Calculadoras de precisión técnica para IPv4, IPv6, VLSM, máscaras wildcard invertidas para OSPF/ACLs y supernetting.
        </p>
      </div>

      <NetworkCalculators />
    </div>
  );
}

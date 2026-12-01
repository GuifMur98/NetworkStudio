"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Server, Cpu, RefreshCw, CheckCircle2, XCircle, Bot } from "lucide-react";

export function InfraHealthCard() {
  const [gns3, setGns3] = useState<any>(null);
  const [ai, setAi] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [gRes, aRes] = await Promise.all([
        fetch("/api/gns3/status"),
        fetch("/api/assistant/config?discover=ollama"),
      ]);
      setGns3(await gRes.json());
      setAi(await aRes.json());
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* GNS3 Health */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Server className="h-4 w-4 text-signal" />
            Salud del Servidor GNS3 y Plantillas
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#05080f] px-2.5 py-1 text-[11px] font-mono text-slate-300 hover:border-signal hover:text-signal transition"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refrescar
          </button>
        </div>

        {gns3 ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-mono">{gns3.host}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  gns3.online
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
                }`}
              >
                {gns3.online ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                {gns3.online ? `Online v${gns3.version}` : "Offline"}
              </span>
            </div>

            {gns3.online && (
              <>
                <div className="text-[11px] font-mono text-slate-400">
                  {gns3.templatesCount} plantillas detectadas · {gns3.projectsCount} proyectos en servidor
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(gns3.templates || []).map((t: any) => (
                    <span
                      key={t.id}
                      className="rounded border border-slate-800 bg-[#05080f] px-2 py-0.5 font-mono text-[10px] text-slate-300"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="text-xs font-mono text-slate-500">Consultando GNS3...</div>
        )}
      </div>

      {/* AI Brain Health */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Cpu className="h-4 w-4 text-signal" />
            Estado del Cerebro Tutor IA
          </div>
          <Link
            href="/assistant"
            className="flex items-center gap-1 rounded-lg border border-signal/30 bg-signal/10 px-2.5 py-1 text-[11px] font-bold text-signal hover:bg-signal/20 transition"
          >
            <Bot className="h-3 w-3" />
            Configurar
          </Link>
        </div>

        {ai ? (
          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Modo activo:</span>
              <span className="font-bold text-signal uppercase">{ai.provider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Ollama local ({ai.ollamaBaseUrl}):</span>
              <span className={ai.ollamaOnline ? "text-emerald-400" : "text-slate-500"}>
                {ai.ollamaOnline
                  ? `Online (${(ai.ollamaModels || []).length} modelos)`
                  : "Offline / No detectado"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Modelo Ollama seleccionado:</span>
              <span className="text-slate-200">{ai.ollamaModel || "Automático"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Google Gemini ({ai.geminiModel}):</span>
              <span className={ai.hasGeminiKey ? "text-cyan-400" : "text-slate-500"}>
                {ai.hasGeminiKey ? "API Key Activa" : "Sin API Key"}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-xs font-mono text-slate-500">Consultando motores IA...</div>
        )}
      </div>
    </div>
  );
}

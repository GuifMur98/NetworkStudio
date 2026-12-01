"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Server,
  Bot,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Wrench,
  Rocket,
  Database,
} from "lucide-react";

interface TemplateRow {
  name: string;
  action: "ok" | "repaired" | "created" | "error";
  imagePresent: boolean;
  diskImage: string;
  detail?: string;
}

export default function SetupWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // System info
  const [dbPath, setDbPath] = useState("");
  const [isPackaged, setIsPackaged] = useState(false);

  // GNS3 config
  const [gns3Host, setGns3Host] = useState("http://localhost:80");
  const [gns3User, setGns3User] = useState("admin");
  const [gns3Pass, setGns3Pass] = useState("");
  const [hasGns3Pass, setHasGns3Pass] = useState(false);
  const [testingGns3, setTestingGns3] = useState(false);
  const [gns3TestResult, setGns3TestResult] = useState<{
    online: boolean;
    version?: string;
    templatesCount?: number;
    error?: string;
  } | null>(null);

  // GNS3 Templates check
  const [checkingTpls, setCheckingTpls] = useState(false);
  const [tplResults, setTplResults] = useState<TemplateRow[]>([]);

  // AI config
  const [aiProvider, setAiProvider] = useState<"auto" | "ollama" | "gemini" | "local">("auto");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("");
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [detectingOllama, setDetectingOllama] = useState(false);
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [hasGeminiKey, setHasGeminiKey] = useState(false);

  // Final save
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.gns3Host) setGns3Host(d.gns3Host);
        if (d.gns3User) setGns3User(d.gns3User);
        setHasGns3Pass(!!d.hasGns3Pass);
        if (d.aiProvider) setAiProvider(d.aiProvider);
        if (d.ollamaBaseUrl) setOllamaBaseUrl(d.ollamaBaseUrl);
        if (d.ollamaModel) setOllamaModel(d.ollamaModel);
        if (d.geminiModel) setGeminiModel(d.geminiModel);
        setHasGeminiKey(!!d.hasGeminiKey);
        if (d.dbPath) setDbPath(d.dbPath);
        setIsPackaged(!!d.isPackaged);
      })
      .catch(() => {});
  }, []);

  const handleTestGns3 = async () => {
    setTestingGns3(true);
    setGns3TestResult(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_gns3",
          gns3Host,
          gns3User,
          gns3Pass,
        }),
      });
      const data = await res.json();
      setGns3TestResult(data);
    } catch (e: any) {
      setGns3TestResult({ online: false, error: e.message });
    } finally {
      setTestingGns3(false);
    }
  };

  const handleProvisionTemplates = async () => {
    setCheckingTpls(true);
    try {
      const res = await fetch("/api/gns3/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gns3Host,
          gns3User,
          gns3Pass,
          applyRepairs: true,
        }),
      });
      const data = await res.json();
      if (data.online) {
        setGns3TestResult({
          online: true,
          version: data.version,
          templatesCount: data.results?.length,
        });
      }
      setTplResults(data.results || []);
    } finally {
      setCheckingTpls(false);
    }
  };

  const handleDetectOllama = async () => {
    setDetectingOllama(true);
    try {
      const res = await fetch(
        `/api/assistant/config?discover=ollama&ollamaUrl=${encodeURIComponent(ollamaBaseUrl)}`
      );
      const data = await res.json();
      setOllamaOnline(!!data.ollamaOnline);
      setOllamaModels(data.ollamaModels || []);
      if (data.ollamaOnline && !ollamaModel && data.ollamaModels?.length > 0) {
        setOllamaModel(data.ollamaModels[0]);
      }
    } finally {
      setDetectingOllama(false);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gns3Host,
          gns3User,
          gns3Pass: gns3Pass || undefined,
          aiProvider,
          ollamaBaseUrl,
          ollamaModel,
          geminiModel,
          geminiApiKey: geminiApiKey || undefined,
          setupCompleted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Error al guardar");
      router.push("/");
      router.refresh();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <div className="noc-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[11px] font-semibold text-signal">
              <Rocket className="h-3.5 w-3.5" />
              ASISTENTE DE INSTALACIÓN INICIAL
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Configura NetworkStudio en 4 Pasos
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Conecta tu servidor GNS3, verifica las plantillas de laboratorio y elige el cerebro de IA sin tocar archivos de configuración manualmente.
            </p>
          </div>
          <Link
            href="/settings"
            className="text-xs font-mono text-slate-400 hover:text-signal transition"
          >
            Ir a Configuración Avanzada →
          </Link>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-4 gap-2 pt-2">
          {[
            { id: 1, title: "1. Entorno" },
            { id: 2, title: "2. Servidor GNS3" },
            { id: 3, title: "3. Cerebro IA" },
            { id: 4, title: "4. Finalizar" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setStep(s.id)}
              className={`rounded-xl border px-3 py-2 text-left text-xs font-mono transition ${
                step === s.id
                  ? "border-signal bg-signal/15 text-signal font-bold"
                  : step > s.id
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#05080f] text-slate-500"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Step 1: Welcome & System Diagnostics */}
      {step === 1 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Database className="h-5 w-5 text-signal" />
            Paso 1 · Diagnóstico Local del Sistema
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Todo tu progreso, configuraciones y credenciales se guardan localmente en SQLite. Puedes editar cualquier parámetro más adelante desde <strong className="text-white">Configuración (/settings)</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Modo de Ejecución</div>
              <div className="font-bold text-white">
                {isPackaged ? "Aplicación Desktop (.exe)" : "Servidor Web Next.js Local"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Base de Datos SQLite</div>
              <div className="font-bold text-signal truncate" title={dbPath}>
                {dbPath || "data/networkstudio.db"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Currículo Cargado</div>
              <div className="font-bold text-emerald-300">
                43 Lecciones · 120 Labs GNS3 · 26 Manuales
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-1">
              <div className="text-slate-400">Banco de Examen CCNA</div>
              <div className="font-bold text-white">90 Preguntas Calibradas</div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Continuar a GNS3 <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: GNS3 & Templates */}
      {step === 2 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Server className="h-5 w-5 text-signal" />
            Paso 2 · Conexión al Servidor GNS3 y Plantillas QEMU
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3 space-y-1.5">
              <label className="font-mono text-slate-400">URL / IP del Servidor GNS3</label>
              <input
                value={gns3Host}
                onChange={(e) => setGns3Host(e.target.value)}
                placeholder="http://192.168.1.100:80"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-slate-400">Usuario GNS3</label>
              <input
                value={gns3User}
                onChange={(e) => setGns3User(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="font-mono text-slate-400">
                Contraseña GNS3 {hasGns3Pass ? "(ya guardada — escribe solo para reemplazar)" : ""}
              </label>
              <input
                type="password"
                value={gns3Pass}
                onChange={(e) => setGns3Pass(e.target.value)}
                placeholder={hasGns3Pass ? "•••••••• (dejar vacío para mantener)" : "Contraseña"}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleTestGns3}
              disabled={testingGns3}
              className="flex items-center gap-2 rounded-xl border border-signal/40 bg-signal/15 px-4 py-2 text-xs font-bold text-signal hover:bg-signal/25 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testingGns3 ? "animate-spin" : ""}`} />
              {testingGns3 ? "Probando..." : "1. Probar Conexión"}
            </button>

            <button
              onClick={handleProvisionTemplates}
              disabled={checkingTpls}
              className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <Wrench className={`h-3.5 w-3.5 ${checkingTpls ? "animate-spin" : ""}`} />
              {checkingTpls ? "Verificando..." : "2. Verificar / Reparar 5 Plantillas QEMU"}
            </button>
          </div>

          {gns3TestResult && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-mono flex items-center gap-2.5 ${
                gns3TestResult.online
                  ? "border-emerald-500/40 bg-emerald-950/20 text-emerald-300"
                  : "border-rose-500/40 bg-rose-950/20 text-rose-300"
              }`}
            >
              {gns3TestResult.online ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {gns3TestResult.online
                  ? `Conectado a GNS3 v${gns3TestResult.version} (${gns3TestResult.templatesCount ?? 0} plantillas detectadas)`
                  : `Error de conexión: ${gns3TestResult.error}`}
              </span>
            </div>
          )}

          {tplResults.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#05080f] p-3 space-y-2 text-xs font-mono">
              {tplResults.map((t) => (
                <div key={t.name} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0">
                  <div>
                    <span className="font-bold text-white">{t.name}</span>{" "}
                    <span className="text-[10px] text-slate-400">({t.diskImage})</span>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      t.action === "error"
                        ? "bg-rose-500/20 text-rose-300"
                        : t.imagePresent
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {t.action.toUpperCase()} {!t.imagePresent ? "· falta imagen" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Continuar a IA <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: AI Brain */}
      {step === 3 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Bot className="h-5 w-5 text-signal" />
            Paso 3 · Cerebro del Asistente Tutor IA (Opcional)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-mono text-slate-400">Proveedor IA</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as any)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 text-white focus:border-signal focus:outline-none"
              >
                <option value="auto">Auto (Ollama Local → Gemini → Offline)</option>
                <option value="ollama">Ollama Local (Privado / Sin API Key)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="local">Solo Heurístico Offline (Sin LLM)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-slate-400">Modelo Google Gemini</label>
              <select
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-slate-400">URL Ollama</label>
              <div className="flex gap-2">
                <input
                  value={ollamaBaseUrl}
                  onChange={(e) => setOllamaBaseUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={handleDetectOllama}
                  disabled={detectingOllama}
                  className="rounded-xl border border-slate-700 bg-ink-900 px-3 py-2 font-semibold text-slate-200 hover:border-signal hover:text-signal shrink-0"
                >
                  {detectingOllama ? "..." : "Detectar"}
                </button>
              </div>
              {ollamaOnline && (
                <span className="text-[10px] font-mono text-emerald-400">
                  ✓ Ollama detectado ({ollamaModels.length} modelos)
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-slate-400">Modelo Ollama</label>
              {ollamaModels.length > 0 ? (
                <select
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white"
                >
                  <option value="">(Primer modelo disponible)</option>
                  {ollamaModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="Ej: llama3.1:8b"
                  className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3 py-2.5 font-mono text-white"
                />
              )}
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="font-mono text-slate-400">
                Google Gemini API Key {hasGeminiKey ? "(ya guardada — escribe para reemplazar)" : "(Opcional)"}
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder={hasGeminiKey ? "•••••••• (dejar vacío para mantener)" : "AIza..."}
                className="w-full rounded-xl border border-slate-700 bg-[#05080f] px-3.5 py-2.5 font-mono text-white focus:border-signal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={() => setStep(4)}
              className="flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-ink-950 hover:bg-signal-dim shadow-glow transition"
            >
              Revisar y Guardar <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Summary & Save */}
      {step === 4 && (
        <div className="noc-panel rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-signal" />
            Paso 4 · Todo Listo para Despegar
          </h2>

          <div className="rounded-xl border border-slate-800 bg-[#05080f] p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Servidor GNS3:</span>
              <span className="text-white font-bold">{gns3Host}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Usuario GNS3:</span>
              <span className="text-white">{gns3User}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cerebro Tutor IA:</span>
              <span className="text-signal uppercase">{aiProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Persistencia:</span>
              <span className="text-emerald-300">{dbPath || "SQLite local"}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            <button
              onClick={handleFinish}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-2.5 text-xs font-bold text-ink-950 hover:bg-emerald-300 shadow-glow transition disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Guardando..." : "Guardar Configuración y Entrar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

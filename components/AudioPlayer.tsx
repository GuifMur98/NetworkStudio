"use client";

import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, Square, Volume2, FastForward, RotateCcw } from "lucide-react";

interface AudioPlayerProps {
  title: string;
  textToRead: string;
}

export function AudioPlayer({ title, textToRead }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  // Limpiar markdown y caracteres especiales para síntesis de voz natural
  const cleanText = (raw: string) => {
    return raw
      .replace(/```[\s\S]*?```/g, " Bloque de comandos omitido en el audio. ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/#+\s+/g, "")
      .replace(/[*_~\[\]()|]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      synthRef.current = window.speechSynthesis;

      const updateVoices = () => {
        if (!synthRef.current) return;
        const available = synthRef.current.getVoices();
        const spanishVoices = available.filter((v) => v.lang.startsWith("es"));
        setVoices(spanishVoices.length > 0 ? spanishVoices : available);
      };

      updateVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = updateVoices;
      }
    }

    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const handlePlay = () => {
    if (!synthRef.current) return;

    if (isPaused) {
      synthRef.current.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    synthRef.current.cancel();
    const cleaned = cleanText(textToRead);
    const utterance = new SpeechSynthesisUtterance(cleaned);

    utterance.rate = rate;
    if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    synthRef.current.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
  };

  const handlePause = () => {
    if (!synthRef.current) return;
    synthRef.current.pause();
    setIsPaused(true);
    setIsPlaying(false);
  };

  const handleStop = () => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const toggleRate = () => {
    const nextRate = rate === 1.0 ? 1.25 : rate === 1.25 ? 1.5 : 1.0;
    setRate(nextRate);
    if (isPlaying) {
      handleStop();
      setTimeout(handlePlay, 100);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-900/90 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-signal/30 bg-ink-950 text-signal">
          <Volume2 className="h-5 w-5" />
          {isPlaying && (
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-signal opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-signal" />
            </span>
          )}
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-200">
            Audio Explicativo: {title}
          </div>
          <div className="text-[11px] text-slate-400">
            {isPlaying
              ? "Reproduciendo narración técnica en español..."
              : isPaused
              ? "En pausa"
              : "Narración guiada con síntesis de voz"}
          </div>
        </div>
      </div>

      {/* Controles */}
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <button
          type="button"
          onClick={toggleRate}
          className="flex items-center gap-1 rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-xs font-mono text-slate-300 transition hover:border-signal hover:text-signal"
          title="Velocidad de reproducción"
          aria-label={`Velocidad de reproducción ${rate}x`}
        >
          <FastForward className="h-3 w-3" />
          {rate}x
        </button>

        {isPlaying ? (
          <button
            type="button"
            onClick={handlePause}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
          >
            <Pause className="h-4 w-4" />
            Pausar
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            className="flex items-center gap-1.5 rounded-lg border border-signal/40 bg-signal/10 px-3 py-1.5 text-xs font-semibold text-signal transition hover:bg-signal/20"
          >
            <Play className="h-4 w-4 fill-current" />
            {isPaused ? "Reanudar" : "Escuchar Tema"}
          </button>
        )}

        {(isPlaying || isPaused) && (
          <button
            type="button"
            onClick={handleStop}
            className="flex items-center rounded-lg border border-ink-700 bg-ink-800 p-1.5 text-slate-400 transition hover:border-rose-500 hover:text-rose-400"
            title="Detener audio"
            aria-label="Detener audio"
          >
            <Square className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

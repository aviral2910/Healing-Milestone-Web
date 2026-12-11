"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  HeartPulse,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getAwarenessStrings } from "@/lib/awareness/strings";
import { createNaturalUtterance } from "@/lib/awareness/speech";
import { useAwarenessState } from "@/lib/awareness/useAwarenessState";
import { LanguagePill } from "@/components/awareness/LanguagePill";
import { SosModal } from "@/components/awareness/SosModal";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";

type CprMode = "hands_only" | "breaths_30_2";

const BEAT_MS = 545; // 110 BPM

export default function CprCoachPage() {
  const {
    language,
    setLanguage,
    emergencyNumber,
    emergencyRegionCode,
    setEmergencyRegion,
  } = useAwarenessState();
  const s = getAwarenessStrings(language);

  const [mode, setMode] = useState<CprMode>("hands_only");
  const [running, setRunning] = useState(false);
  const [beatSound, setBeatSound] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [count, setCount] = useState(0);
  const [breathPauseLeft, setBreathPauseLeft] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [pulseActive, setPulseActive] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastSwapCueRef = useRef(0);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || typeof window === "undefined") return;
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = createNaturalUtterance(text, language);
      window.speechSynthesis.speak(u);
    },
    [language, voiceEnabled]
  );

  const playClick = useCallback(() => {
    if (!beatSound || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // Ignore Web Audio errors
    }
  }, [beatSound]);

  // Elapsed timer + 2-minute swap cue
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next > 0 && next % 120 === 0 && lastSwapCueRef.current !== next) {
          lastSwapCueRef.current = next;
          speak(
            language === "hi"
              ? "दो मिनट हो गए हैं। यदि कोई उपलब्ध हो तो दबाव देने वाला बदलें।"
              : "Two minutes elapsed. Switch compressors if someone is available."
          );
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, language, speak]);

  // 110 BPM metronome or 5s breath pause countdown
  useEffect(() => {
    if (!running) return;

    if (mode === "breaths_30_2" && breathPauseLeft > 0) {
      const timer = setTimeout(() => {
        setBreathPauseLeft((prev) => {
          if (prev <= 1) {
            setCount(0);
            speak(
              language === "hi"
                ? "फिर से छाती दबाना शुरू करें।"
                : "Resume chest compressions."
            );
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearTimeout(timer);
    }

    const id = setInterval(() => {
      playClick();
      setPulseActive(true);
      setTimeout(() => setPulseActive(false), 160);
      setCount((prev) => {
        const next = prev + 1;
        if (mode === "breaths_30_2" && next >= 30) {
          setBreathPauseLeft(5);
          speak(s.giveTwoBreaths);
          return 30;
        }
        return next;
      });
    }, BEAT_MS);

    return () => clearInterval(id);
  }, [running, mode, breathPauseLeft, playClick, speak, language, s.giveTwoBreaths]);

  const handleToggleRun = () => {
    if (running) {
      setRunning(false);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      setRunning(true);
      speak(
        language === "hi"
          ? "बीट के साथ जोर से और तेजी से दबाएँ।"
          : "Push hard and fast to the beat."
      );
    }
  };

  const handleReset = () => {
    setRunning(false);
    setCount(0);
    setBreathPauseLeft(0);
    setElapsedSec(0);
    lastSwapCueRef.current = 0;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-2xl px-5 py-7 sm:px-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/awareness"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{language === "hi" ? "वापस" : "Back"}</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <LanguagePill language={language} onChange={setLanguage} />
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-400 hover:bg-red-500/25"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>SOS {emergencyNumber}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 text-[#D4AF37]">
            <HeartPulse className="h-5 w-5" />
            <span className="text-xs font-bold tracking-widest uppercase">
              110 BPM
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            {s.cprCoach}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {mode === "hands_only" ? s.continuousDesc : s.breaths302Desc}
          </p>
        </div>

        {/* Mode Selector */}
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("hands_only");
              setBreathPauseLeft(0);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === "hands_only"
                ? "bg-[#D4AF37] text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {s.handsOnly}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("breaths_30_2");
              setBreathPauseLeft(0);
              setCount(0);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === "breaths_30_2"
                ? "bg-[#D4AF37] text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {s.breaths302}
          </button>
        </div>

        {/* Metronome Circle */}
        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={handleToggleRun}
            className={`relative flex h-60 w-60 flex-col items-center justify-center rounded-full border-4 transition-transform duration-150 sm:h-68 sm:w-68 ${
              breathPauseLeft > 0
                ? "border-sky-400 bg-sky-500/15"
                : running
                  ? pulseActive
                    ? "scale-105 border-[#D4AF37] bg-[#D4AF37]/20 shadow-[0_0_50px_rgba(212,175,55,0.3)]"
                    : "border-[#D4AF37]/70 bg-[#D4AF37]/10"
                  : "border-zinc-700 bg-zinc-900/80 hover:border-[#D4AF37]/50"
            }`}
          >
            {breathPauseLeft > 0 ? (
              <>
                <span className="text-4xl font-black text-sky-300">
                  {breathPauseLeft}s
                </span>
                <span className="mt-2 px-4 text-center text-sm font-bold text-sky-200">
                  {s.giveTwoBreaths}
                </span>
              </>
            ) : !running && count === 0 ? (
              <>
                <HeartPulse className="h-12 w-12 text-[#D4AF37]" />
                <span className="mt-3 text-sm font-extrabold tracking-widest text-[#D4AF37]">
                  {s.tapToStart}
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-bold tracking-widest text-zinc-400 uppercase">
                  {s.push}
                </span>
                <span className="mt-1 text-6xl font-black tabular-nums text-white">
                  {count}
                </span>
                {mode === "breaths_30_2" && (
                  <span className="mt-1 text-xs font-semibold text-[#D4AF37]">
                    / 30
                  </span>
                )}
              </>
            )}
          </button>

          {/* Elapsed Timer */}
          <div className="mt-5 rounded-full border border-zinc-800 bg-zinc-900/80 px-5 py-2 text-sm font-bold tabular-nums text-zinc-300">
            {mm}:{ss}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleToggleRun}
            className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
          >
            {running ? (
              <>
                <Pause className="h-4 w-4" />
                <span>{s.pauseCpr}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>{s.startBeat}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{language === "hi" ? "रीसेट" : "Reset"}</span>
          </button>
        </div>

        {/* Audio Toggles */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setBeatSound((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              beatSound
                ? "border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37]"
                : "border-zinc-800 bg-zinc-900 text-zinc-500"
            }`}
          >
            {beatSound ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span>{s.beatSound}</span>
          </button>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              voiceEnabled
                ? "border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37]"
                : "border-zinc-800 bg-zinc-900 text-zinc-500"
            }`}
          >
            {voiceEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span>{s.voice}</span>
          </button>
        </div>
      </div>

      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        language={language}
        emergencyNumber={emergencyNumber}
        regionCode={emergencyRegionCode}
        onSelectRegion={(code, number) => setEmergencyRegion(number, code)}
      />
    </AwarenessShell>
  );
}

"use client";

import type { AwarenessLanguage } from "./types";

const PREFERRED_EN_VOICES = [
  "google us english",
  "google uk english female",
  "google uk english male",
  "samantha",
  "daniel",
  "karen",
  "moira",
  "alex",
  "aria",
  "jenny",
  "natural",
];

const PREFERRED_HI_VOICES = ["google हिन्दी", "lekha", "kalpana", "hemant"];

export function pickBestVoice(
  language: AwarenessLanguage
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const targetPrefix = language === "hi" ? "hi" : "en";
  const matching = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetPrefix)
  );
  const pool = matching.length > 0 ? matching : voices;
  const preferred =
    language === "hi" ? PREFERRED_HI_VOICES : PREFERRED_EN_VOICES;

  for (const needle of preferred) {
    const found = pool.find((v) => v.name.toLowerCase().includes(needle));
    if (found) return found;
  }

  return pool.find((v) => v.localService) ?? pool[0] ?? null;
}

export function createNaturalUtterance(
  text: string,
  language: AwarenessLanguage
): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = language === "hi" ? "hi-IN" : "en-US";
  u.rate = 0.96;
  u.pitch = 1.0;
  const voice = pickBestVoice(language);
  if (voice) {
    u.voice = voice;
  }
  return u;
}

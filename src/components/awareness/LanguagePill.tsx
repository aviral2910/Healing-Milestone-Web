"use client";

import type { AwarenessLanguage } from "@/lib/awareness/types";

export function LanguagePill({
  language,
  onChange,
}: {
  language: AwarenessLanguage;
  onChange: (lang: AwarenessLanguage) => void;
}) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-[rgba(212,175,55,0.22)] bg-zinc-900/90 p-1 text-xs font-semibold"
      role="group"
      aria-label="Language toggle"
    >
      <button
        type="button"
        onClick={() => onChange("en")}
        className={`rounded-full px-3 py-1 transition-all ${
          language === "en"
            ? "bg-[#D4AF37] text-zinc-950 shadow-sm"
            : "text-zinc-400 hover:text-zinc-100"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange("hi")}
        className={`rounded-full px-3 py-1 transition-all ${
          language === "hi"
            ? "bg-[#D4AF37] text-zinc-950 shadow-sm"
            : "text-zinc-400 hover:text-zinc-100"
        }`}
      >
        हिं
      </button>
    </div>
  );
}

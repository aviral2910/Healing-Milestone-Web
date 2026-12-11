"use client";

import { useState } from "react";
import { PhoneCall, Globe, X, Check } from "lucide-react";
import { EMERGENCY_REGIONS } from "@/lib/awareness/readiness";
import { getAwarenessStrings } from "@/lib/awareness/strings";
import type { AwarenessLanguage } from "@/lib/awareness/types";

export function SosModal({
  open,
  onClose,
  language,
  emergencyNumber,
  regionCode,
  onSelectRegion,
}: {
  open: boolean;
  onClose: () => void;
  language: AwarenessLanguage;
  emergencyNumber: string;
  regionCode: string;
  onSelectRegion: (code: string, number: string) => void;
}) {
  const s = getAwarenessStrings(language);
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [customNumber, setCustomNumber] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-red-500/30 bg-zinc-950 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {s.callEmergencyTitle(emergencyNumber)}
              </h3>
              <p className="text-xs text-zinc-400">
                {s.emergencyRegionLabel}: {regionCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
            aria-label={s.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-zinc-300">
          {s.callEmergencyBody(emergencyNumber)}
        </p>

        {!showRegionPicker ? (
          <div className="space-y-3">
            <a
              href={`tel:${emergencyNumber}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-500"
            >
              <PhoneCall className="h-4 w-4" />
              {s.callNow(emergencyNumber)}
            </a>

            <button
              type="button"
              onClick={() => setShowRegionPicker(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              <Globe className="h-4 w-4 text-[#D4AF37]" />
              {s.changeRegion} ({emergencyNumber})
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {EMERGENCY_REGIONS.map((item) => {
                const selected = item.code === regionCode;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      onSelectRegion(item.code, item.number);
                      setShowRegionPicker(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      selected
                        ? "border-[#D4AF37]/60 bg-[#D4AF37]/10 text-white"
                        : "border-zinc-800/80 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    <span>{item.region}</span>
                    <span className="flex items-center gap-2 font-bold text-[#D4AF37]">
                      {item.number}
                      {selected && <Check className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = customNumber.trim();
                if (cleaned) {
                  onSelectRegion("CUSTOM", cleaned);
                  setCustomNumber("");
                  setShowRegionPicker(false);
                }
              }}
              className="flex gap-2 pt-1"
            >
              <input
                type="tel"
                value={customNumber}
                onChange={(e) => setCustomNumber(e.target.value)}
                placeholder={s.customNumberHint}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-[#e8c755]"
              >
                {s.save}
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowRegionPicker(false)}
              className="w-full text-center text-xs font-medium text-zinc-400 hover:text-zinc-200"
            >
              {s.cancel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

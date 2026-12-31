"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ChevronRight,
  HeartPulse,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { getReadinessTier, READINESS_BADGES } from "@/lib/awareness/readiness";
import { getAwarenessStrings } from "@/lib/awareness/strings";
import {
  useAwarenessContent,
  useAwarenessState,
} from "@/lib/awareness/useAwarenessState";
import {
  CategoryIcon,
  getCategoryColor,
} from "@/components/awareness/CategoryIcon";
import { LanguagePill } from "@/components/awareness/LanguagePill";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";

export default function AwarenessHubPage() {
  const { language, setLanguage, completedIds } = useAwarenessState();
  const { guides, justUpdatedVersion, dismissUpdateNotice } =
    useAwarenessContent(language);

  const [query, setQuery] = useState("");

  const s = getAwarenessStrings(language);

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guides;
    return guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
    );
  }, [guides, query]);

  const completedCount = completedIds.length;
  const totalCount = guides.length;
  const progressRatio = totalCount > 0 ? completedCount / totalCount : 0;
  const tierLabel = getReadinessTier(completedCount, totalCount, language);

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const isSearching = query.trim().length > 0;

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8">
        {/* Top Search + CPR Coach + SOS Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D4AF37]/85" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={s.searchHint}
              className="w-full rounded-[28px] border border-[rgba(212,175,55,0.22)] bg-zinc-900/85 py-3 pl-11 pr-10 text-sm text-white placeholder-zinc-500 transition focus:border-[#D4AF37] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!isSearching && (
            <Link
              href="/awareness/cpr-coach"
              className="inline-flex items-center justify-center gap-2 rounded-[28px] border border-[rgba(212,175,55,0.22)] bg-zinc-900/85 px-5 py-3 text-sm font-bold text-white transition hover:border-[#D4AF37]/60 hover:bg-zinc-900"
            >
              <HeartPulse className="h-4 w-4 text-[#D4AF37]" />
              <span>{s.cprCoach}</span>
            </Link>
          )}
        </div>

        {/* Emergency Readiness 2-Row Card (hidden while searching) */}
        {!isSearching && (
          <Link
            href="/awareness/readiness"
            className="mt-5 block rounded-[20px] border border-[rgba(212,175,55,0.22)] bg-zinc-900/80 p-5 transition hover:border-[#D4AF37]/50 hover:bg-zinc-900"
          >
            {/* Row 1 */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="gold-gradient-text w-fit text-[10px] font-extrabold tracking-[1.2px] uppercase">
                  {language === "hi"
                    ? "आपातकालीन तैयारी"
                    : "EMERGENCY READINESS"}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">
                  {tierLabel}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {language === "hi"
                    ? "बैज देखने के लिए टैप करें"
                    : "Tap to view badges & progress"}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative flex h-13 w-13 items-center justify-center">
                  <svg className="h-13 w-13 -rotate-90" viewBox="0 0 56 56">
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(212,175,55,0.15)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute text-[11px] font-extrabold text-[#D4AF37]">
                    {completedCount}/{totalCount}
                  </span>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-500" />
              </div>
            </div>

            {/* Row 2: 4 Evenly Spaced Mini Badge Medallions */}
            <div className="mt-3.5 grid grid-cols-4 gap-2 border-t border-[rgba(212,175,55,0.15)] pt-3.5">
              {READINESS_BADGES.map((badge) => {
                const unlocked = badge.guideIds.every((id) =>
                  completedIds.includes(id)
                );
                return (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center text-center"
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                        unlocked
                          ? "border-[#D4AF37] bg-[#D4AF37] text-zinc-950"
                          : "border-zinc-800 bg-zinc-950 text-zinc-500"
                      }`}
                    >
                      <Award className="h-4 w-4" />
                    </div>
                    <span
                      className={`mt-1.5 line-clamp-1 text-[11px] font-semibold ${
                        unlocked ? "text-[#e8c755]" : "text-zinc-400"
                      }`}
                    >
                      {language === "hi" ? badge.titleHi : badge.titleEn}
                    </span>
                  </div>
                );
              })}
            </div>
          </Link>
        )}

        {/* 1-Line Disclaimer */}
        <p className="mt-3 text-center text-xs text-zinc-500 sm:text-left">
          {s.disclaimer}
        </p>

        {justUpdatedVersion !== null && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 text-xs font-semibold text-[#e8c755]">
            <span>
              {language === "hi"
                ? `प्राथमिक चिकित्सा गाइड v${justUpdatedVersion} पर अपडेट हो गए हैं।`
                : `First-aid guides updated to v${justUpdatedVersion}.`}
            </span>
            <button
              type="button"
              onClick={dismissUpdateNotice}
              className="ml-3 rounded p-0.5 text-[#D4AF37] hover:bg-[#D4AF37]/20"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Section Header + Language Pill */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            {s.firstAidTitle}
          </h1>
          <LanguagePill language={language} onChange={setLanguage} />
        </div>

        {/* Guides Grid */}
        {filteredGuides.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
            {s.noGuidesFound(query)}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredGuides.map((guide) => {
              const isCompleted = completedIds.includes(guide.id);
              const catColor = getCategoryColor(guide.category);
              return (
                <div
                  key={guide.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-4 transition hover:border-[#D4AF37]/45 hover:bg-zinc-900"
                >
                  <Link
                    href={`/awareness/${guide.id}`}
                    className="block flex-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${catColor}18` }}
                        >
                          <CategoryIcon
                            category={guide.category}
                            className="h-5 w-5"
                          />
                        </div>
                        <span
                          className="text-[11px] font-bold tracking-wider uppercase"
                          style={{ color: catColor }}
                        >
                          {s.categoryLabel(guide.category)}
                        </span>
                      </div>

                      {isCompleted && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-1 text-base font-bold text-white group-hover:text-[#e8c755]">
                      {guide.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {guide.subtitle}
                    </p>
                  </Link>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-800/70 pt-3">
                    <Link
                      href={`/awareness/${guide.id}`}
                      className="text-xs font-medium text-zinc-400 hover:text-zinc-200"
                    >
                      {guide.steps.length}{" "}
                      {language === "hi" ? "चरण" : "steps"}
                    </Link>

                    <Link
                      href={`/awareness/${guide.id}?mode=steps&autoplay=1`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/20"
                      title={s.handsFreeSpeaking}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{language === "hi" ? "सुनें" : "Voice"}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AwarenessShell>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import {
  getReadinessTier,
  READINESS_BADGES,
  type ReadinessBadge,
} from "@/lib/awareness/readiness";
import {
  useAwarenessContent,
  useAwarenessState,
} from "@/lib/awareness/useAwarenessState";
import { LanguagePill } from "@/components/awareness/LanguagePill";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";

export default function ReadinessPage() {
  const { language, setLanguage, completedIds } = useAwarenessState();
  const { guides } = useAwarenessContent(language);
  const [activeBadge, setActiveBadge] = useState<ReadinessBadge | null>(null);

  const completedCount = completedIds.length;
  const totalCount = guides.length;
  const ratio = totalCount > 0 ? completedCount / totalCount : 0;
  const tier = getReadinessTier(completedCount, totalCount, language);

  const recommendedGuide = useMemo(
    () => guides.find((g) => !completedIds.includes(g.id)) ?? guides[0],
    [guides, completedIds]
  );

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - ratio);

  const isHi = language === "hi";

  const activeBadgeGuides = useMemo(() => {
    if (!activeBadge) return { incomplete: [], completed: [] };
    const matched = activeBadge.guideIds
      .map((id) => guides.find((g) => g.id === id))
      .filter((g): g is NonNullable<typeof g> => Boolean(g));
    return {
      incomplete: matched.filter((g) => !completedIds.includes(g.id)),
      completed: matched.filter((g) => completedIds.includes(g.id)),
    };
  }, [activeBadge, guides, completedIds]);

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/awareness"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isHi ? "वापस" : "Back"}</span>
          </Link>
          <LanguagePill language={language} onChange={setLanguage} />
        </div>

        {/* Summary Card */}
        <div className="mt-6 rounded-2xl border border-[rgba(212,175,55,0.22)] bg-zinc-900/80 p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase">
                {isHi ? "आपातकालीन तैयारी" : "EMERGENCY READINESS"}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#D4AF37] sm:text-3xl">
                {tier}
              </h1>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                {isHi
                  ? "बैज अनलॉक करने और समुदाय की मदद के लिए तैयार रहने हेतु प्रत्येक गाइड की 100% परीक्षा पूरी करें।"
                  : "Pass the 100% mastery check in each emergency guide to unlock readiness badges."}
              </p>
            </div>

            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104">
                <circle
                  cx="52"
                  cy="52"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="8"
                />
                <circle
                  cx="52"
                  cy="52"
                  r={ringRadius}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-black text-white">
                  {completedCount}/{totalCount}
                </span>
                <p className="text-[10px] font-semibold text-zinc-400 uppercase">
                  {isHi ? "पूर्ण" : "Ready"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Recommended Next */}
        {recommendedGuide && completedCount < totalCount && (
          <Link
            href={`/awareness/${recommendedGuide.id}`}
            className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 transition hover:bg-[#D4AF37]/15"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#D4AF37] uppercase">
                  {isHi ? "अगला अनुशंसित गाइड" : "Recommended Next"}
                </p>
                <p className="text-sm font-bold text-white sm:text-base">
                  {recommendedGuide.title}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#D4AF37]" />
          </Link>
        )}

        {/* 2x2 Badge Grid */}
        <h2 className="mt-8 text-lg font-bold text-white">
          {isHi ? "तैयारी बैज" : "Readiness Badges"}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {READINESS_BADGES.map((badge) => {
            const doneCount = badge.guideIds.filter((id) =>
              completedIds.includes(id)
            ).length;
            const total = badge.guideIds.length;
            const unlocked = doneCount === total;

            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setActiveBadge(badge)}
                className={`flex items-center justify-between gap-4 rounded-2xl border p-5 text-left transition ${
                  unlocked
                    ? "border-[#D4AF37]/50 bg-gradient-to-br from-[#D4AF37]/15 to-zinc-900/90 hover:border-[#D4AF37]"
                    : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                      unlocked
                        ? "border-[#D4AF37]/60 bg-[#D4AF37]/20 text-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.25)]"
                        : "border-zinc-800 bg-zinc-950 text-zinc-600"
                    }`}
                  >
                    {unlocked ? (
                      <Award className="h-7 w-7" />
                    ) : (
                      <Lock className="h-6 w-6" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {isHi ? badge.titleHi : badge.titleEn}
                    </h3>
                    <p
                      className={`mt-0.5 text-xs font-semibold ${
                        unlocked ? "text-[#D4AF37]" : "text-zinc-400"
                      }`}
                    >
                      {doneCount}/{total} {isHi ? "गाइड पूर्ण" : "guides passed"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-500" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Badge Detail Bottom Sheet / Modal */}
      {activeBadge &&
        (() => {
          const doneCount = activeBadge.guideIds.filter((id) =>
            completedIds.includes(id)
          ).length;
          const totalInBadge = activeBadge.guideIds.length;
          const unlocked = doneCount === totalInBadge;
          const pct = totalInBadge > 0 ? Math.round((doneCount / totalInBadge) * 100) : 0;

          return (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
              onClick={() => setActiveBadge(null)}
            >
              <div
                className="w-full max-w-md rounded-t-3xl border border-[rgba(212,175,55,0.25)] bg-zinc-950 p-6 shadow-2xl sm:rounded-3xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-800 sm:hidden" />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveBadge(null)}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Crafted Unlocked / Locked Badge Showcase */}
                <div className="flex flex-col items-center text-center">
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <div
                      className={`absolute inset-0 rounded-full border-2 border-dashed ${
                        unlocked
                          ? "border-[#D4AF37]/60 shadow-[0_0_36px_rgba(212,175,55,0.3)]"
                          : "border-zinc-700/70"
                      }`}
                    />
                    <div
                      className={`flex h-20 w-20 items-center justify-center rounded-full border-2 ${
                        unlocked
                          ? "border-[#D4AF37] bg-gradient-to-br from-[#D4AF37]/30 to-[#D4AF37]/10 text-[#D4AF37]"
                          : "border-zinc-800 bg-zinc-900 text-zinc-500"
                      }`}
                    >
                      <Award className="h-9 w-9" />
                    </div>
                    {!unlocked && (
                      <div className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300">
                        <Lock className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>

                  <span
                    className={`mt-3 rounded-full border px-3 py-1 text-[10px] font-extrabold tracking-widest uppercase ${
                      unlocked
                        ? "border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {unlocked
                      ? isHi
                        ? `बैज अनलॉक • ${doneCount}/${totalInBadge}`
                        : `BADGE UNLOCKED • ${doneCount} OF ${totalInBadge}`
                      : isHi
                        ? `प्रगति में • ${doneCount}/${totalInBadge}`
                        : `IN PROGRESS • ${doneCount} OF ${totalInBadge}`}
                  </span>

                  <h3 className="mt-2 text-xl font-extrabold text-white">
                    {isHi ? activeBadge.titleHi : activeBadge.titleEn}
                  </h3>

                  {!unlocked && (
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-[#D4AF37] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Guide List: Incomplete first, Completed below */}
                <div className="mt-5 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {activeBadgeGuides.incomplete.map((g) => (
                    <Link
                      key={g.id}
                      href={`/awareness/${g.id}`}
                      className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/80 px-4 py-3 text-left transition hover:border-[#D4AF37]/50"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {g.title}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {isHi ? "शुरू करने के लिए टैप करें" : "Tap to start"}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    </Link>
                  ))}

                  {activeBadgeGuides.completed.map((g) => (
                    <Link
                      key={g.id}
                      href={`/awareness/${g.id}`}
                      className="flex items-center justify-between rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-4 py-3 text-left transition hover:border-[#D4AF37]/60"
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#D4AF37]" />
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {g.title}
                          </p>
                          <p className="text-xs font-medium text-[#D4AF37]">
                            {isHi ? "100% उत्तीर्ण" : "100% Passed"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}
    </AwarenessShell>
  );
}

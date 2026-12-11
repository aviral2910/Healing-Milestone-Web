"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  HeartPulse,
  LogIn,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldBan,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { READINESS_BADGES } from "@/lib/awareness/readiness";
import { getAwarenessStrings } from "@/lib/awareness/strings";
import { createNaturalUtterance } from "@/lib/awareness/speech";
import {
  useAwarenessContent,
  useAwarenessState,
} from "@/lib/awareness/useAwarenessState";
import {
  CategoryIcon,
  getCategoryColor,
} from "@/components/awareness/CategoryIcon";
import { LanguagePill } from "@/components/awareness/LanguagePill";
import { SosModal } from "@/components/awareness/SosModal";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";

type ViewMode = "detail" | "steps" | "science" | "quiz";

function AwarenessGuideInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const guideId = params?.id ?? "";
  const { user, loginWithGoogle } = useAuth();

  const {
    language,
    setLanguage,
    scienceDepth,
    setScienceDepth,
    completedIds,
    markGuideCompleted,
    emergencyNumber,
    emergencyRegionCode,
    setEmergencyRegion,
  } = useAwarenessState();

  const {
    guides: _guides,
    getGuideById,
    getScience,
    getScienceQuizzes,
  } = useAwarenessContent(language);

  const s = getAwarenessStrings(language);
  const guide = useMemo(
    () => getGuideById(guideId),
    [getGuideById, guideId]
  );

  const initialMode = (searchParams.get("mode") as ViewMode) || "detail";
  const initialAutoplay = searchParams.get("autoplay") === "1";

  const [mode, setMode] = useState<ViewMode>(
    ["detail", "steps", "science", "quiz"].includes(initialMode)
      ? initialMode
      : "detail"
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(initialAutoplay);
  const [sosOpen, setSosOpen] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<string[]>([]);
  const [needsSignInToSave, setNeedsSignInToSave] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [showQuizSignInGate, setShowQuizSignInGate] = useState(false);

  const science = useMemo(
    () => (guide ? getScience(guide.id, scienceDepth) : undefined),
    [guide, getScience, scienceDepth]
  );

  const allQuizzes = useMemo(() => {
    if (!guide) return [];
    return [...guide.quizzes, ...getScienceQuizzes(guide.id)];
  }, [guide, getScienceQuizzes]);

  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  const clearAutoAdvance = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    clearAutoAdvance();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [clearAutoAdvance]);

  const speakText = useCallback(
    (text: string, currentIdx: number, totalSteps: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      clearAutoAdvance();
      window.speechSynthesis.cancel();
      const u = createNaturalUtterance(text, language);
      u.onend = () => {
        if (currentIdx + 1 < totalSteps) {
          pauseTimerRef.current = setTimeout(() => {
            setStepIndex((prev) => (prev === currentIdx ? currentIdx + 1 : prev));
          }, 1200);
        } else {
          setIsSpeaking(false);
        }
      };
      window.speechSynthesis.speak(u);
    },
    [language, clearAutoAdvance]
  );

  useEffect(() => {
    if (mode === "steps" && isSpeaking && guide?.steps[stepIndex]) {
      speakText(guide.steps[stepIndex].voicePrompt, stepIndex, guide.steps.length);
    } else if (mode !== "steps") {
      stopSpeech();
    }
    return () => stopSpeech();
  }, [mode, isSpeaking, stepIndex, guide, speakText, stopSpeech]);

  const goToStep = useCallback(
    (nextIndex: number) => {
      if (!guide) return;
      if (nextIndex < 0 || nextIndex >= guide.steps.length) return;
      stopSpeech();
      setStepIndex(nextIndex);
    },
    [guide, stopSpeech]
  );

  useEffect(() => {
    if (mode !== "steps") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goToStep(stepIndex + 1);
      if (e.key === "ArrowLeft") goToStep(stepIndex - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, stepIndex, goToStep]);

  if (!guide) {
    return (
      <div className="min-h-screen bg-[#09090b] p-6 text-white">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-zinc-400">Guide not found.</p>
          <Link
            href="/awareness"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-sm font-bold text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Awareness</span>
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = completedIds.includes(guide.id);
  const catColor = getCategoryColor(guide.category);

  const startQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
    setNewlyUnlockedBadges([]);
    setNeedsSignInToSave(false);
    setShowQuizSignInGate(!user);
    setMode("quiz");
  };

  const handleSelectQuizOption = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === allQuizzes[quizIndex].correctIndex) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const saveCompletionToBackend = async (score: number, total: number) => {
    setSavingProgress(true);
    const res = await markGuideCompleted(guide.id, score, total);
    setSavingProgress(false);
    if (res.saved) {
      setNeedsSignInToSave(false);
      const unlockedNow = READINESS_BADGES.filter(
        (b) =>
          !b.guideIds.every((id) => completedIds.includes(id)) &&
          b.guideIds.every((id) => res.completedGuideIds.includes(id))
      ).map((b) => (language === "hi" ? b.titleHi : b.titleEn));
      setNewlyUnlockedBadges(unlockedNow);
    } else {
      setNeedsSignInToSave(true);
    }
  };

  const handleNextQuiz = async () => {
    if (quizIndex + 1 < allQuizzes.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      const passed = quizScore === allQuizzes.length;
      setQuizFinished(true);
      if (passed) {
        if (!user) {
          setNeedsSignInToSave(true);
        } else {
          await saveCompletionToBackend(quizScore, allQuizzes.length);
        }
      }
    }
  };

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {mode === "detail" ? (
            <Link
              href="/awareness"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{language === "hi" ? "सभी गाइड" : "All Guides"}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setIsSpeaking(false);
                setMode("detail");
              }}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{guide.title}</span>
            </button>
          )}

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

        {/* DETAIL VIEW */}
        {mode === "detail" && (
          <div className="mt-6 space-y-6">
            {/* Title Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${catColor}18` }}
                  >
                    <CategoryIcon category={guide.category} className="h-4 w-4" />
                  </div>
                  <span
                    className="text-xs font-bold tracking-wider uppercase"
                    style={{ color: catColor }}
                  >
                    {s.categoryLabel(guide.category)}
                  </span>
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {s.testPassed}
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  {guide.title}
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  {s.stepsSubtitle(guide.steps.length)}
                </p>
              </div>
            </div>

            {/* When to Call Emergency Banner */}
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#D4AF37] uppercase">
                    {language === "hi"
                      ? "आपातकालीन सेवा कब बुलाएँ"
                      : "When to Call Emergency"}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-100">
                    {guide.whenToCallEmergency}
                  </p>
                </div>
              </div>
            </div>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStepIndex(0);
                  setIsSpeaking(true);
                  setMode("steps");
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 py-3.5 text-sm font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{s.startGuidedSteps}</span>
                {!guide.hasMetronome && (
                  <span className="ml-1 rounded-lg bg-zinc-950/15 px-2 py-0.5 text-xs font-extrabold">
                    {guide.steps.length}
                  </span>
                )}
              </button>

              {guide.hasMetronome && (
                <Link
                  href="/awareness/cpr-coach"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[rgba(212,175,55,0.22)] bg-zinc-900/85 px-6 py-3.5 text-sm font-bold text-white transition hover:border-[#D4AF37]/60"
                >
                  <HeartPulse className="h-4 w-4 text-[#D4AF37]" />
                  <span>{s.cprCoach}</span>
                </Link>
              )}
            </div>

            {/* Avoid These Mistakes */}
            <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-5">
              <div className="flex items-center gap-2 text-red-400">
                <ShieldBan className="h-4 w-4" />
                <h2 className="text-sm font-bold tracking-wider uppercase">
                  {s.avoidMistakes}
                </h2>
              </div>
              <ul className="mt-3.5 space-y-2.5">
                {guide.doNots.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-200"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 2-Column Footer: Why It Works + Test Yourself */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("science")}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5 text-left transition hover:border-[#D4AF37]/50"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {s.whyItWorks}
                    </h3>
                    <p className="text-xs text-zinc-400">{s.learnWhy}</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-500" />
              </button>

              <button
                type="button"
                onClick={startQuiz}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5 text-left transition hover:border-[#D4AF37]/50"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {s.testYourself}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {isCompleted
                        ? `${s.testPassed} • ${s.retake}`
                        : s.questionsCount(allQuizzes.length)}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-500" />
              </button>
            </div>
          </div>
        )}

        {/* GUIDED STEPS VIEW */}
        {mode === "steps" && guide.steps[stepIndex] && (
          <div className="mx-auto mt-8 max-w-2xl">
            <div
              className="touch-pan-y select-none rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-6 sm:p-8"
              onTouchStart={(e) => {
                swipeStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (swipeStartXRef.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? swipeStartXRef.current;
                const delta = endX - swipeStartXRef.current;
                swipeStartXRef.current = null;
                if (delta < -40) goToStep(stepIndex + 1);
                if (delta > 40) goToStep(stepIndex - 1);
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse") {
                  swipeStartXRef.current = e.clientX;
                }
              }}
              onPointerUp={(e) => {
                if (e.pointerType === "mouse" && swipeStartXRef.current !== null) {
                  const delta = e.clientX - swipeStartXRef.current;
                  swipeStartXRef.current = null;
                  if (delta < -45) goToStep(stepIndex + 1);
                  if (delta > 45) goToStep(stepIndex - 1);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-[#D4AF37] uppercase">
                  {s.stepOf(stepIndex + 1, guide.steps.length)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                  <Volume2
                    className={`h-3.5 w-3.5 ${
                      isSpeaking ? "text-[#D4AF37]" : "text-zinc-500"
                    }`}
                  />
                  {isSpeaking ? s.handsFreeSpeaking : s.paused}
                </span>
              </div>

              {/* Step Progress Dots */}
              <div className="mt-4 flex items-center gap-1.5">
                {guide.steps.map((st, idx) => (
                  <button
                    key={st.stepNumber}
                    type="button"
                    aria-label={`Step ${idx + 1}`}
                    onClick={() => goToStep(idx)}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      idx === stepIndex
                        ? "bg-[#D4AF37]"
                        : idx < stepIndex
                          ? "bg-[#D4AF37]/45"
                          : "bg-zinc-800"
                    }`}
                  />
                ))}
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-white">
                {guide.steps[stepIndex].title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-zinc-200 sm:text-lg">
                {guide.steps[stepIndex].instruction}
              </p>

              {guide.steps[stepIndex].criticalNote && (
                <div className="mt-5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-sm font-medium text-amber-200">
                  {guide.steps[stepIndex].criticalNote}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => goToStep(stepIndex - 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{language === "hi" ? "पिछला" : "Prev"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking) {
                      stopSpeech();
                      setIsSpeaking(false);
                    } else {
                      setIsSpeaking(true);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950"
                >
                  {isSpeaking ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>{s.pauseVoice}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>{s.resumeVoice}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={stepIndex + 1 >= guide.steps.length}
                  onClick={() => goToStep(stepIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 disabled:opacity-40"
                >
                  <span>{language === "hi" ? "अगला" : "Next"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {guide.hasMetronome && (
              <div className="mt-4 text-center">
                <Link
                  href="/awareness/cpr-coach"
                  className="inline-flex items-center gap-2 rounded-[28px] border border-[#D4AF37]/60 bg-[#D4AF37]/10 px-6 py-3 text-sm font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20"
                >
                  <HeartPulse className="h-4 w-4" />
                  <span>{s.switchToCpr}</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* WHY IT WORKS (SCIENCE) VIEW */}
        {mode === "science" && science && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-white">
                {s.whyItWorks}
              </h1>
              <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-900 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setScienceDepth("simple")}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    scienceDepth === "simple"
                      ? "bg-[#D4AF37] text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {s.simpleMode}
                </button>
                <button
                  type="button"
                  onClick={() => setScienceDepth("clinical")}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    scienceDepth === "clinical"
                      ? "bg-[#D4AF37] text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {s.clinicalMode}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
              <h2 className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                {s.whatsHappeningInBody}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-200">
                {science.bodyMechanism}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
              <h2 className="text-xs font-bold tracking-wider text-[#D4AF37] uppercase">
                {s.whyEachStepWorks}
              </h2>
              <div className="mt-4 space-y-3">
                {science.facts.map((fact, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4"
                  >
                    <p className="text-sm font-bold text-white">{fact.action}</p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                      {fact.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-5">
              <div className="flex items-center gap-2 text-purple-300">
                <Sparkles className="h-4 w-4" />
                <h2 className="text-xs font-bold tracking-wider uppercase">
                  {s.mythBuster}
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-purple-100">
                {science.mythBuster}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase">
                <BookOpen className="h-4 w-4" />
                <span>{s.guidelinesRef}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">{science.reference}</p>
            </div>
          </div>
        )}

        {/* TEST YOURSELF (QUIZ) VIEW */}
        {mode === "quiz" && (
          <div className="mx-auto mt-8 max-w-2xl">
            {showQuizSignInGate && !user ? (
              <div className="rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-6 text-center sm:p-8">
                <Award className="mx-auto h-12 w-12 text-[#D4AF37]" />
                <h2 className="mt-4 text-xl font-extrabold text-white">
                  {language === "hi"
                    ? "परीक्षा और बैज सहेजने के लिए साइन इन करें"
                    : "Sign in to Save Your Progress & Badges"}
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  {language === "hi"
                    ? "अर्जित बैज और पूर्ण किए गए गाइड आपके खाते में सहेजे जाते हैं।"
                    : "Your completed guides and earned readiness badges are synced to your account."}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await loginWithGoogle();
                      setShowQuizSignInGate(false);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>
                      {language === "hi"
                        ? "Google से साइन इन करें"
                        : "Sign in with Google"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("detail")}
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-300 hover:text-white"
                  >
                    <span>{language === "hi" ? "वापस" : "Back"}</span>
                  </button>
                </div>
              </div>
            ) : !quizFinished && allQuizzes[quizIndex] ? (
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/85 p-6 sm:p-8">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="tracking-widest text-[#D4AF37] uppercase">
                    {s.questionOf(quizIndex + 1, allQuizzes.length)}
                  </span>
                  <span className="text-zinc-400">
                    {s.scoreLabel(quizScore, allQuizzes.length)}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-white sm:text-xl">
                  {allQuizzes[quizIndex].question}
                </h2>

                <div className="mt-5 space-y-2.5">
                  {allQuizzes[quizIndex].options.map((opt, idx) => {
                    const chosen = selectedOption === idx;
                    const isCorrect = idx === allQuizzes[quizIndex].correctIndex;
                    const answered = selectedOption !== null;
                    let cls =
                      "border-zinc-800 bg-zinc-950/70 text-zinc-200 hover:border-zinc-700";
                    if (answered) {
                      if (isCorrect) {
                        cls =
                          "border-emerald-500/60 bg-emerald-500/15 text-emerald-200";
                      } else if (chosen) {
                        cls = "border-red-500/60 bg-red-500/15 text-red-200";
                      } else {
                        cls = "border-zinc-800/50 bg-zinc-950/40 text-zinc-500";
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectQuizOption(idx)}
                        className={`w-full rounded-xl border p-4 text-left text-sm font-medium transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-300">
                      {allQuizzes[quizIndex].explanation}
                    </div>
                    <button
                      type="button"
                      onClick={handleNextQuiz}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] py-3 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                    >
                      <span>
                        {quizIndex + 1 < allQuizzes.length
                          ? s.nextQuestion
                          : s.seeResults}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-6 text-center sm:p-8">
                {quizScore === allQuizzes.length ? (
                  <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
                ) : (
                  <AlertTriangle className="mx-auto h-14 w-14 text-amber-400" />
                )}
                <h2 className="mt-4 text-2xl font-extrabold text-white">
                  {quizScore === allQuizzes.length
                    ? s.passedHeading
                    : s.almostThereHeading}
                </h2>
                <p className="mt-2 text-sm text-zinc-300">
                  {s.resultScore(quizScore, allQuizzes.length)}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {quizScore === allQuizzes.length
                    ? s.passedDesc
                    : s.failDesc(allQuizzes.length)}
                </p>

                {newlyUnlockedBadges.length > 0 && (
                  <div className="mt-5 rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-4">
                    <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#D4AF37]">
                      <Award className="h-5 w-5" />
                      <span>
                        {language === "hi"
                          ? "बैज अनलॉक हुआ!"
                          : "Badge Unlocked!"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-200">
                      {newlyUnlockedBadges.join(", ")}
                    </p>
                  </div>
                )}

                {needsSignInToSave && quizScore === allQuizzes.length && (
                  <div className="mt-5 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4">
                    <p className="text-xs font-semibold text-zinc-200">
                      {language === "hi"
                        ? "अपना बैज और प्रगति सहेजने के लिए साइन इन करें।"
                        : "Sign in to save this completion and unlock your badge across devices."}
                    </p>
                    <button
                      type="button"
                      disabled={savingProgress}
                      onClick={async () => {
                        await loginWithGoogle();
                        await saveCompletionToBackend(
                          quizScore,
                          allQuizzes.length
                        );
                      }}
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>
                        {language === "hi"
                          ? "Google से साइन इन करें"
                          : "Sign in to Save Badge"}
                      </span>
                    </button>
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startQuiz}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/10 px-5 py-2.5 text-sm font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{s.retakeTest}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("steps")}
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:text-white"
                  >
                    <span>{s.reviewSteps}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("detail")}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                  >
                    <span>{s.done}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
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

export default function AwarenessGuidePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] p-8 text-center text-sm text-zinc-400">
          Loading...
        </div>
      }
    >
      <AwarenessGuideInner />
    </Suspense>
  );
}

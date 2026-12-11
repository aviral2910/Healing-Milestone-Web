"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { auth } from "@/lib/firebase";
import {
  getCachedBundle,
  getCachedScience,
  getCachedScienceQuizzes,
  syncAwarenessIfNeeded,
  type AwarenessContentBundle,
} from "./awarenessSync";
import type { AwarenessLanguage, ScienceDepth } from "./types";

const API_BASE = "https://healing-milestones-api.onrender.com/api/awareness";
const KEY_LANG = "hm_awareness_language";
const KEY_DEPTH = "hm_awareness_science_depth";
const KEY_SOS_NUM = "hm_awareness_emergency_number";
const KEY_SOS_REGION = "hm_awareness_emergency_region";

function detectLocaleDefault(): { number: string; code: string } {
  if (typeof navigator === "undefined") return { number: "112", code: "IN / EU" };
  const lang = navigator.language || "";
  const country = lang.split("-")[1]?.toUpperCase();
  if (country === "US" || country === "CA") return { number: "911", code: "US / CA" };
  if (country === "GB" || country === "UK") return { number: "999", code: "UK" };
  if (country === "AU") return { number: "000", code: "AU" };
  return { number: "112", code: "IN / EU" };
}

export function useAwarenessState() {
  const { user } = useAuth();
  const [language, setLanguageState] = useState<AwarenessLanguage>("en");
  const [scienceDepth, setScienceDepthState] = useState<ScienceDepth>("simple");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [emergencyNumber, setEmergencyNumber] = useState("112");
  const [emergencyRegionCode, setEmergencyRegionCode] = useState("IN / EU");

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(KEY_LANG);
      if (savedLang === "hi" || savedLang === "en") setLanguageState(savedLang);

      const savedDepth = localStorage.getItem(KEY_DEPTH);
      if (savedDepth === "clinical" || savedDepth === "simple") {
        setScienceDepthState(savedDepth);
      }

      const def = detectLocaleDefault();
      setEmergencyNumber(localStorage.getItem(KEY_SOS_NUM) || def.number);
      setEmergencyRegionCode(localStorage.getItem(KEY_SOS_REGION) || def.code);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  // Load & sync backend progress for signed-in user
  useEffect(() => {
    if (!user) {
      setCompletedIds([]);
      return;
    }

    const cacheKey = `hm_awareness_completed_${user.uid}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      } else {
        setCompletedIds([]);
      }
    } catch {
      setCompletedIds([]);
    }

    let cancelled = false;
    user
      .getIdToken()
      .then((token) =>
        fetch(`${API_BASE}/progress`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.completedGuideIds)) {
          setCompletedIds(data.completedGuideIds);
          try {
            localStorage.setItem(
              cacheKey,
              JSON.stringify(data.completedGuideIds)
            );
          } catch {}
        }
      })
      .catch(() => {
        // Offline: keep using cached user progress
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setLanguage = useCallback((lang: AwarenessLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(KEY_LANG, lang);
    } catch {}
  }, []);

  const setScienceDepth = useCallback((depth: ScienceDepth) => {
    setScienceDepthState(depth);
    try {
      localStorage.setItem(KEY_DEPTH, depth);
    } catch {}
  }, []);

  const setEmergencyRegion = useCallback((number: string, code: string) => {
    setEmergencyNumber(number);
    setEmergencyRegionCode(code);
    try {
      localStorage.setItem(KEY_SOS_NUM, number);
      localStorage.setItem(KEY_SOS_REGION, code);
    } catch {}
  }, []);

  const markGuideCompleted = useCallback(
    async (
      guideId: string,
      score: number,
      totalQuestions: number
    ): Promise<{ saved: boolean; completedGuideIds: string[] }> => {
      const currentUser = user ?? auth.currentUser;
      if (!currentUser) {
        return { saved: false, completedGuideIds: completedIds };
      }
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(`${API_BASE}/progress/complete`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ guideId, score, totalQuestions }),
        });
        if (!res.ok) {
          return { saved: false, completedGuideIds: completedIds };
        }
        const data = await res.json();
        const nextIds = Array.isArray(data?.completedGuideIds)
          ? (data.completedGuideIds as string[])
          : [...new Set([...completedIds, guideId])];
        setCompletedIds(nextIds);
        try {
          localStorage.setItem(
            `hm_awareness_completed_${currentUser.uid}`,
            JSON.stringify(nextIds)
          );
        } catch {}
        return { saved: true, completedGuideIds: nextIds };
      } catch {
        return { saved: false, completedGuideIds: completedIds };
      }
    },
    [user, completedIds]
  );

  return {
    user,
    language,
    setLanguage,
    scienceDepth,
    setScienceDepth,
    completedIds,
    markGuideCompleted,
    emergencyNumber,
    emergencyRegionCode,
    setEmergencyRegion,
  };
}

export function useAwarenessContent(language: AwarenessLanguage) {
  const [bundle, setBundle] = useState<AwarenessContentBundle>(() =>
    getCachedBundle(language)
  );
  const [justUpdatedVersion, setJustUpdatedVersion] = useState<number | null>(
    null
  );

  useEffect(() => {
    setBundle(getCachedBundle(language));
  }, [language]);

  useEffect(() => {
    let active = true;
    syncAwarenessIfNeeded(false).then((res) => {
      if (!active || !res.updated) return;
      setBundle(getCachedBundle(language));
      setJustUpdatedVersion(res.version);
    });
    return () => {
      active = false;
    };
  }, [language]);

  const getGuideById = useCallback(
    (id: string) => bundle.guides.find((g) => g.id === id),
    [bundle.guides]
  );

  const getScience = useCallback(
    (guideId: string, depth: ScienceDepth) =>
      getCachedScience(bundle, guideId, depth),
    [bundle]
  );

  const getScienceQuizzesForGuide = useCallback(
    (guideId: string) => getCachedScienceQuizzes(bundle, guideId),
    [bundle]
  );

  return {
    guides: bundle.guides,
    contentVersion: bundle.version,
    justUpdatedVersion,
    dismissUpdateNotice: () => setJustUpdatedVersion(null),
    getGuideById,
    getScience,
    getScienceQuizzes: getScienceQuizzesForGuide,
  };
}

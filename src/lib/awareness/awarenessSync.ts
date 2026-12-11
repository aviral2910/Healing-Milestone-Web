"use client";

import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { EMERGENCY_GUIDES_EN } from "./guidesEn";
import { EMERGENCY_GUIDES_HI } from "./guidesHi";
import {
  getEmergencyScience as getBundledScience,
} from "./scienceData";
import {
  getScienceQuizzes as getBundledScienceQuizzes,
} from "./scienceQuizzes";
import type {
  AwarenessLanguage,
  EmergencyGuide,
  EmergencyQuizQuestion,
  EmergencyScienceInfo,
  ScienceDepth,
} from "./types";

export interface AwarenessContentBundle {
  version: number;
  language: AwarenessLanguage;
  guides: EmergencyGuide[];
  scienceSimple: Record<string, EmergencyScienceInfo>;
  scienceClinical: Record<string, EmergencyScienceInfo>;
  scienceQuizzes: Record<string, EmergencyQuizQuestion[]>;
}

const KEY_VERSION = "hm_awareness_cache_version";
const KEY_LAST_CHECK = "hm_awareness_last_check_ms";
const KEY_BUNDLE_EN = "hm_awareness_cache_en";
const KEY_BUNDLE_HI = "hm_awareness_cache_hi";
const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const BUNDLED_VERSION = 1;

function buildBundledBundle(language: AwarenessLanguage): AwarenessContentBundle {
  const guides = language === "hi" ? EMERGENCY_GUIDES_HI : EMERGENCY_GUIDES_EN;
  const scienceSimple: Record<string, EmergencyScienceInfo> = {};
  const scienceClinical: Record<string, EmergencyScienceInfo> = {};
  const scienceQuizzes: Record<string, EmergencyQuizQuestion[]> = {};

  for (const g of guides) {
    const simple = getBundledScience(g.id, language, "simple");
    if (simple) scienceSimple[g.id] = simple;
    const clinical = getBundledScience(g.id, language, "clinical");
    if (clinical) scienceClinical[g.id] = clinical;
    const quizzes = getBundledScienceQuizzes(g.id, language);
    if (quizzes.length > 0) scienceQuizzes[g.id] = quizzes;
  }

  return {
    version: BUNDLED_VERSION,
    language,
    guides,
    scienceSimple,
    scienceClinical,
    scienceQuizzes,
  };
}

function isValidBundle(data: unknown): data is AwarenessContentBundle {
  if (!data || typeof data !== "object") return false;
  const b = data as Partial<AwarenessContentBundle>;
  return (
    typeof b.version === "number" &&
    Array.isArray(b.guides) &&
    b.guides.length > 0 &&
    typeof b.scienceSimple === "object" &&
    typeof b.scienceClinical === "object" &&
    typeof b.scienceQuizzes === "object"
  );
}

export function getCachedBundle(
  language: AwarenessLanguage
): AwarenessContentBundle {
  const fallback = buildBundledBundle(language);
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(
      language === "hi" ? KEY_BUNDLE_HI : KEY_BUNDLE_EN
    );
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (isValidBundle(parsed) && parsed.version >= BUNDLED_VERSION) {
      return parsed;
    }
  } catch {
    // Ignore corrupt cache and use bundled fallback
  }
  return fallback;
}

export function getCachedScience(
  bundle: AwarenessContentBundle,
  guideId: string,
  depth: ScienceDepth
): EmergencyScienceInfo | undefined {
  const map = depth === "clinical" ? bundle.scienceClinical : bundle.scienceSimple;
  return map[guideId] ?? getBundledScience(guideId, bundle.language, depth);
}

export function getCachedScienceQuizzes(
  bundle: AwarenessContentBundle,
  guideId: string
): EmergencyQuizQuestion[] {
  return (
    bundle.scienceQuizzes[guideId] ??
    getBundledScienceQuizzes(guideId, bundle.language)
  );
}

export async function syncAwarenessIfNeeded(
  force = false
): Promise<{ updated: boolean; version: number }> {
  if (typeof window === "undefined") {
    return { updated: false, version: BUNDLED_VERSION };
  }

  let cachedVersion = BUNDLED_VERSION;
  try {
    const storedVer = Number(localStorage.getItem(KEY_VERSION) || "0");
    if (storedVer > cachedVersion) cachedVersion = storedVer;

    if (!force) {
      const lastCheck = Number(localStorage.getItem(KEY_LAST_CHECK) || "0");
      if (Date.now() - lastCheck < SYNC_INTERVAL_MS) {
        return { updated: false, version: cachedVersion };
      }
    }
    localStorage.setItem(KEY_LAST_CHECK, String(Date.now()));
  } catch {
    return { updated: false, version: cachedVersion };
  }

  try {
    const manifestSnap = await getDoc(doc(db, "awareness_meta", "manifest"));
    if (!manifestSnap.exists()) {
      return { updated: false, version: cachedVersion };
    }

    const remoteVersion = Number(manifestSnap.data()?.version || 0);
    if (!remoteVersion || remoteVersion <= cachedVersion) {
      return { updated: false, version: cachedVersion };
    }

    const [enSnap, hiSnap] = await Promise.all([
      getDoc(doc(db, "awareness_content", "en")),
      getDoc(doc(db, "awareness_content", "hi")),
    ]);

    const enData = enSnap.exists() ? enSnap.data() : null;
    const hiData = hiSnap.exists() ? hiSnap.data() : null;

    if (!isValidBundle(enData) || !isValidBundle(hiData)) {
      return { updated: false, version: cachedVersion };
    }

    localStorage.setItem(KEY_BUNDLE_EN, JSON.stringify(enData));
    localStorage.setItem(KEY_BUNDLE_HI, JSON.stringify(hiData));
    localStorage.setItem(KEY_VERSION, String(remoteVersion));

    return { updated: true, version: remoteVersion };
  } catch {
    // Offline or Firestore unavailable: keep using local cache / bundled fallback
    return { updated: false, version: cachedVersion };
  }
}

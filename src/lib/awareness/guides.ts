import type { AwarenessLanguage, EmergencyGuide } from "./types";
import { EMERGENCY_GUIDES_EN } from "./guidesEn";
import { EMERGENCY_GUIDES_HI } from "./guidesHi";

export function getEmergencyGuides(language: AwarenessLanguage): EmergencyGuide[] {
  return language === "hi" ? EMERGENCY_GUIDES_HI : EMERGENCY_GUIDES_EN;
}

export function getEmergencyGuideById(
  id: string,
  language: AwarenessLanguage
): EmergencyGuide | undefined {
  return getEmergencyGuides(language).find((g) => g.id === id);
}

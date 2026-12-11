import type { AwarenessLanguage, EmergencyRegionOption } from "./types";

export interface ReadinessBadge {
  id: string;
  guideIds: string[];
  titleEn: string;
  titleHi: string;
}

export const READINESS_BADGES: ReadinessBadge[] = [
  {
    id: "heart_saver",
    guideIds: ["cpr_adult", "heart_attack_signs"],
    titleEn: "Heart Saver",
    titleHi: "हृदय रक्षक",
  },
  {
    id: "airway_guardian",
    guideIds: ["choking_adult", "infant_choking_cpr", "asthma_attack"],
    titleEn: "Airway Guardian",
    titleHi: "श्वसन रक्षक",
  },
  {
    id: "trauma_ready",
    guideIds: ["severe_bleeding", "burns_scalds", "snake_bite", "spinal_injury"],
    titleEn: "Trauma Ready",
    titleHi: "चोट एवं आघात",
  },
  {
    id: "rapid_responder",
    guideIds: [
      "stroke_fast",
      "seizures_fainting",
      "anaphylaxis",
      "diabetic_hypoglycemia",
    ],
    titleEn: "Rapid Responder",
    titleHi: "त्वरित सहायक",
  },
];

export function getReadinessTier(
  completed: number,
  total: number,
  lang: AwarenessLanguage
): string {
  const isHi = lang === "hi";
  if (total > 0 && completed >= total) {
    return isHi ? "कम्युनिटी रिस्पॉन्डर" : "Community Responder";
  }
  if (completed >= 9) {
    return isHi ? "प्राथमिक चिकित्सा तैयार" : "First-Aid Ready";
  }
  if (completed >= 4) {
    return isHi ? "सजग मददगार" : "Prepared Bystander";
  }
  return isHi ? "शुरुआती स्तर" : "Getting Started";
}

export const EMERGENCY_REGIONS: EmergencyRegionOption[] = [
  { region: "India / EU (Unified)", code: "IN / EU", number: "112" },
  { region: "India (Ambulance)", code: "IN", number: "108" },
  { region: "United States & Canada", code: "US / CA", number: "911" },
  { region: "United Kingdom", code: "UK", number: "999" },
  { region: "Australia", code: "AU", number: "000" },
];

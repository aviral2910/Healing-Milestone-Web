export type AwarenessLanguage = "en" | "hi";
export type ScienceDepth = "simple" | "clinical";

export type EmergencyCategory =
  | "cardiac"
  | "breathing"
  | "bleeding"
  | "neurological"
  | "burns"
  | "allergy";

export interface EmergencyStep {
  stepNumber: number;
  title: string;
  instruction: string;
  voicePrompt: string;
  criticalNote?: string;
}

export interface EmergencyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EmergencyGuide {
  id: string;
  title: string;
  subtitle: string;
  category: EmergencyCategory;
  isCritical?: boolean;
  hasMetronome?: boolean;
  estimatedReadMinutes?: number;
  whenToCallEmergency: string;
  steps: EmergencyStep[];
  doNots: string[];
  quizzes: EmergencyQuizQuestion[];
}

export interface EmergencyScienceFact {
  action: string;
  reason: string;
}

export interface EmergencyScienceInfo {
  bodyMechanism: string;
  facts: EmergencyScienceFact[];
  mythBuster: string;
  reference: string;
}

export interface EmergencyRegionOption {
  region: string;
  code: string;
  number: string;
}

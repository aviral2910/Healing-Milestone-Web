"use client";

import {
  Brain,
  Droplets,
  Flame,
  HeartPulse,
  ShieldAlert,
  Wind,
} from "lucide-react";
import type { EmergencyCategory } from "@/lib/awareness/types";

export function getCategoryColor(category: EmergencyCategory): string {
  switch (category) {
    case "cardiac":
      return "#F43F5E";
    case "breathing":
      return "#38BDF8";
    case "bleeding":
      return "#EF4444";
    case "neurological":
      return "#A855F7";
    case "burns":
      return "#F97316";
    case "allergy":
      return "#F59E0B";
  }
}

export function getCategoryLabel(
  category: EmergencyCategory,
  language: "en" | "hi"
): string {
  if (language === "hi") {
    switch (category) {
      case "cardiac":
        return "हृदय";
      case "breathing":
        return "साँस";
      case "bleeding":
        return "रक्तस्राव";
      case "neurological":
        return "न्यूरो";
      case "burns":
        return "जलन/गर्मी";
      case "allergy":
        return "एलर्जी/विष";
    }
  }
  switch (category) {
    case "cardiac":
      return "CARDIAC";
    case "breathing":
      return "BREATHING";
    case "bleeding":
      return "BLEEDING";
    case "neurological":
      return "NEURO";
    case "burns":
      return "BURNS & HEAT";
    case "allergy":
      return "ALLERGY & TOXIN";
  }
}

export function CategoryIcon({
  category,
  className = "w-5 h-5",
}: {
  category: EmergencyCategory;
  className?: string;
}) {
  const color = getCategoryColor(category);
  const style = { color };
  switch (category) {
    case "cardiac":
      return <HeartPulse className={className} style={style} />;
    case "breathing":
      return <Wind className={className} style={style} />;
    case "bleeding":
      return <Droplets className={className} style={style} />;
    case "neurological":
      return <Brain className={className} style={style} />;
    case "burns":
      return <Flame className={className} style={style} />;
    case "allergy":
      return <ShieldAlert className={className} style={style} />;
  }
}

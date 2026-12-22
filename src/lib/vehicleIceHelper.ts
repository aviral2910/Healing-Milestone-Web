export interface IceSuggestion {
  key: string;
  sourceKind: "saved_ice" | "other_vehicle";
  badgeLabel: string;
  contactName: string;
  contactPhone: string;
  bloodGroup: string;
}

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
] as const;

export function normalizePhoneTail(raw?: string | null): string {
  const digits = (raw || "").replace(/\D+/g, "");
  if (!digits) return "";
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function arePhoneNumbersSame(
  contactPhone?: string | null,
  icePhone?: string | null
): boolean {
  const a = normalizePhoneTail(contactPhone);
  const b = normalizePhoneTail(icePhone);
  return Boolean(a && b && a === b);
}

/**
 * Collect unique, valid Emergency (ICE) contact suggestions from:
 * 1. Saved ICE contacts on other vehicles in this account.
 * 2. Other vehicles' driver/WhatsApp numbers (e.g. "Dad's Car", "Garud")
 *    — automatically excluding any number that matches `currentDriverPhone`.
 */
export function collectIceSuggestions(
  tags: Array<{
    tagCode?: string | null;
    vehicleNumber?: string | null;
    vehicleLabel?: string | null;
    whatsappNumber?: string | null;
    iceBloodGroup?: string | null;
    iceContactName?: string | null;
    iceContactPhone?: string | null;
  }>,
  currentDriverPhone?: string | null,
  excludeTagCode?: string | null
): IceSuggestion[] {
  const seenTails = new Set<string>();
  const currentTail = normalizePhoneTail(currentDriverPhone);
  if (currentTail) seenTails.add(currentTail);

  const suggestions: IceSuggestion[] = [];

  // 1. Saved ICE contacts from other vehicles first
  for (const t of tags) {
    if (excludeTagCode && t.tagCode === excludeTagCode) continue;
    const phone = (t.iceContactPhone || "").trim();
    const tail = normalizePhoneTail(phone);
    if (!tail || seenTails.has(tail)) continue;
    seenTails.add(tail);
    const name = (t.iceContactName || "").trim();
    const source = (t.vehicleLabel || t.vehicleNumber || "").trim();
    suggestions.push({
      key: `ice-${tail}`,
      sourceKind: "saved_ice",
      badgeLabel: source ? `Saved ICE (${source})` : "Saved ICE",
      contactName: name || "Family Contact",
      contactPhone: phone,
      bloodGroup: (t.iceBloodGroup || "").trim(),
    });
  }

  // 2. Other vehicles' driver contact numbers (e.g. Dad's Car, Garud)
  for (const t of tags) {
    if (excludeTagCode && t.tagCode === excludeTagCode) continue;
    const phone = (t.whatsappNumber || "").trim();
    const tail = normalizePhoneTail(phone);
    if (!tail || seenTails.has(tail)) continue;
    seenTails.add(tail);
    const label =
      (t.vehicleLabel || "").trim() ||
      (t.vehicleNumber || "").trim() ||
      "Other Vehicle";
    suggestions.push({
      key: `veh-${tail}`,
      sourceKind: "other_vehicle",
      badgeLabel: label,
      contactName: label,
      contactPhone: phone,
      bloodGroup: "",
    });
  }

  return suggestions;
}

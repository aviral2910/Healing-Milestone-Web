export interface SavedIceContact {
  bloodGroup: string;
  contactName: string;
  contactPhone: string;
  sourceLabel?: string;
}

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

export function findSavedIceFromTags(
  tags: Array<{
    vehicleNumber?: string | null;
    vehicleLabel?: string | null;
    tagCode?: string | null;
    iceBloodGroup?: string | null;
    iceContactName?: string | null;
    iceContactPhone?: string | null;
  }>,
  excludeTagCode?: string | null
): SavedIceContact | null {
  for (const t of tags) {
    if (excludeTagCode && t.tagCode === excludeTagCode) continue;
    const phone = (t.iceContactPhone || "").trim();
    const name = (t.iceContactName || "").trim();
    const blood = (t.iceBloodGroup || "").trim();
    if (phone) {
      return {
        bloodGroup: blood,
        contactName: name,
        contactPhone: phone,
        sourceLabel: t.vehicleNumber || t.vehicleLabel || t.tagCode || undefined,
      };
    }
  }
  return null;
}

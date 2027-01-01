export const SUPPORT_WHATSAPP_DIGITS = "917080125886";
export const SUPPORT_WHATSAPP_DISPLAY = "+91 70801 25886";
export const SUPPORT_CALL_DIGITS = "+919194039119";
export const SUPPORT_CALL_DISPLAY = "+91 91940 39119";
export const SUPPORT_EMAIL = "admin@healingmilestones.in";
export const SUPPORT_HOURS = "Mon–Sat, 10:00 AM – 7:00 PM IST";
export const SUPPORT_OPERATOR = "GenesisApps (Healing Milestones)";

export function buildSupportCallUrl(): string {
  return `tel:${SUPPORT_CALL_DIGITS}`;
}

export function buildSupportWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${SUPPORT_WHATSAPP_DIGITS}`;
  const trimmed = (message || "").trim();
  if (!trimmed) return base;
  return `${base}?text=${encodeURIComponent(trimmed)}`;
}

export function buildSupportMailtoUrl(subject?: string, body?: string): string {
  const parts: string[] = [];
  if (subject) parts.push(`subject=${encodeURIComponent(subject)}`);
  if (body) parts.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${SUPPORT_EMAIL}${parts.length ? `?${parts.join("&")}` : ""}`;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import {
  arePhoneNumbersSame,
  findSavedIceFromTags,
  type SavedIceContact,
} from "@/lib/vehicleIceHelper";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const VEHICLE_NUMBER_RE =
  /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

function normalizeVehicleNumber(raw: string) {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

export default function NewVehicleTagPage() {
  const router = useRouter();
  const { user, loading: authLoading, loginWithGoogle } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [hasPrivacyShield, setHasPrivacyShield] = useState(false);
  const [slotUsage, setSlotUsage] = useState<{
    used: number;
    max: number;
    hasReusable: boolean;
  } | null>(null);
  const [vehicleQrCounts, setVehicleQrCounts] = useState<
    Record<string, number>
  >({});
  const [showIce, setShowIce] = useState(true);
  const [iceBloodGroup, setIceBloodGroup] = useState("");
  const [iceContactName, setIceContactName] = useState("");
  const [iceContactPhone, setIceContactPhone] = useState("");
  const [savedIce, setSavedIce] = useState<SavedIceContact | null>(null);

  const normalizedNum = normalizeVehicleNumber(vehicleNumber);
  const isVehicleNumberValid = VEHICLE_NUMBER_RE.test(normalizedNum);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const token = await user.getIdToken();
        const [planRes, mineRes] = await Promise.all([
          fetch(`${API_BASE}/privacy-plan`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE}/mine`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (planRes.ok && active) {
          const data = await planRes.json();
          const isActive = Boolean(data?.isActive);
          setHasPrivacyShield(isActive);
          setPrivacyMode(isActive);
          let hasReusable = false;
          const counts: Record<string, number> = {};
          if (mineRes.ok) {
            const mineData = await mineRes.json();
            const list = Array.isArray(mineData?.tags) ? mineData.tags : [];
            hasReusable = list.some(
              (t: { isAssigned?: boolean; vehicleNumber?: string | null }) =>
                t.isAssigned === false || !t.vehicleNumber
            );
            for (const t of list as { vehicleNumber?: string | null }[]) {
              const v = (t.vehicleNumber || "").toUpperCase();
              if (v) counts[v] = (counts[v] || 0) + 1;
            }
            setSavedIce(findSavedIceFromTags(list));
          }
          setVehicleQrCounts(counts);
          setSlotUsage({
            used: Number(data?.usedQrSlots ?? 0),
            max: Number(data?.maxQrSlots ?? 2),
            hasReusable,
          });
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleCreate = async () => {
    if (!user || !isVehicleNumberValid) return;
    if ((vehicleQrCounts[normalizedNum] || 0) >= 2) {
      setError(
        `${normalizedNum} already has 2 QR tags (max 2 per vehicle). Unlink 1 on My Vehicle Tags first.`
      );
      return;
    }
    if (showIce && arePhoneNumbersSame(whatsappNumber, iceContactPhone)) {
      setError(
        "Emergency (ICE) contact number cannot be the same as your vehicle contact number. Please use a family member or friend's number."
      );
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleNumber: normalizedNum,
          vehicleLabel: vehicleLabel.trim() || undefined,
          whatsappNumber: whatsappNumber.trim() || undefined,
          showPhone: !privacyMode,
          showIce,
          iceBloodGroup: iceBloodGroup.trim() || undefined,
          iceContactName: iceContactName.trim() || undefined,
          iceContactPhone: iceContactPhone.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not create tag.");
      }
      router.push("/tag");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create tag.");
      setCreating(false);
    }
  };

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-xl px-5 py-7 sm:px-6">
        <Link
          href="/tag"
          className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Vehicle Tags</span>
        </Link>

        {authLoading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
          </div>
        ) : !user ? (
          <div className="mt-8 rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/80 p-8 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-[#D4AF37]" />
            <h1 className="mt-4 text-xl font-extrabold text-white">
              Sign in to Generate a Vehicle Tag
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Your tags and private driver alerts are synced to your account.
            </p>
            <button
              type="button"
              onClick={() => loginWithGoogle()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : slotUsage &&
          slotUsage.used >= slotUsage.max &&
          !slotUsage.hasReusable ? (
          <div className="mt-8 rounded-3xl border border-[rgba(212,175,55,0.35)] bg-zinc-900/85 p-8 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-[#D4AF37]" />
            <h1 className="mt-4 text-xl font-extrabold text-white">
              All Vehicle Slots Used ({slotUsage.used} / {slotUsage.max})
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-300">
              You&apos;ve used all {slotUsage.max} Vehicle Slots on your
              account (each vehicle allows up to 2 QRs). Add +2 Vehicle Slots for
              ₹49 (or +5 for ₹99), or unlock a Privacy Shield pack for more
              vehicle slots + masked calls.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/tag?addSlots=1"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
              >
                <span>+ Add Vehicle Slots (from ₹49)</span>
              </Link>
              <Link
                href="/tag?upgrade=1"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:border-[#D4AF37]/60"
              >
                <span>View Privacy Shield Packs</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-6 sm:p-8">
            <span className="text-[11px] font-extrabold tracking-widest text-[#D4AF37] uppercase">
              Step {step} of 3
            </span>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={`h-1.5 rounded-full transition-all ${
                    n <= step ? "bg-[#D4AF37]" : "bg-zinc-800"
                  }`}
                />
              ))}
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            {step === 1 && (
              <div className="mt-6 space-y-4">
                <h1 className="text-2xl font-extrabold text-white">
                  Enter Vehicle Details
                </h1>
                <p className="text-xs text-zinc-400">
                  Vehicle registration number is required. You can also add an
                  optional nickname (shown on scan).
                </p>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    Vehicle Number *
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={vehicleNumber}
                    onChange={(e) =>
                      setVehicleNumber(e.target.value.toUpperCase())
                    }
                    placeholder="e.g. KA01AB1234 or 22BH1234AA"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-sm uppercase text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                  {vehicleNumber.trim().length > 0 && !isVehicleNumberValid && (
                    <span className="mt-1 block text-[11px] text-amber-400">
                      Enter a valid plate format (e.g. KA01AB1234 or 22BH1234AA).
                    </span>
                  )}
                </label>

                <div>
                  <span className="text-xs font-semibold text-zinc-300">
                    Who drives this? (Quick label for family vehicles)
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      "My Car",
                      "My Bike",
                      "Dad's Car",
                      "Mom / Wife's Scooter",
                      "Family Vehicle",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setVehicleLabel(preset)}
                        className={`rounded-full border px-3.5 py-1.5 text-[11px] font-extrabold transition ${
                          vehicleLabel === preset
                            ? "border-[#F3D878] bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] text-zinc-950 shadow-[0_0_14px_rgba(212,175,55,0.35)]"
                            : "border-[#D4AF37]/30 bg-gradient-to-r from-[#D4AF37]/12 via-[#F3D878]/8 to-[#D4AF37]/12 text-[#F5DC84] hover:border-[#D4AF37]/60 hover:from-[#D4AF37]/20 hover:to-[#D4AF37]/20"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    Vehicle Nickname (Optional)
                  </span>
                  <input
                    type="text"
                    value={vehicleLabel}
                    onChange={(e) => setVehicleLabel(e.target.value)}
                    placeholder="e.g. White Swift or Dad's Brezza"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={!isVehicleNumberValid}
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-4">
                <h1 className="text-2xl font-extrabold text-white">
                  Where should we send alerts?
                </h1>
                <p className="text-xs text-zinc-400">
                  Enter the driver&apos;s WhatsApp / phone number — can be your
                  parent&apos;s, spouse&apos;s, or your own (kept hidden with
                  Privacy Shield).
                </p>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    WhatsApp / Phone Number *
                  </span>
                  <input
                    type="tel"
                    autoFocus
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                {whatsappNumber.trim().length > 0 &&
                  whatsappNumber.replace(/\D/g, "").length < 10 && (
                    <p className="text-[11px] text-amber-300">
                      Enter at least 10 digits for a valid phone number.
                    </p>
                  )}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={whatsappNumber.replace(/\D/g, "").length < 10}
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 space-y-4">
                <h1 className="text-2xl font-extrabold text-white">
                  Choose Your Privacy Mode
                </h1>
                <p className="text-xs text-zinc-400">
                  You can toggle Privacy Shield ON or OFF anytime from your
                  dashboard.
                </p>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-white">
                        Privacy Shield (Hide Phone Number)
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {privacyMode
                          ? "ON — Your phone number stays 100% hidden. Scanners reach you via masked calls & private alerts."
                          : "OFF (Direct Mode • ₹0 Free) — Scanners see a direct Call & WhatsApp button with your number."}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={privacyMode}
                      onClick={() => {
                        if (!privacyMode && !hasPrivacyShield) {
                          setError(
                            "Privacy Shield requires a one-time pack (starting at ₹99). Save in Free Direct Mode first, then unlock Privacy Shield on your Dashboard."
                          );
                          return;
                        }
                        setError(null);
                        setPrivacyMode((prev) => !prev);
                      }}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                        privacyMode ? "bg-[#D4AF37]" : "bg-zinc-700"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                          privacyMode ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {!hasPrivacyShield && (
                    <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-[11px] text-zinc-200 space-y-1.5">
                      <p className="font-bold text-[#D4AF37]">
                        Want to hide your phone &amp; WhatsApp number? Unlock Privacy Shield (from ₹99 one-time)
                      </p>
                      <p className="text-zinc-300">
                        Hides your phone &amp; WhatsApp number on all your vehicle
                        QRs, enables 1 min masked browser calls, and sends
                        private WhatsApp &amp; App Push alerts.
                      </p>
                      <Link
                        href="/tag?upgrade=1"
                        className="inline-block font-bold text-[#D4AF37] underline"
                      >
                        View Privacy Shield Packs &rarr;
                      </Link>
                    </div>
                  )}
                </div>

                <div className="space-y-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-300">
                        <HeartPulse className="h-3.5 w-3.5" />
                        <span>In Case of Emergency (ICE) Contact</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Add a family member or friend&apos;s number —{" "}
                        <strong className="text-zinc-200">
                          do not enter your own vehicle contact number
                        </strong>
                        .
                      </p>
                    </div>
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-bold text-zinc-300">
                      <input
                        type="checkbox"
                        checked={showIce}
                        onChange={(e) => setShowIce(e.target.checked)}
                        className="accent-red-400"
                      />
                      <span>Show on scan</span>
                    </label>
                  </div>

                  {savedIce && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowIce(true);
                        setIceBloodGroup(savedIce.bloodGroup);
                        setIceContactName(savedIce.contactName);
                        setIceContactPhone(savedIce.contactPhone);
                      }}
                      className="inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-2 text-left text-[11px] font-bold text-[#F5DC84] hover:bg-[#D4AF37]/15"
                    >
                      <span className="truncate">
                        Use saved ICE: {savedIce.contactName || "Emergency"}{" "}
                        &bull; {savedIce.contactPhone}
                      </span>
                      <span className="shrink-0 underline">Apply</span>
                    </button>
                  )}

                  {showIce && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={iceBloodGroup}
                          onChange={(e) => setIceBloodGroup(e.target.value)}
                          placeholder="Blood (O+)"
                          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={iceContactName}
                          onChange={(e) => setIceContactName(e.target.value)}
                          placeholder="ICE Name (e.g. Dad)"
                          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
                        />
                        <input
                          type="tel"
                          value={iceContactPhone}
                          onChange={(e) => setIceContactPhone(e.target.value)}
                          placeholder="ICE Phone (different)"
                          className={`rounded-lg border bg-zinc-900 px-3 py-2 text-xs text-white ${
                            arePhoneNumbersSame(whatsappNumber, iceContactPhone)
                              ? "border-red-500"
                              : "border-zinc-800"
                          }`}
                        />
                      </div>
                      {arePhoneNumbersSame(whatsappNumber, iceContactPhone) && (
                        <p className="text-[11px] font-semibold text-red-400">
                          Emergency (ICE) number cannot be the same as your
                          vehicle contact number.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={creating}
                    onClick={handleCreate}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                  >
                    {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Generate Vehicle QR</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AwarenessShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  HeartPulse,
  Loader2,
  LogIn,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { PHONE_OTP_SIGN_IN_ENABLED, useAuth } from "@/contexts/AuthContext";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import {
  IceContactEditor,
  isIceConfigValid,
} from "@/components/tag/IceContactEditor";
import { SafeCallerContactCard } from "@/components/tag/SafeCallerContactCard";
import { DigitalPackInvoice } from "@/components/tag/DigitalPackInvoice";
import { TagCallHelpLine } from "@/components/tag/TagCallHelpLine";
import {
  arePhoneNumbersSame,
  collectIceSuggestions,
} from "@/lib/vehicleIceHelper";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const VEHICLE_NUMBER_RE =
  /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

function normalizeVehicleNumber(raw: string) {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function NewVehicleTagPage() {
  const router = useRouter();
  const { user, loading: authLoading, loginWithGoogle, openPhoneOtp } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [creating, setCreating] = useState(false);
  const [createdTag, setCreatedTag] = useState<{
    tagCode: string;
    vehicleNumber: string;
    vehicleLabel: string;
    showPhone: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [hasPrivacyShield, setHasPrivacyShield] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [privacyModalError, setPrivacyModalError] = useState<string | null>(
    null
  );
  const [purchasingPackKind, setPurchasingPackKind] = useState<string | null>(
    null
  );
  const [reviewingPackKind, setReviewingPackKind] = useState<string | null>(
    null
  );
  const [maskedCallerNumber, setMaskedCallerNumber] = useState<string | null>(
    null
  );
  const [callerVcardUrl, setCallerVcardUrl] = useState<string | null>(null);
  const [slotUsage, setSlotUsage] = useState<{
    used: number;
    max: number;
    hasReusable: boolean;
  } | null>(null);
  const [vehicleQrCounts, setVehicleQrCounts] = useState<
    Record<string, number>
  >({});
  const [showIce, setShowIce] = useState(true);
  const [iceContactName, setIceContactName] = useState("");
  const [iceContactPhone, setIceContactPhone] = useState("");
  const [allMineTags, setAllMineTags] = useState<
    Array<{
      tagCode?: string | null;
      vehicleNumber?: string | null;
      vehicleLabel?: string | null;
      whatsappNumber?: string | null;
      iceContactName?: string | null;
      iceContactPhone?: string | null;
    }>
  >([]);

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
          setMaskedCallerNumber(
            typeof data?.maskedCallerNumber === "string"
              ? data.maskedCallerNumber
              : null
          );
          setCallerVcardUrl(
            typeof data?.callerVcardUrl === "string"
              ? data.callerVcardUrl
              : null
          );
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
            setAllMineTags(list);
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

  const handleBuyPrivacyPack = async (orderKind: string) => {
    if (!user || purchasingPackKind) return;
    setPurchasingPackKind(orderKind);
    setPrivacyModalError(null);
    try {
      const token = await user.getIdToken();
      const createRes = await fetch(`${API_BASE}/orders/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderKind,
          sourceTagCode: createdTag?.tagCode || undefined,
        }),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        throw new Error(createData.detail || "Could not initiate payment.");
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error("Could not load Razorpay checkout SDK.");
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            open: () => void;
          };
        }
      ).Razorpay;

      let paymentSucceeded = false;
      const rzp = new RazorpayCtor({
        key: createData.razorpayKeyId,
        amount: createData.amountPaise,
        currency: createData.currency || "INR",
        name: "Healing Milestones",
        description: createData.label || "Privacy Shield",
        order_id: createData.razorpayOrderId,
        prefill: {
          name: user.displayName || undefined,
          email: user.email || undefined,
        },
        theme: { color: "#D4AF37" },
        modal: {
          ondismiss: () => {
            if (!paymentSucceeded) {
              setPurchasingPackKind(null);
            }
          },
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          paymentSucceeded = true;
          try {
            const freshToken = await user.getIdToken();
            const verifyRes = await fetch(`${API_BASE}/orders/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${freshToken}`,
              },
              body: JSON.stringify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              setPrivacyModalError(
                `${verifyData.detail || "Payment verification failed."} Payment Ref: ${resp.razorpay_payment_id}`
              );
              return;
            }
            setHasPrivacyShield(true);
            setPrivacyMode(true);
            setError(null);
            const resolvedCallerNum =
              verifyData?.privacyPlan?.maskedCallerNumber ||
              maskedCallerNumber ||
              null;
            const resolvedVcardUrl =
              verifyData?.privacyPlan?.callerVcardUrl || callerVcardUrl || null;
            if (resolvedCallerNum) setMaskedCallerNumber(resolvedCallerNum);
            if (resolvedVcardUrl) setCallerVcardUrl(resolvedVcardUrl);

            // If user already generated their QR on this page, enable Privacy Mode on it right away
            if (createdTag?.tagCode) {
              const patchRes = await fetch(
                `${API_BASE}/${encodeURIComponent(createdTag.tagCode)}`,
                {
                  method: "PATCH",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${freshToken}`,
                  },
                  body: JSON.stringify({ showPhone: false }),
                }
              );
              if (patchRes.ok) {
                setCreatedTag((prev) =>
                  prev ? { ...prev, showPhone: false } : prev
                );
              }
            }
            setReviewingPackKind(null);
            setPrivacyModalOpen(false);
          } catch {
            setPrivacyModalError(
              `Network error while verifying payment (Ref: ${resp.razorpay_payment_id}). Your plan will auto-confirm shortly.`
            );
          } finally {
            setPurchasingPackKind(null);
          }
        },
      });
      rzp.open();
    } catch (e) {
      setPrivacyModalError(
        e instanceof Error ? e.message : "Could not start payment."
      );
      setPurchasingPackKind(null);
    }
  };

  const handleCreate = async () => {
    if (!user || !isVehicleNumberValid) return;
    if ((vehicleQrCounts[normalizedNum] || 0) >= 2) {
      setError(
        `${normalizedNum} already has 2 QR tags (max 2 per vehicle). Unlink 1 on My Vehicle Tags first.`
      );
      return;
    }
    if (showIce && !iceContactName.trim()) {
      setError(
        "Please enter an emergency contact name (or turn off Emergency Contact)."
      );
      return;
    }
    if (showIce && iceContactPhone.replace(/\D/g, "").length < 10) {
      setError(
        "Please enter a valid 10-digit emergency phone number (or turn off Emergency Contact)."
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
          iceContactName: iceContactName.trim() || undefined,
          iceContactPhone: iceContactPhone.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Could not create tag.");
      }
      const data = await res.json().catch(() => ({}));
      const t = data?.tag;
      if (t?.tagCode) {
        setCreatedTag({
          tagCode: String(t.tagCode),
          vehicleNumber: String(t.vehicleNumber || normalizedNum),
          vehicleLabel: String(
            t.vehicleLabel || vehicleLabel.trim() || normalizedNum
          ),
          showPhone: t.showPhone !== undefined ? Boolean(t.showPhone) : !privacyMode,
        });
        setCreating(false);
        return;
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
            <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755] sm:w-auto"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign in with Google</span>
              </button>
              {PHONE_OTP_SIGN_IN_ENABLED && (
                <button
                  type="button"
                  onClick={() => openPhoneOtp()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-zinc-950 px-6 py-3 text-sm font-bold text-[#F5DC84] transition hover:border-[#D4AF37] hover:bg-zinc-900 sm:w-auto"
                >
                  <Phone className="h-4 w-4" />
                  <span>Sign in with Phone OTP</span>
                </button>
              )}
            </div>
            <TagCallHelpLine className="mt-5 border-t border-white/[0.06] pt-4" />
          </div>
        ) : createdTag ? (
          <div className="mt-6 rounded-3xl border border-emerald-500/35 bg-gradient-to-b from-zinc-900/95 to-zinc-950 p-6 sm:p-8">
            <div className="text-center">
              <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>VEHICLE QR IS LIVE</span>
              </div>
              <h1 className="mt-3 text-2xl font-black text-white">
                {createdTag.vehicleLabel} is Protected!
              </h1>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {createdTag.vehicleNumber} &bull; Tag {createdTag.tagCode}
              </p>

              {/* Live Scannable QR Preview */}
              <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-2xl border border-[#D4AF37]/40 bg-white p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.5)]">
                <QRCode
                  value={`https://healingmilestones.in/tag/${createdTag.tagCode}`}
                  size={156}
                  bgColor="#FFFFFF"
                  fgColor="#09090B"
                />
                <span className="mt-2 font-mono text-[10px] font-extrabold tracking-widest text-zinc-800">
                  {createdTag.tagCode}
                </span>
              </div>
            </div>

            {/* Clear "What Next?" Action Cards */}
            <div className="mt-6 space-y-2.5">
              <p className="text-[11px] font-extrabold tracking-widest text-[#D4AF37] uppercase">
                What would you like to do next?
              </p>

              {/* Step A: Download & Print Free */}
              <Link
                href={`/tag?printTag=${encodeURIComponent(createdTag.tagCode)}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5 transition hover:border-[#D4AF37]/50 hover:bg-zinc-900"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white">
                    <Download className="h-4.5 w-4.5 text-[#F5DC84]" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">
                      Download &amp; Print Free Today
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Save your windshield card &amp; print at home right away.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
              </Link>

              {/* Step B: Order Waterproof Physical Sticker */}
              <Link
                href="/tag?orderSticker=1"
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5 transition hover:border-[#D4AF37]/50 hover:bg-zinc-900"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F5DC84]">
                    <Package className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">
                      Order a Vinyl Sticker from Us (Delivered)
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                      Arrives ready to stick &mdash; scan on delivery to link or
                      replace this digital QR in 1 tap (no extra vehicle slot
                      used).
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#F5DC84]" />
              </Link>

              {/* Step C: Hide Phone Number (if still on Free mode) */}
              {!hasPrivacyShield ? (
                <button
                  type="button"
                  onClick={() => {
                    setPrivacyModalError(null);
                    setReviewingPackKind(null);
                    setPrivacyModalOpen(true);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-r from-[#D4AF37]/18 via-[#D4AF37]/8 to-zinc-950 p-3.5 text-left transition hover:border-[#D4AF37]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-zinc-950">
                      <Sparkles className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-extrabold text-white">
                          Hide My Phone Number (₹99 One-Time)
                        </p>
                        <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[9.5px] font-black text-[#F5DC84]">
                          Recommended
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-zinc-300">
                        Right now scanners see your real phone number. Unlock
                        Privacy Shield once to keep it hidden forever (up to 3
                        vehicles).
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#F5DC84]" />
                </button>
              ) : maskedCallerNumber ? (
                <SafeCallerContactCard
                  compact
                  callerNumber={maskedCallerNumber}
                  vcardUrl={callerVcardUrl}
                />
              ) : null}
            </div>

            <Link
              href="/tag"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <span>Go to My Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : slotUsage &&
          slotUsage.used >= slotUsage.max &&
          !slotUsage.hasReusable ? (
          <div className="mt-8 rounded-3xl border border-[rgba(212,175,55,0.35)] bg-zinc-900/85 p-8 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-[#D4AF37]" />
            <h1 className="mt-4 text-xl font-extrabold text-white">
              Vehicle Limit Reached ({slotUsage.used} of {slotUsage.max})
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-300">
              You&apos;ve registered all {slotUsage.max} vehicles included in
              your current plan (each vehicle supports up to 2 QRs). Add +2
              extra family vehicles for ₹49, or unlock a Privacy Shield pack for
              up to 8 vehicles + private masked calls.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/tag?addSlots=1"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
              >
                <span>+ Add Extra Vehicles (from ₹49)</span>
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
              Step {step} of 4
            </span>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((n) => (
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
                  Add Emergency (ICE) Contact
                </h1>
                <p className="text-xs text-zinc-400">
                  In an accident or urgent road emergency, passersby can reach a
                  family member in 1 tap. Fill in the details below (or switch
                  off to skip).
                </p>

                <IceContactEditor
                  showIce={showIce}
                  onToggleShowIce={setShowIce}
                  contactName={iceContactName}
                  onChangeContactName={setIceContactName}
                  contactPhone={iceContactPhone}
                  onChangeContactPhone={setIceContactPhone}
                  driverPhone={whatsappNumber}
                  suggestions={collectIceSuggestions(
                    allMineTags,
                    whatsappNumber
                  )}
                />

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
                    disabled={
                      !isIceConfigValid(
                        showIce,
                        iceContactName,
                        iceContactPhone,
                        whatsappNumber
                      )
                    }
                    onClick={() => {
                      setError(null);
                      setStep(4);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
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
                          : "OFF (Free Mode • ₹0) — Scanners see a direct Call & WhatsApp button with your real number."}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={privacyMode}
                      onClick={() => {
                        if (!privacyMode && !hasPrivacyShield) {
                          setError(null);
                          setPrivacyModalError(null);
                          setReviewingPackKind(null);
                          setPrivacyModalOpen(true);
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
                    <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-[11px] text-zinc-200 space-y-2">
                      <p className="font-bold text-[#D4AF37]">
                        Want to hide your phone &amp; WhatsApp number? Unlock Privacy Shield (from ₹99 one-time)
                      </p>
                      <p className="text-zinc-300">
                        Hides your phone &amp; WhatsApp number on all your vehicle
                        QRs, enables private masked calls, and sends private
                        WhatsApp &amp; App Push alerts.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setPrivacyModalError(null);
                          setReviewingPackKind(null);
                          setPrivacyModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 transition hover:brightness-110"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>View Privacy Shield Packs</span>
                      </button>
                    </div>
                  )}
                </div>

                {hasPrivacyShield && privacyMode && maskedCallerNumber && (
                  <SafeCallerContactCard
                    compact
                    callerNumber={maskedCallerNumber}
                    vcardUrl={callerVcardUrl}
                  />
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      creating ||
                      !isIceConfigValid(
                        showIce,
                        iceContactName,
                        iceContactPhone,
                        whatsappNumber
                      )
                    }
                    onClick={handleCreate}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                  >
                    {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Generate Vehicle QR</span>
                  </button>
                </div>
                <TagCallHelpLine
                  label="Stuck setting up?"
                  className="border-t border-white/[0.06] pt-3.5"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* In-Page Privacy Shield Plan & Checkout Modal (closing keeps user right on their current step!) */}
      {privacyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-t border-[#D4AF37]/30 bg-zinc-950 shadow-[0_24px_80px_-20px_rgba(212,175,55,0.22)] sm:max-h-[92vh] sm:rounded-3xl sm:border sm:border-[#D4AF37]/25">
            <div className="border-b border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/22 via-[#D4AF37]/10 to-zinc-950 px-4 pt-2.5 pb-3.5 sm:px-6 sm:py-4">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#D4AF37]/35 sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] ring-1 ring-[#D4AF37]/40 sm:h-10 sm:w-10 sm:rounded-2xl">
                    <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-black leading-tight tracking-tight text-white sm:text-lg">
                      Unlock Privacy Shield
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-300/85">
                      Digital privacy upgrade — hides your number on all your
                      QRs (print free or order stickers separately).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewingPackKind(null);
                    setPrivacyModalOpen(false);
                  }}
                  className="shrink-0 rounded-full bg-zinc-900/70 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white sm:p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-3.5 pt-3.5 pb-6 sm:p-5">
              {privacyModalError && (
                <p className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                  {privacyModalError}
                </p>
              )}

              {reviewingPackKind ? (
                <DigitalPackInvoice
                  packKind={reviewingPackKind}
                  isUpgrade={hasPrivacyShield}
                  loading={purchasingPackKind === reviewingPackKind}
                  onBack={() => {
                    setPrivacyModalError(null);
                    setReviewingPackKind(null);
                  }}
                  onConfirmPay={() => handleBuyPrivacyPack(reviewingPackKind)}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/45 px-2.5 py-2 text-[10.5px] text-zinc-300">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                      Hides phone &amp; WhatsApp
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      Unanswered calls = ₹0
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                      Never expires
                    </span>
                  </div>

                  <div className="mt-3 space-y-3">
                    {[
                      {
                        kind: "privacy_starter",
                        name: "Shield Plus",
                        shortName: "Plus",
                        mrp: "₹149",
                        price: "₹99",
                        badge: "Save ₹50",
                        badgeTone: "emerald",
                        slotsCount: "3",
                        callsCount: "20",
                        qrCap: "Up to 6 QR tags (2/vehicle)",
                      },
                      {
                        kind: "privacy_plus",
                        name: "Shield Pro",
                        shortName: "Pro",
                        mrp: "₹349",
                        price: "₹199",
                        badge: "Most Popular",
                        badgeTone: "gold",
                        slotsCount: "5",
                        callsCount: "75",
                        qrCap: "Up to 10 QR tags (2/vehicle)",
                      },
                      {
                        kind: "privacy_pro",
                        name: "Shield Ultra",
                        shortName: "Ultra",
                        mrp: "₹799",
                        price: "₹449",
                        badge: "44% OFF",
                        badgeTone: "emerald",
                        slotsCount: "8",
                        callsCount: "200",
                        qrCap: "Up to 16 QR tags (2/vehicle)",
                      },
                    ].map((pack) => {
                      const isFeatured = pack.kind === "privacy_plus";
                      return (
                        <div
                          key={pack.kind}
                          className={`rounded-2xl border p-3.5 transition ${
                            isFeatured
                              ? "border-[#D4AF37]/70 bg-gradient-to-b from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_28px_-12px_rgba(212,175,55,0.45)]"
                              : "border-zinc-800 bg-zinc-900/65"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                            <span className="text-sm font-extrabold text-white">
                              {pack.name}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                pack.badgeTone === "gold"
                                  ? "bg-[#D4AF37] text-zinc-950"
                                  : "bg-emerald-500/15 text-emerald-300"
                              }`}
                            >
                              {pack.badge}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="min-w-[84px] shrink-0">
                              <span className="block text-[11px] font-semibold leading-none text-zinc-500 line-through">
                                {pack.mrp}
                              </span>
                              <span className="mt-0.5 block text-[28px] font-black leading-none tracking-tight text-white">
                                {pack.price}
                              </span>
                              <span className="mt-1 block text-[10px] font-medium text-zinc-400">
                                one-time
                              </span>
                            </div>

                            <div
                              className={`grid flex-1 grid-cols-2 divide-x rounded-xl border px-1.5 py-2.5 text-center ${
                                isFeatured
                                  ? "divide-[#D4AF37]/25 border-[#D4AF37]/35 bg-zinc-950/85"
                                  : "divide-zinc-800 border-zinc-800/90 bg-zinc-950/80"
                              }`}
                            >
                              <div className="px-1">
                                <p
                                  className={`text-xl font-black leading-none tracking-tight ${
                                    isFeatured ? "text-[#D4AF37]" : "text-white"
                                  }`}
                                >
                                  {pack.callsCount}
                                </p>
                                <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                                  Masked Calls
                                </p>
                              </div>
                              <div className="px-1">
                                <p className="text-xl font-black leading-none tracking-tight text-white">
                                  {pack.slotsCount}
                                </p>
                                <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                                  Vehicles
                                </p>
                              </div>
                            </div>
                          </div>

                          <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                            {[
                              pack.qrCap,
                              "Lifetime Push & WhatsApp privacy",
                              "Separate driver & ICE per vehicle",
                            ].map((pt) => (
                              <li
                                key={pt}
                                className="flex items-center gap-2 text-[11px] text-zinc-300"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>

                          <button
                            type="button"
                            disabled={purchasingPackKind !== null}
                            onClick={() => {
                              setPrivacyModalError(null);
                              setReviewingPackKind(pack.kind);
                            }}
                            className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-extrabold transition disabled:opacity-50 ${
                              isFeatured
                                ? "bg-[#D4AF37] text-zinc-950 hover:bg-[#e8c755]"
                                : "border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-zinc-950"
                            }`}
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>
                              Select {pack.shortName} &middot; {pack.price}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AwarenessShell>
  );
}

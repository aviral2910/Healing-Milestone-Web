"use client";

import { useEffect, useRef, useState } from "react";
import {
  ConfirmationResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";
import {
  ArrowLeft,
  Loader2,
  Phone,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { auth } from "@/lib/firebase";

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91", minDigits: 10, maxDigits: 10 },
  { code: "+1", label: "US +1", minDigits: 10, maxDigits: 10 },
  { code: "+44", label: "UK +44", minDigits: 10, maxDigits: 11 },
  { code: "+971", label: "UAE +971", minDigits: 9, maxDigits: 9 },
  { code: "+61", label: "AU +61", minDigits: 9, maxDigits: 9 },
  { code: "+65", label: "SG +65", minDigits: 8, maxDigits: 8 },
] as const;

function mapPhoneAuthError(err: unknown): string {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-phone-number":
      return "Please enter a valid mobile number.";
    case "auth/too-many-requests":
      return "Too many OTP attempts. Please wait a few minutes and try again.";
    case "auth/invalid-verification-code":
      return "Incorrect 6-digit OTP. Please check the SMS and try again.";
    case "auth/code-expired":
      return "This OTP has expired. Please tap Resend OTP for a new code.";
    case "auth/quota-exceeded":
      return "SMS quota reached for today. Please sign in with Google or try later.";
    case "auth/captcha-check-failed":
      return "Verification check failed. Please disable any ad-blocker and try again.";
    case "auth/operation-not-allowed":
      return "Phone sign-in is not enabled right now. Please sign in with Google.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and retry.";
    default:
      return "Could not complete phone verification. Please try again or use Google.";
  }
}

interface PhoneOtpModalProps {
  open: boolean;
  onClose: () => void;
}

export function PhoneOtpModal({ open, onClose }: PhoneOtpModalProps) {
  if (!open) return null;
  return <PhoneOtpModalContent onClose={onClose} />;
}

function PhoneOtpModalContent({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [countryCode, setCountryCode] = useState<string>("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaSlotRef = useRef<HTMLDivElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const clearRecaptcha = () => {
    try {
      recaptchaVerifierRef.current?.clear();
    } catch {
      // Ignore already-cleared widget errors
    }
    recaptchaVerifierRef.current = null;
    if (recaptchaSlotRef.current) {
      recaptchaSlotRef.current.innerHTML = "";
    }
  };

  // Focus phone input on mount and always clean up reCAPTCHA on unmount
  useEffect(() => {
    const focusTimer = setTimeout(() => {
      phoneInputRef.current?.focus();
    }, 60);
    return () => {
      clearTimeout(focusTimer);
      clearRecaptcha();
      confirmationRef.current = null;
    };
  }, []);

  // Focus OTP input when switching to step 2
  useEffect(() => {
    if (step === "otp") {
      const t = setTimeout(() => otpInputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [step]);

  // Resend countdown timer
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  // Escape key to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending && !verifying) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sending, verifying, onClose]);

  const selectedCountry =
    COUNTRY_CODES.find((c) => c.code === countryCode) ?? COUNTRY_CODES[0];

  const handleSendOtp = async (targetPhone?: string) => {
    const digits = (targetPhone ?? phoneInput).replace(/\D/g, "");
    const e164 = targetPhone
      ? targetPhone
      : `${countryCode}${digits}`;

    if (!targetPhone) {
      if (
        digits.length < selectedCountry.minDigits ||
        digits.length > selectedCountry.maxDigits
      ) {
        setError(
          `Please enter a valid ${selectedCountry.minDigits}-digit mobile number.`
        );
        return;
      }
    }

    setError(null);
    setSending(true);
    clearRecaptcha();

    try {
      const slot = recaptchaSlotRef.current;
      if (!slot) {
        throw new Error("reCAPTCHA container not ready");
      }
      // Fresh child node per verification attempt prevents Firebase duplicate-render errors
      const widgetNode = document.createElement("div");
      slot.appendChild(widgetNode);

      const verifier = new RecaptchaVerifier(auth, widgetNode, {
        size: "invisible",
      });
      recaptchaVerifierRef.current = verifier;

      const confirmation = await signInWithPhoneNumber(auth, e164, verifier);
      confirmationRef.current = confirmation;
      setSentPhone(e164);
      setOtpInput("");
      setStep("otp");
      setResendSeconds(30);
    } catch (err) {
      clearRecaptcha();
      setError(mapPhoneAuthError(err));
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const code = otpInput.replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Please enter the 6-digit OTP sent to your phone.");
      return;
    }
    if (!confirmationRef.current) {
      setError("Verification session expired. Please request a new OTP.");
      setStep("phone");
      return;
    }

    setError(null);
    setVerifying(true);
    try {
      await confirmationRef.current.confirm(code);
      onClose();
    } catch (err) {
      setError(mapPhoneAuthError(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!sending && !verifying) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hm-phone-otp-title"
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/30 bg-[#121216] p-6 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#F5DC84]">
              {step === "phone" ? (
                <Phone className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3
                id="hm-phone-otp-title"
                className="text-base font-extrabold text-white"
              >
                {step === "phone" ? "Sign in with Phone OTP" : "Enter 6-Digit OTP"}
              </h3>
              <p className="text-xs text-zinc-400">
                {step === "phone"
                  ? "We’ll send a one-time code via SMS"
                  : `Code sent to ${sentPhone}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={sending || verifying}
            onClick={onClose}
            aria-label="Close phone sign-in modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-600 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Phone Input */}
        {step === "phone" ? (
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendOtp();
            }}
          >
            <label
              htmlFor="hm-phone-number-input"
              className="mb-1.5 block text-xs font-bold text-zinc-300"
            >
              Mobile Number
            </label>
            <div className="flex items-center gap-2">
              <select
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setError(null);
                }}
                aria-label="Country code"
                className="h-12 shrink-0 rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 text-sm font-bold text-white outline-none transition focus:border-[#D4AF37]"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                ref={phoneInputRef}
                id="hm-phone-number-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder={
                  countryCode === "+91" ? "98765 43210" : "Phone number"
                }
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(
                    e.target.value
                      .replace(/\D/g, "")
                      .slice(0, selectedCountry.maxDigits)
                  );
                  if (error) setError(null);
                }}
                className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-base font-semibold tracking-wide text-white placeholder:text-zinc-600 outline-none transition focus:border-[#D4AF37]"
              />
            </div>

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 text-sm font-extrabold text-zinc-950 shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition hover:bg-[#e8c755] disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <span>Send OTP</span>
              )}
            </button>

            <p className="mt-3.5 text-center text-[11px] leading-relaxed text-zinc-500">
              Use the same sign-in method as your app (Google or Phone) to see
              existing tags.
            </p>
          </form>
        ) : (
          /* Step 2: 6-Digit OTP Input */
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              void handleVerifyOtp();
            }}
          >
            <label
              htmlFor="hm-otp-code-input"
              className="mb-1.5 block text-xs font-bold text-zinc-300"
            >
              Verification Code
            </label>
            <input
              ref={otpInputRef}
              id="hm-otp-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="• • • • • •"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError(null);
              }}
              className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-center font-mono text-xl font-black tracking-[0.45em] text-white placeholder:tracking-[0.25em] placeholder:text-zinc-600 outline-none transition focus:border-[#D4AF37]"
            />

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={verifying || otpInput.length !== 6}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 text-sm font-extrabold text-zinc-950 shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition hover:bg-[#e8c755] disabled:opacity-60"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Verify &amp; Sign In</span>
              )}
            </button>

            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={sending || verifying}
                onClick={() => {
                  clearRecaptcha();
                  setStep("phone");
                  setOtpInput("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 font-semibold text-zinc-400 transition hover:text-white disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Change number</span>
              </button>

              {resendSeconds > 0 ? (
                <span className="font-semibold text-zinc-500">
                  Resend in {resendSeconds}s
                </span>
              ) : (
                <button
                  type="button"
                  disabled={sending || verifying}
                  onClick={() => void handleSendOtp(sentPhone)}
                  className="inline-flex items-center gap-1 font-bold text-[#F5DC84] transition hover:text-white disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{sending ? "Sending..." : "Resend OTP"}</span>
                </button>
              )}
            </div>
          </form>
        )}

        {/* Required disclosure when hiding the floating reCAPTCHA badge */}
        <p className="mt-4 border-t border-zinc-800/80 pt-3 text-center text-[10px] leading-snug text-zinc-500">
          Protected by reCAPTCHA. Google{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-zinc-300"
          >
            Privacy Policy
          </a>{" "}
          &amp;{" "}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-zinc-300"
          >
            Terms
          </a>{" "}
          apply.
        </p>

        {/* Invisible reCAPTCHA mount point (keep rendered, not display:none) */}
        <div ref={recaptchaSlotRef} aria-hidden="true" />
      </div>
    </div>
  );
}

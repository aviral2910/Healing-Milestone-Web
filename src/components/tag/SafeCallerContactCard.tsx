"use client";

import { useState } from "react";
import { Check, Copy, Share2, UserPlus } from "lucide-react";

const DEFAULT_VCARD_URL =
  "https://healing-milestones-api.onrender.com/api/tags-qr/caller-contact.vcf";

function formatCallerNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    const national = digits.slice(2);
    if (/^(11|20|22|33|40|44|79|80)/.test(national)) {
      return `+91 ${national.slice(0, 2)} ${national.slice(2, 6)} ${national.slice(6)}`;
    }
    return `+91 ${national.slice(0, 5)} ${national.slice(5)}`;
  }
  return raw;
}

interface SafeCallerContactCardProps {
  callerNumber: string;
  vcardUrl?: string | null;
  compact?: boolean;
  subtitle?: string;
}

export function SafeCallerContactCard({
  callerNumber,
  vcardUrl,
  compact = false,
  subtitle = "Save so masked & emergency calls show as Healing Milestones, not spam.",
}: SafeCallerContactCardProps) {
  const [copied, setCopied] = useState(false);
  const resolvedVcardUrl = vcardUrl || DEFAULT_VCARD_URL;
  const formattedNumber = formatCallerNumber(callerNumber);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(callerNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleShare = async () => {
    const shareText = `Save this Healing Milestones contact (${formattedNumber}) so our masked vehicle & emergency (ICE) calls show as Healing Milestones instead of spam.\n\nTap to save with logo: ${resolvedVcardUrl}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "Healing Milestones",
          text: shareText,
        });
        return;
      }
    } catch {
      // Fall back to WhatsApp share
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (compact) {
    return (
      <div className="rounded-2xl border border-[#D4AF37]/35 bg-zinc-950/80 p-3.5 space-y-2.5">
        <div className="flex items-start gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Healing Milestones"
            className="h-9 w-9 shrink-0 rounded-xl border border-[#D4AF37]/30 bg-black object-contain p-1"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                Safe Caller Number
              </p>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy number"
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="truncate font-mono text-xs font-extrabold tracking-wide text-[#F5DC84]">
              {formattedNumber}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
              {subtitle}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={resolvedVcardUrl}
            download="HealingMilestones.vcf"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-2 text-[11px] font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Save Contact</span>
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-2 text-[11px] font-bold text-zinc-200 transition hover:border-[#D4AF37]/50 hover:text-white"
          >
            <Share2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Share Family</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Healing Milestones"
          className="h-10 w-10 shrink-0 rounded-xl border border-[#D4AF37]/25 bg-black object-contain p-1.5"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
            Safe Caller Number
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-extrabold tracking-wide text-[#F5DC84]">
              {formattedNumber}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy number"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-400">{subtitle}</p>
        </div>
      </div>
      <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:shrink-0 md:flex-wrap md:items-center">
        <a
          href={resolvedVcardUrl}
          download="HealingMilestones.vcf"
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-3 py-2 text-[11px] font-extrabold text-[#F5DC84] ring-1 ring-[#D4AF37]/35 transition hover:bg-[#D4AF37]/25 md:px-3.5 md:py-1.5"
        >
          <UserPlus className="h-3.5 w-3.5 shrink-0" />
          <span>Save Contact</span>
        </a>
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-2 text-[11px] font-bold text-zinc-200 ring-1 ring-white/10 transition hover:ring-[#D4AF37]/40 hover:text-white md:px-3.5 md:py-1.5"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
          <span className="truncate">Share Family / ICE</span>
        </button>
      </div>
    </div>
  );
}

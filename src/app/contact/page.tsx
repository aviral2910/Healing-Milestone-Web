import { Metadata } from "next";
import Link from "next/link";
import { Clock, HelpCircle, Mail, MessageCircle, PhoneCall, ShieldCheck } from "lucide-react";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import {
  buildSupportCallUrl,
  buildSupportMailtoUrl,
  buildSupportWhatsAppUrl,
  SUPPORT_CALL_DISPLAY,
  SUPPORT_EMAIL,
  SUPPORT_HOURS,
  SUPPORT_OPERATOR,
  SUPPORT_WHATSAPP_DISPLAY,
} from "@/lib/supportConfig";

export const metadata: Metadata = {
  title: "Contact Us | Healing Milestones",
  description:
    "Contact Healing Milestones support via WhatsApp or Email for Vehicle QR Tags, Privacy Shield, orders, and account assistance.",
};

export default function ContactPage() {
  return (
    <AwarenessShell>
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-bold text-[#F5DC84]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Official Support</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Contact <span className="gold-gradient-text">Healing Milestones</span>
          </h1>
          <p className="mx-auto mt-2.5 max-w-lg text-sm text-zinc-400">
            Have a question about your Vehicle QR Tag, Privacy Shield plan,
            sticker delivery, or the Healing Milestones app? We&apos;re here to
            help.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <a
            href={buildSupportCallUrl()}
            className="flex flex-col justify-between rounded-3xl border border-sky-500/35 bg-sky-500/10 p-6 transition hover:border-sky-400/60 hover:bg-sky-500/15"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-white">
                Call Tag Helpline
              </h2>
              <p className="mt-1 font-mono text-sm font-bold text-sky-300">
                {SUPPORT_CALL_DISPLAY}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                Talk directly with us for first-time Vehicle QR tag setup,
                activation, and onboarding help.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
              Call Helpline &rarr;
            </span>
          </a>

          <a
            href={buildSupportWhatsAppUrl(
              "Hi Healing Milestones Support, I need help with..."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col justify-between rounded-3xl border border-emerald-500/35 bg-emerald-500/10 p-6 transition hover:border-emerald-400/60 hover:bg-emerald-500/15"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                <MessageCircle className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-white">
                WhatsApp Business Support
              </h2>
              <p className="mt-1 font-mono text-sm font-bold text-emerald-300">
                {SUPPORT_WHATSAPP_DISPLAY}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                Fastest channel for sticker orders, AWB tracking, QR activation,
                and masked call support.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
              Chat on WhatsApp &rarr;
            </span>
          </a>

          <a
            href={buildSupportMailtoUrl("Healing Milestones Support Inquiry")}
            className="flex flex-col justify-between rounded-3xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-6 transition hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/15"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4AF37]/20 text-[#F5DC84]">
                <Mail className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-white">
                Email Support
              </h2>
              <p className="mt-1 font-mono text-sm font-bold text-[#F5DC84]">
                {SUPPORT_EMAIL}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                For billing &amp; refund requests, account deletion, privacy
                inquiries, or bulk/society partnerships.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#F5DC84]">
              Send an Email &rarr;
            </span>
          </a>
        </div>

        <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-950/80 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                Operated By
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {SUPPORT_OPERATOR}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">India</p>
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                Support Hours
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <Clock className="h-4 w-4 text-[#D4AF37]" />
                <span>{SUPPORT_HOURS}</span>
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Typical response time: within 2–24 hours
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4 text-xs">
            <Link
              href="/help"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Browse Help &amp; FAQs</span>
            </Link>
            <Link
              href="/refund"
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-bold text-zinc-200 hover:border-zinc-700 hover:text-white"
            >
              Refund &amp; Shipping Policy
            </Link>
            <Link
              href="/privacy"
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-bold text-zinc-400 hover:text-white"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-bold text-zinc-400 hover:text-white"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </AwarenessShell>
  );
}

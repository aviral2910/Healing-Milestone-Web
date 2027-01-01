"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  Mail,
  MessageCircle,
  Package,
  PhoneCall,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import { useAuth } from "@/contexts/AuthContext";
import {
  buildSupportCallUrl,
  buildSupportMailtoUrl,
  buildSupportWhatsAppUrl,
  SUPPORT_CALL_DISPLAY,
  SUPPORT_EMAIL,
  SUPPORT_HOURS,
  SUPPORT_WHATSAPP_DISPLAY,
} from "@/lib/supportConfig";

type FaqCategoryId = "setup" | "privacy" | "orders" | "account";

interface FaqItem {
  id: string;
  category: FaqCategoryId;
  question: string;
  answer: string;
}

const CATEGORIES: Array<{
  id: FaqCategoryId;
  label: string;
  icon: "qr" | "shield" | "package" | "app";
}> = [
  { id: "setup", label: "Vehicle QR Setup", icon: "qr" },
  { id: "privacy", label: "Privacy Shield & Calls", icon: "shield" },
  { id: "orders", label: "Orders & Shipping", icon: "package" },
  { id: "account", label: "App & Account", icon: "app" },
];

const FAQS: FaqItem[] = [
  // Vehicle QR Setup
  {
    id: "setup-activate",
    category: "setup",
    question: "How do I activate my Healing Milestones Vehicle QR sticker?",
    answer:
      "Simply scan the QR sticker with your phone camera, sign in with Google, enter your vehicle registration number (e.g., UP32AB1234) and contact preferences, and tap Activate. Setup takes under 60 seconds and works immediately.",
  },
  {
    id: "setup-two-qrs",
    category: "setup",
    question: "Can I link two QR stickers to the same car or bike?",
    answer:
      "Yes! Every vehicle slot allows up to 2 QR stickers linked to the same vehicle (for example, front and rear windshield on a car, or visor and rear fender on a bike). Both stickers share the same settings and alerts.",
  },
  {
    id: "setup-placement",
    category: "setup",
    question: "Where should I stick the QR tag on my car or bike?",
    answer:
      "On cars, place it cleanly on the lower corner of the windshield or side quarter-glass where it is easy to scan without blocking your view. On bikes/scooters, stick it on the front visor, headlamp cowl, or smooth clean fairing surface after wiping away dust.",
  },
  {
    id: "setup-replace",
    category: "setup",
    question: "What if I sell my vehicle or my sticker gets damaged?",
    answer:
      "Open healingmilestones.in/tag, go to your vehicle card, and tap Release / Unlink on the old sticker. Your vehicle slot is freed immediately so you can link a new sticker anytime.",
  },
  {
    id: "setup-scanner-app",
    category: "setup",
    question: "Does the person scanning my QR need to install an app?",
    answer:
      "No! Anyone can scan your QR sticker using their standard phone camera or Google Lens. It opens directly in their mobile browser so they can alert or call you in seconds.",
  },

  // Privacy Shield & Calls
  {
    id: "privacy-how",
    category: "privacy",
    question: "Will the person who scans my QR see my real phone number?",
    answer:
      "With Privacy Shield active, your personal phone number is 100% hidden. Callers connect via a private masked call routed through our secure voice bridge, and instant parking alerts arrive via app push notification and WhatsApp without exposing your number.",
  },
  {
    id: "privacy-credits",
    category: "privacy",
    question: "Do Privacy Shield plans or masked call credits expire?",
    answer:
      "No! Our Privacy Shield plans (Shield Plus, Shield Pro, Shield Ultra) and call credit top-ups have no monthly renewal or expiry. A call credit is only deducted when you actually answer an incoming masked call — missed or unanswered calls cost zero credits.",
  },
  {
    id: "privacy-dnd-ice",
    category: "privacy",
    question: "What happens if I turn on DND Mode during an emergency?",
    answer:
      "Per-vehicle DND Mode pauses routine parking alerts and masked calls for the duration you choose (10 mins to 6 hours). However, if you have enabled Emergency (ICE) details, your family emergency contact remains accessible during DND so first responders can still reach your family.",
  },
  {
    id: "privacy-free-vs-shield",
    category: "privacy",
    question: "What is the difference between Free mode and Privacy Shield?",
    answer:
      "Free mode gives you up to 2 vehicle slots with direct alerts and Emergency ICE details. Privacy Shield unlocks masked private calling (hiding your phone number completely), bundled call credits, and extra family vehicle slots with a one-time upgrade starting at ₹99.",
  },

  // Orders & Shipping
  {
    id: "orders-delivery",
    category: "orders",
    question: "How long does physical QR sticker delivery take?",
    answer:
      "Physical weatherproof sticker packs are printed and dispatched within 1–2 business days and typically deliver across India within 3–6 business days depending on your pincode.",
  },
  {
    id: "orders-track",
    category: "orders",
    question: "How do I track my sticker order or find my payment receipt?",
    answer:
      "Sign in at healingmilestones.in/tag and tap the History button at the top. You can view every Privacy Shield plan, call top-up, and sticker order, copy your Razorpay payment ID, and tap your AWB tracking link directly.",
  },
  {
    id: "orders-damaged",
    category: "orders",
    question: "My sticker arrived damaged or misprinted — what should I do?",
    answer:
      "Message us on WhatsApp (+91 70801 25886) or email admin@healingmilestones.in within 7 days of delivery with your Order ID and a photo of the sticker. We'll arrange a free replacement or refund.",
  },
  {
    id: "orders-payment-deducted",
    category: "orders",
    question: "Money was deducted on Razorpay, but my plan/credits didn't update?",
    answer:
      "First refresh healingmilestones.in/tag and check History. If it still doesn't show up after 5 minutes, send your Razorpay Payment ID (starts with pay_) and account email to our WhatsApp Support (+91 70801 25886) and we will credit or refund it promptly.",
  },

  // App & Account
  {
    id: "account-medical",
    category: "account",
    question: "Are my medical reports and personal journeys kept private?",
    answer:
      "Yes. Your medical reports and private entries are accessible only to your authenticated account. Only stories and milestones you explicitly choose to publish publicly appear in the community feed.",
  },
  {
    id: "account-delete",
    category: "account",
    question: "How do I delete my Healing Milestones account?",
    answer:
      "You can delete your account directly from the Healing Milestones mobile app under Settings → Delete Account, or email admin@healingmilestones.in from your registered email address for assistance.",
  },
];

export default function HelpCenterPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId | "all">(
    "all"
  );
  const [openFaqId, setOpenFaqId] = useState<string | null>("setup-activate");

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [search, activeCategory]);

  const whatsappHref = useMemo(() => {
    const intro = user?.email
      ? `Hi Healing Milestones Support, I need help with my account (${user.email}).`
      : "Hi Healing Milestones Support, I need help with my Vehicle QR Tag / account.";
    return buildSupportWhatsAppUrl(intro);
  }, [user?.email]);

  const mailtoHref = useMemo(() => {
    const body = user?.email
      ? `Account Email: ${user.email}\nTag Code / Order ID (optional):\n\nHow can we help?\n`
      : `Tag Code / Order ID (optional):\n\nHow can we help?\n`;
    return buildSupportMailtoUrl("Healing Milestones Support Request", body);
  }, [user?.email]);

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Hero */}
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-bold text-[#F5DC84]">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Help &amp; Support Center</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            How can we <span className="gold-gradient-text">help you</span> today?
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-zinc-400">
            Quick answers for Vehicle QR Tags, Privacy Shield masked calling,
            sticker delivery, and your Healing Milestones account.
          </p>

          {/* Search Bar */}
          <div className="mx-auto mt-6 max-w-lg">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search FAQs (e.g. masked call, delivery, DND, refund)..."
                className="w-full rounded-2xl border border-zinc-800 bg-zinc-950/90 py-3 pr-4 pl-11 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-[#D4AF37]/60 focus:ring-2 focus:ring-[#D4AF37]/15"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeCategory === "all"
                ? "bg-[#D4AF37] text-zinc-950"
                : "border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>All Topics ({FAQS.length})</span>
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeCategory === cat.id
                  ? "bg-[#D4AF37] text-zinc-950"
                  : "border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
              }`}
            >
              {cat.icon === "qr" ? (
                <QrCode className="h-3.5 w-3.5" />
              ) : cat.icon === "shield" ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : cat.icon === "package" ? (
                <Package className="h-3.5 w-3.5" />
              ) : (
                <Smartphone className="h-3.5 w-3.5" />
              )}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* FAQ Accordions */}
        <div className="mt-6 space-y-2.5">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 px-6 py-10 text-center">
              <p className="text-sm font-bold text-zinc-200">
                No matching FAQs found for &ldquo;{search}&rdquo;
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Reach out directly on WhatsApp or Email below and we&apos;ll
                help you right away.
              </p>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isOpen
                      ? "border-[#D4AF37]/45 bg-zinc-900/80"
                      : "border-zinc-800/90 bg-zinc-950/70 hover:border-zinc-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-white">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#D4AF37] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-zinc-800/70 px-5 py-3.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Direct Support Cards */}
        <div className="mt-12 rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-zinc-900/90 via-zinc-950 to-zinc-950 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white sm:text-xl">
                Still need help? Talk to our team
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Fast support for sticker delivery, Razorpay payments, and QR
                activation.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>{SUPPORT_HOURS}</span>
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {/* Call Helpline Card */}
            <a
              href={buildSupportCallUrl()}
              className="group flex items-start gap-3.5 rounded-2xl border border-sky-500/35 bg-sky-500/10 p-4 transition hover:border-sky-400/60 hover:bg-sky-500/15"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                <PhoneCall className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">
                    Call Tag Helpline
                  </p>
                  <ExternalLink className="h-3.5 w-3.5 text-sky-300 transition group-hover:translate-x-0.5" />
                </div>
                <p className="mt-0.5 font-mono text-xs font-semibold text-sky-300">
                  {SUPPORT_CALL_DISPLAY}
                </p>
                <p className="mt-1 text-[11px] text-zinc-300">
                  Call for first-time QR tag setup &amp; activation guidance.
                </p>
              </div>
            </a>

            {/* WhatsApp Card */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 transition hover:border-emerald-400/60 hover:bg-emerald-500/15"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">
                    WhatsApp Support
                  </p>
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-300 transition group-hover:translate-x-0.5" />
                </div>
                <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-300">
                  {SUPPORT_WHATSAPP_DISPLAY}
                </p>
                <p className="mt-1 text-[11px] text-zinc-300">
                  Fastest way to resolve sticker orders, tracking &amp; QR
                  questions.
                </p>
              </div>
            </a>

            {/* Email Card */}
            <a
              href={mailtoHref}
              className="group flex items-start gap-3.5 rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-4 transition hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/15"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#F5DC84]">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">
                    Email Support
                  </p>
                  <ExternalLink className="h-3.5 w-3.5 text-[#F5DC84] transition group-hover:translate-x-0.5" />
                </div>
                <p className="mt-0.5 truncate font-mono text-xs font-semibold text-[#F5DC84]">
                  {SUPPORT_EMAIL}
                </p>
                <p className="mt-1 text-[11px] text-zinc-300">
                  For billing receipts, refunds, partnerships &amp; account
                  requests.
                </p>
              </div>
            </a>
          </div>

          {/* Quick Self-Serve & Policy Links */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4 text-xs">
            <Link
              href="/tag"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-bold text-zinc-200 hover:border-[#D4AF37]/50 hover:text-white"
            >
              <QrCode className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>My Vehicle Tags &amp; Orders</span>
            </Link>
            <Link
              href="/refund"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-bold text-zinc-200 hover:border-[#D4AF37]/50 hover:text-white"
            >
              <FileText className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Refund &amp; Shipping Policy</span>
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-bold text-zinc-200 hover:border-[#D4AF37]/50 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Contact Details</span>
            </Link>
            <Link
              href="/privacy"
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-bold text-zinc-400 hover:text-white"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-bold text-zinc-400 hover:text-white"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </AwarenessShell>
  );
}

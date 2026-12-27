"use client";

import {
  ArrowLeft,
  Car,
  CheckCircle2,
  CreditCard,
  Loader2,
  Phone,
  Receipt,
  ShieldCheck,
} from "lucide-react";

export interface DigitalPackSummary {
  kind: string;
  category: "privacy" | "topup" | "qr_topup";
  categoryLabel: string;
  title: string;
  mrp: number;
  price: number;
  highlights: Array<{ strong?: string; text: string }>;
  upgradeNote?: string;
}

export const DIGITAL_PACK_SUMMARIES: Record<string, DigitalPackSummary> = {
  privacy_starter: {
    kind: "privacy_starter",
    category: "privacy",
    categoryLabel: "Privacy Shield Pack",
    title: "Shield Plus",
    mrp: 149,
    price: 99,
    highlights: [
      { strong: "3 Family Vehicle Slots", text: " (up to 2 QRs per vehicle)" },
      { strong: "20 Masked Calls", text: " (unanswered calls = ₹0 • never expire)" },
      { strong: "Lifetime Number Privacy", text: " (App Push & WhatsApp alerts forever)" },
    ],
  },
  privacy_plus: {
    kind: "privacy_plus",
    category: "privacy",
    categoryLabel: "Privacy Shield Pack",
    title: "Shield Pro",
    mrp: 349,
    price: 199,
    highlights: [
      { strong: "5 Family Vehicle Slots", text: " (up to 2 QRs per vehicle)" },
      { strong: "75 Masked Calls", text: " (unanswered calls = ₹0 • never expire)" },
      { strong: "Lifetime Number Privacy", text: " (App Push & WhatsApp alerts forever)" },
    ],
  },
  privacy_pro: {
    kind: "privacy_pro",
    category: "privacy",
    categoryLabel: "Privacy Shield Pack",
    title: "Shield Ultra",
    mrp: 799,
    price: 449,
    highlights: [
      { strong: "8 Family Vehicle Slots", text: " (up to 2 QRs per vehicle)" },
      { strong: "200 Masked Calls", text: " (unanswered calls = ₹0 • never expire)" },
      { strong: "Lifetime Number Privacy", text: " (App Push & WhatsApp alerts forever)" },
    ],
  },
  topup_49: {
    kind: "topup_49",
    category: "topup",
    categoryLabel: "Masked Call Top-Up",
    title: "+12 Masked Calls",
    mrp: 69,
    price: 49,
    highlights: [
      { strong: "+12 Masked Call Credits", text: " added to your Call Wallet" },
      { strong: "Unanswered calls = ₹0", text: " • only answered calls deduct 1 credit" },
      { strong: "No Expiry", text: " • credits stay in your account forever" },
    ],
  },
  topup_99: {
    kind: "topup_99",
    category: "topup",
    categoryLabel: "Masked Call Top-Up",
    title: "+40 Masked Calls",
    mrp: 149,
    price: 99,
    highlights: [
      { strong: "+40 Masked Call Credits", text: " added to your Call Wallet" },
      { strong: "Unanswered calls = ₹0", text: " • only answered calls deduct 1 credit" },
      { strong: "No Expiry", text: " • credits stay in your account forever" },
    ],
  },
  topup_199: {
    kind: "topup_199",
    category: "topup",
    categoryLabel: "Masked Call Top-Up",
    title: "+100 Masked Calls",
    mrp: 299,
    price: 199,
    highlights: [
      { strong: "+100 Masked Call Credits", text: " added to your Call Wallet" },
      { strong: "Unanswered calls = ₹0", text: " • only answered calls deduct 1 credit" },
      { strong: "No Expiry", text: " • credits stay in your account forever" },
    ],
  },
  qr_topup_49: {
    kind: "qr_topup_49",
    category: "qr_topup",
    categoryLabel: "Extra Vehicle Slots",
    title: "+2 Vehicle Slots",
    mrp: 69,
    price: 49,
    highlights: [
      { strong: "+2 Vehicle Slots", text: " (up to 4 extra QR tags)" },
      { strong: "Works on Free & Privacy Shield", text: " modes" },
      { strong: "No Expiry", text: " • permanently added to your account" },
    ],
  },
  qr_topup_99: {
    kind: "qr_topup_99",
    category: "qr_topup",
    categoryLabel: "Extra Vehicle Slots",
    title: "+5 Vehicle Slots",
    mrp: 149,
    price: 99,
    highlights: [
      { strong: "+5 Vehicle Slots", text: " (up to 10 extra QR tags)" },
      { strong: "Works on Free & Privacy Shield", text: " modes" },
      { strong: "No Expiry", text: " • permanently added to your account" },
    ],
  },
};

interface DigitalPackInvoiceProps {
  packKind: string;
  isUpgrade?: boolean;
  loading: boolean;
  onBack: () => void;
  onConfirmPay: () => void;
}

export function DigitalPackInvoice({
  packKind,
  isUpgrade = false,
  loading,
  onBack,
  onConfirmPay,
}: DigitalPackInvoiceProps) {
  const pack = DIGITAL_PACK_SUMMARIES[packKind];
  if (!pack) return null;

  const savings = Math.max(0, pack.mrp - pack.price);
  const Icon =
    pack.category === "privacy"
      ? ShieldCheck
      : pack.category === "topup"
        ? Phone
        : Car;

  return (
    <div className="mt-1 space-y-3 sm:mt-4 sm:space-y-4">
      {/* Header strip */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#D4AF37] sm:px-3 sm:text-[11px]">
          <Receipt className="h-3.5 w-3.5" />
          <span>Order Summary &amp; Invoice</span>
        </span>
        <button
          type="button"
          disabled={loading}
          onClick={onBack}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-bold text-zinc-400 transition hover:text-white disabled:opacity-50 sm:text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Change Selection</span>
        </button>
      </div>

      {/* Selected Item Confirmation Card */}
      <div className="rounded-2xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#D4AF37]/12 via-zinc-900/90 to-zinc-950 p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37]">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[#D4AF37] uppercase">
                {pack.categoryLabel}
              </p>
              <h4 className="text-base font-black text-white">{pack.title}</h4>
            </div>
          </div>
          <div className="text-right">
            {savings > 0 && (
              <span className="block text-xs text-zinc-500 line-through">
                ₹{pack.mrp}
              </span>
            )}
            <span className="text-xl font-black text-white">₹{pack.price}</span>
          </div>
        </div>

        <ul className="mt-3.5 space-y-1.5 border-t border-zinc-800/80 pt-3">
          {pack.highlights.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs text-zinc-300"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              <span>
                {item.strong && (
                  <strong className="font-extrabold text-white">
                    {item.strong}
                  </strong>
                )}
                {item.text}
              </span>
            </li>
          ))}
        </ul>

        {isUpgrade && pack.category === "privacy" && (
          <p className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-300">
            Upgrade bonus: expands your vehicle slots and adds all new masked
            calls on top of your existing credits.
          </p>
        )}
      </div>

      {/* Itemized Price Breakup */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 sm:p-4">
        <p className="text-[10px] font-extrabold tracking-wider text-zinc-400 uppercase">
          Price Breakup
        </p>
        <div className="mt-2.5 space-y-2 text-xs">
          <div className="flex items-center justify-between text-zinc-300">
            <span>
              {pack.title} &times; 1
            </span>
            <span className="font-semibold text-zinc-200">₹{pack.mrp}</span>
          </div>
          {savings > 0 && (
            <div className="flex items-center justify-between text-emerald-400">
              <span>Instant Discount</span>
              <span className="font-bold">&minus;₹{savings}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-zinc-400">
            <span>Digital Activation</span>
            <span className="font-bold text-emerald-400">Instant &bull; FREE</span>
          </div>
          <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5 text-sm">
            <div>
              <span className="font-extrabold text-white">Total Payable</span>
              <span className="block text-[10px] font-normal text-zinc-400">
                One-time payment &bull; Incl. all taxes
              </span>
            </div>
            <span className="text-lg font-black text-[#D4AF37]">
              ₹{pack.price}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          disabled={loading}
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-200 transition hover:border-zinc-500 hover:text-white disabled:opacity-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirmPay}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Opening Razorpay...</span>
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" />
              <span>Proceed to Pay ₹{pack.price}</span>
            </>
          )}
        </button>
      </div>

      <p className="text-center text-[10px] text-zinc-500">
        Secured by Razorpay &bull; UPI, Cards &amp; Netbanking &bull; Activates
        immediately after payment
      </p>
    </div>
  );
}

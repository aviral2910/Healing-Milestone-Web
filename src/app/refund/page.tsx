import { Metadata } from "next";
import Link from "next/link";
import AuthAwareLogo from "@/components/AuthAwareLogo";
import {
  SUPPORT_EMAIL,
  SUPPORT_HOURS,
  SUPPORT_OPERATOR,
  SUPPORT_WHATSAPP_DISPLAY,
} from "@/lib/supportConfig";

export const metadata: Metadata = {
  title: "Cancellation, Refund & Shipping Policy | Healing Milestones",
  description:
    "Cancellation, Refund, and Shipping Policy for Healing Milestones Vehicle QR Stickers and Privacy Shield plans.",
};

export default function RefundPolicyPage() {
  return (
    <div className="legal-page">
      <header className="banner" style={{ position: "relative", top: 0 }}>
        <AuthAwareLogo showConnect={false} />
      </header>

      <main className="legal-main">
        <div className="glass-card legal-content">
          <h1 className="legal-title">
            Cancellation, Refund &amp; Shipping Policy
          </h1>
          <p className="legal-last-updated">Last Updated: December 2026</p>

          <div className="legal-body">
            <p>
              This policy applies to all purchases made on{" "}
              <strong>Healing Milestones</strong> (
              <code>healingmilestones.in</code>), operated by{" "}
              <strong>{SUPPORT_OPERATOR}</strong>, including physical Vehicle QR
              Sticker packs, Privacy Shield plans, masked call credit top-ups,
              and extra vehicle slots.
            </p>

            <h2>1. Shipping &amp; Delivery (Physical QR Stickers)</h2>
            <ul>
              <li>
                <strong>Processing Time:</strong> Physical QR sticker orders are
                printed and dispatched within <strong>1–2 business days</strong>{" "}
                of payment confirmation.
              </li>
              <li>
                <strong>Delivery Timeline:</strong> Standard delivery across
                India takes <strong>3–6 business days</strong> depending on
                courier serviceability at your pincode.
              </li>
              <li>
                <strong>Tracking:</strong> Once dispatched, your AWB tracking
                number is visible inside{" "}
                <Link href="/tag" style={{ color: "#D4AF37" }}>
                  My Vehicle Tags → History
                </Link>
                .
              </li>
            </ul>

            <h2>2. Order Cancellation</h2>
            <ul>
              <li>
                <strong>Physical Stickers:</strong> Orders can be cancelled for
                a full refund <strong>before dispatch</strong> by contacting our
                support team with your Order ID. Once printed and handed over to
                the courier, orders cannot be cancelled.
              </li>
              <li>
                <strong>Digital Plans &amp; Credits:</strong> Privacy Shield
                plans, masked call credit packs, and extra vehicle slots are
                activated instantaneously upon payment and cannot be cancelled
                once credited to your account.
              </li>
            </ul>

            <h2>3. Refunds &amp; Replacements</h2>
            <ul>
              <li>
                <strong>Damaged, Defective, or Wrong Sticker:</strong> If your
                physical QR sticker arrives damaged, misprinted, or unscannable,
                contact us within <strong>7 days of delivery</strong> with your
                Order ID and a photo. We will send a{" "}
                <strong>free replacement</strong> or issue a{" "}
                <strong>full refund</strong>.
              </li>
              <li>
                <strong>Duplicate / Failed Payment:</strong> If your payment was
                deducted via Razorpay but your order or plan was not activated,
                share your Razorpay Payment ID (<code>pay_...</code>) with us.
                After verification, we will either activate your order
                immediately or refund the full amount.
              </li>
              <li>
                <strong>Refund Processing Timeline:</strong> Approved refunds
                are initiated within <strong>2–3 business days</strong> and
                credited back to your original payment method (UPI, card, or
                bank account) within <strong>5–7 business days</strong>{" "}
                depending on your bank/payment provider.
              </li>
            </ul>

            <h2>4. Contact Support</h2>
            <p>
              For cancellations, replacements, or refund assistance, reach us
              at:
            </p>
            <ul>
              <li>
                <strong>WhatsApp Support:</strong> {SUPPORT_WHATSAPP_DISPLAY}
              </li>
              <li>
                <strong>Email:</strong>{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  style={{ color: "#D4AF37" }}
                >
                  {SUPPORT_EMAIL}
                </a>
              </li>
              <li>
                <strong>Support Hours:</strong> {SUPPORT_HOURS}
              </li>
            </ul>
            <p>
              You can also visit our{" "}
              <Link href="/help" style={{ color: "#D4AF37" }}>
                Help &amp; Support Center
              </Link>{" "}
              or{" "}
              <Link href="/contact" style={{ color: "#D4AF37" }}>
                Contact Us
              </Link>{" "}
              page anytime.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

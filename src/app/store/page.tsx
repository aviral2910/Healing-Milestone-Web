import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  HeartPulse,
  Lock,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import AuthAwareLogo from "@/components/AuthAwareLogo";
import NavbarActions from "@/components/NavbarActions";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Store — Healing Milestones",
  description:
    "Official Healing Milestones Store. Shop thoughtful everyday safety, privacy, and care products including waterproof Vehicle Safety & Privacy QR Tags.",
  alternates: {
    canonical: "https://healingmilestones.in/store",
  },
  openGraph: {
    title: "Healing Milestones Store",
    description:
      "Smart safety, privacy & everyday care products crafted by Healing Milestones.",
    url: "https://healingmilestones.in/store",
    type: "website",
  },
};

const FLAGSHIP_PERKS = [
  {
    icon: ShieldCheck,
    title: "Masked Privacy Calls",
    detail: "Reachable without exposing your phone or WhatsApp number",
  },
  {
    icon: HeartPulse,
    title: "Emergency ICE Contacts",
    detail: "Instant family contact access if an emergency happens",
  },
  {
    icon: Sparkles,
    title: "Waterproof Vinyl Build",
    detail: "Weatherproof black & gold decal for car & bike windshields",
  },
  {
    icon: Truck,
    title: "Pan-India Dispatch",
    detail: "Instant digital tag + physical delivery (free shipping ₹238+)",
  },
];

const UPCOMING_DROPS = [
  {
    title: "Emergency ICE Wallet Card",
    detail: "Slim metallic-finish medical & family emergency card for wallets.",
  },
  {
    title: "Helmet & Keychain QR Tags",
    detail: "Compact weatherproof safety tags for riders, bags & daily gear.",
  },
  {
    title: "Mindful Wellness Essentials",
    detail: "Thoughtful physical companions for daily gratitude & reflection.",
  },
];

export default function StorePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-white">
      <header className="banner">
        <AuthAwareLogo showConnect={false} />
        <NavbarActions />
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-zinc-800/80">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 55% at 50% 0%, rgba(212, 175, 55, 0.14) 0%, rgba(9, 9, 11, 0) 70%)",
            }}
          />
          <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-14 text-center sm:px-8 sm:pb-16 sm:pt-20">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F5DC84]">
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Official Store &bull; @healingmilestones.store</span>
            </div>

            <h1 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              Thoughtful Products for{" "}
              <span className="text-gold">Everyday Safety &amp; Care</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Practical, privacy-first essentials crafted by Healing Milestones
              to bring peace of mind on the road and in everyday life.
            </p>
          </div>
        </section>

        {/* Flagship Live Product */}
        <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#D4AF37]">
                Available Now
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                Flagship Product
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              In Stock &bull; Ships Across India
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#141418] via-[#0d0d11] to-[#151109] shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Visual Showcase Tile */}
              <div className="relative flex flex-col items-center justify-center border-b border-zinc-800/80 bg-[radial-gradient(circle_at_50%_35%,rgba(212,175,55,0.16),rgba(9,9,11,0.92)_72%)] p-8 sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
                <div className="w-full max-w-[290px] rounded-2xl border border-[#D4AF37]/50 bg-[#09090b] p-5 shadow-[0_18px_45px_rgba(0,0,0,0.7)]">
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3.5">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logo.png"
                        alt="Healing Milestones"
                        className="h-8 w-8 rounded-lg object-contain"
                      />
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[#F5DC84]">
                          Healing Milestones
                        </div>
                        <div className="text-[11px] font-semibold text-zinc-400">
                          Vehicle Safety Tag
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F5DC84]">
                      CAR &amp; BIKE
                    </span>
                  </div>

                  <div className="my-5 flex flex-col items-center">
                    <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-white p-3.5 shadow-[0_0_0_3px_rgba(212,175,55,0.5)]">
                      <QrCode
                        className="h-full w-full text-zinc-950"
                        strokeWidth={1.6}
                      />
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-3 py-1 text-[11px] font-bold text-[#F5DC84]">
                      <Lock className="h-3 w-3" />
                      <span>Scan to Alert Owner &bull; # Hidden</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-gradient-to-r from-[#C89B2B] via-[#F5DC84] to-[#C89B2B] px-3 py-2 text-center text-[10px] font-black uppercase tracking-[0.1em] text-zinc-950">
                    Parking Alert &bull; Masked Call &bull; ICE
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-zinc-400">
                  <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1">
                    Up to 8 Vehicles
                  </span>
                  <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1">
                    Zero Renewal Fee
                  </span>
                </div>
              </div>

              {/* Product Details & CTA */}
              <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-7">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#D4AF37]">
                    <span>Product #01</span>
                    <span className="text-zinc-600">&bull;</span>
                    <span>Car &amp; Bike Safety</span>
                  </div>

                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Vehicle Safety &amp; Privacy QR Tag
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                    Stick a weatherproof black-and-gold QR decal on your car or
                    bike windshield. If your vehicle is blocking someone, lights
                    are left on, a tyre is flat, or in an emergency—anyone can
                    scan to alert or call you while your personal phone number
                    stays private.
                  </p>

                  {/* Price Row */}
                  <div className="mt-6 flex flex-wrap items-baseline gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-5 py-4">
                    <span className="text-3xl font-black tracking-tight text-[#F5DC84] sm:text-4xl">
                      ₹99
                    </span>
                    <span className="text-base font-bold text-zinc-500 line-through">
                      ₹149
                    </span>
                    <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-300">
                      ONE-TIME &bull; NO RENEWAL
                    </span>
                  </div>

                  {/* Perks Grid */}
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {FLAGSHIP_PERKS.map((perk) => {
                      const Icon = perk.icon;
                      return (
                        <div
                          key={perk.title}
                          className="flex items-start gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/45 p-3.5"
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D4AF37]/15 text-[#F5DC84]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white">
                              {perk.title}
                            </div>
                            <p className="mt-0.5 text-xs leading-snug text-zinc-400">
                              {perk.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/tag"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#CE9F2A] via-[#F0D475] to-[#C89B2B] px-6 py-3.5 text-sm font-black text-zinc-950 shadow-[0_8px_28px_rgba(212,175,55,0.3)] transition hover:brightness-105"
                  >
                    <span>Order Vehicle QR Tag</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/tag"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-5 py-3.5 text-sm font-bold text-zinc-200 transition hover:border-[#D4AF37]/50 hover:text-white"
                  >
                    <span>Manage My Tags</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Trust Bar */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                title: "Privacy-First Design",
                desc: "Built to keep personal numbers protected with masked calling & quick alerts.",
              },
              {
                title: "Honest One-Time Pricing",
                desc: "No surprise renewals on your tag—activate in minutes and manage anytime.",
              },
              {
                title: "Direct Support",
                desc: "Operated by GenesisApps in India with dedicated order & setup help.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/35 p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                <div>
                  <div className="text-sm font-bold text-white">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Coming Soon + Instagram Store Banner */}
        <section className="border-t border-zinc-800/80 bg-[#0d0d10]">
          <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-16">
            <div className="text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#D4AF37]">
                Coming Soon
              </p>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                More Essentials <span className="text-gold">In the Works</span>
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
                We’re building a curated line of practical safety and everyday
                care products under Healing Milestones.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {UPCOMING_DROPS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-5"
                >
                  <span className="inline-block rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Coming Soon
                  </span>
                  <h3 className="mt-3 text-base font-bold text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            {/* Follow @healingmilestones.store CTA */}
            <div className="mt-10 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-r from-[#15130c] via-[#111115] to-[#15130c] p-6 text-center sm:flex-row sm:text-left">
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/instagram.svg"
                    alt="Instagram"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-base font-bold text-white">
                    Follow{" "}
                    <span className="text-[#F5DC84]">
                      @healingmilestones.store
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
                    See live product demos, customer setups, and early access to
                    new drops.
                  </p>
                </div>
              </div>

              <a
                href="https://www.instagram.com/healingmilestones.store/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-5 py-2.5 text-sm font-bold text-[#F5DC84] transition hover:bg-[#D4AF37]/25"
              >
                <span>Follow Store Page</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

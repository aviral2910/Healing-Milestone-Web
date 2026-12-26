"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import { useAuth } from "@/contexts/AuthContext";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  IndianRupee,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";

interface PartnerSlab {
  min?: number;
  max: number | null;
  pct: number;
}

interface PartnerSlabProgress {
  mode: "tiered" | "flat" | "none";
  paidAccounts: number;
  currentPercent: number;
  nextPercent: number | null;
  accountsToNextTier: number;
  tierIndex: number;
  slabs: PartnerSlab[];
}

interface PartnerBatch {
  id: string;
  batchNumber: string;
  area?: string | null;
  stickerType?: string | null;
  createdAt?: string | null;
  totalTags: number;
  claimedTags: number;
  unclaimedTags: number;
  uniqueAccountsActivated: number;
  paidAccountsCount: number;
  earnedPaise: number;
}

interface PartnerCommission {
  id: string;
  batchNumber?: string | null;
  maskedTagCode: string;
  planType: string;
  planLabel: string;
  orderAmountPaise: number;
  slabAccountNumber: number;
  commissionPercent: number;
  commissionPaise: number;
  status: "credited" | "reversed";
  createdAt?: string | null;
}

interface PartnerPayout {
  id: string;
  amountPaise: number;
  upiReference?: string | null;
  notes?: string | null;
  paidAt?: string | null;
}

interface PartnerDashboardResponse {
  isDistributor: boolean;
  isInactive?: boolean;
  email?: string;
  partner?: {
    id: string;
    name: string;
    email: string;
    upiId?: string | null;
    commissionMode: "tiered" | "flat" | "none";
    flatPercent: number;
    slabs: PartnerSlab[];
  };
  summary?: {
    batchesCount: number;
    totalTags: number;
    claimedTags: number;
    unclaimedTags: number;
    uniqueAccountsActivated: number;
    paidAccountsCount: number;
    conversionRatePct: number;
    totalEarnedPaise: number;
    totalPaidOutPaise: number;
    pendingPayoutPaise: number;
  };
  slabProgress?: PartnerSlabProgress;
  batches?: PartnerBatch[];
  commissions?: PartnerCommission[];
  payouts?: PartnerPayout[];
}

function formatInrExact(paise: number): string {
  const rs = (paise || 0) / 100;
  return `₹${rs.toLocaleString("en-IN", {
    minimumFractionDigits: rs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function PartnerPortalPage() {
  const { user, loading: authLoading, loginWithGoogle, logout } = useAuth();
  const [data, setData] = useState<PartnerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"batches" | "ledger" | "payouts">(
    "batches"
  );

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/partner/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Could not load partner dashboard (${res.status}).`);
      }
      const json: PartnerDashboardResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load partner portal."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadDashboard();
    } else {
      setData(null);
    }
  }, [user, loadDashboard]);

  if (authLoading) {
    return (
      <AwarenessShell>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
        </div>
      </AwarenessShell>
    );
  }

  if (!user) {
    return (
      <AwarenessShell>
        <div className="mx-auto max-w-md px-5 py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F5DC84]">
            <Award className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-white">
            Distributor Partner Portal
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Sign in with your registered Google account to track your assigned
            sticker batches, unique account activations, Privacy Shield
            upgrades, and live commission payouts.
          </p>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-7 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:brightness-110"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </AwarenessShell>
    );
  }

  if (loading && !data) {
    return (
      <AwarenessShell>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
        </div>
      </AwarenessShell>
    );
  }

  if (error && !data) {
    return (
      <AwarenessShell>
        <div className="mx-auto max-w-md px-5 py-20 text-center">
          <AlertTriangle className="mx-auto h-11 w-11 text-amber-400" />
          <h1 className="mt-4 text-xl font-extrabold text-white">
            Connection Issue
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      </AwarenessShell>
    );
  }

  if (!data?.isDistributor || !data.partner || !data.summary) {
    return (
      <AwarenessShell>
        <div className="mx-auto max-w-md px-5 py-20 text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
          <h1 className="mt-4 text-2xl font-extrabold text-white">
            {data?.isInactive
              ? "Partner Account Paused"
              : "Partner Access Not Active"}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Signed in as{" "}
            <span className="font-semibold text-white">{user.email}</span>.{" "}
            {data?.isInactive
              ? "Your distributor account is currently paused. Please contact the Healing Milestones team."
              : "This email is not registered as a Healing Milestones distributor yet. Ask the admin to add your exact Gmail address."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-check Access</span>
            </button>
            <Link
              href="/tag"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:border-zinc-500"
            >
              <span>My Vehicle Tags</span>
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </AwarenessShell>
    );
  }

  const { partner, summary, slabProgress } = data;
  const batches = data.batches || [];
  const commissions = data.commissions || [];
  const payouts = data.payouts || [];

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
        {/* Partner Identity Banner */}
        <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-gradient-to-b from-zinc-900/95 via-zinc-950 to-zinc-950 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-gradient-to-r from-[#D4AF37]/[0.16] via-[#D4AF37]/[0.06] to-transparent px-5 py-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-3 py-1 text-[11px] font-extrabold text-zinc-950">
                  <Award className="h-3.5 w-3.5" />
                  <span>Official Partner</span>
                </span>
                {slabProgress && slabProgress.mode !== "none" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <TrendingUp className="h-3 w-3" />
                    <span>Current Rate: {slabProgress.currentPercent}%</span>
                  </span>
                )}
              </div>
              <h1 className="text-xl font-extrabold text-white">
                {partner.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-400">
                <span>{partner.email}</span>
                {partner.upiId && (
                  <span className="inline-flex items-center gap-1 font-mono text-[#F5DC84]">
                    <Wallet className="h-3 w-3 text-[#D4AF37]" />
                    UPI: {partner.upiId}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadDashboard()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* 4 Top KPIs */}
          <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                Unique Accounts
              </p>
              <p className="mt-1 text-2xl font-black text-emerald-400">
                {summary.uniqueAccountsActivated}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {summary.claimedTags} / {summary.totalTags} stickers claimed
              </p>
            </div>

            <div className="p-4">
              <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                Paid Privacy Shield
              </p>
              <p className="mt-1 text-2xl font-black text-[#F5DC84]">
                {summary.paidAccountsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {summary.conversionRatePct}% of activated accounts
              </p>
            </div>

            <div className="p-4">
              <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                Total Earned
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-emerald-300">
                {formatInrExact(summary.totalEarnedPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Credited instantly on payment
              </p>
            </div>

            <div className="p-4">
              <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                Pending Payout
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-amber-300">
                {formatInrExact(summary.pendingPayoutPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Paid out: {formatInrExact(summary.totalPaidOutPaise)}
              </p>
            </div>
          </div>
        </div>

        {/* Incremental Commission Slab Progress Bar */}
        {slabProgress && slabProgress.mode === "tiered" && (
          <div className="rounded-3xl border border-[#D4AF37]/25 bg-zinc-900/75 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#F5DC84] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Incremental Commission Ladder</span>
                </p>
                <p className="mt-0.5 text-xs text-zinc-300">
                  {slabProgress.nextPercent !== null ? (
                    <>
                      You earn{" "}
                      <strong className="text-[#F5DC84]">
                        {slabProgress.currentPercent}%
                      </strong>{" "}
                      on your next sale &mdash;{" "}
                      <strong className="text-emerald-300">
                        {slabProgress.accountsToNextTier} more paid{" "}
                        {slabProgress.accountsToNextTier === 1
                          ? "account"
                          : "accounts"}
                      </strong>{" "}
                      to unlock{" "}
                      <strong className="text-[#F5DC84]">
                        {slabProgress.nextPercent}%
                      </strong>
                      !
                    </>
                  ) : (
                    <>
                      Top tier unlocked! You earn{" "}
                      <strong className="text-emerald-300">
                        {slabProgress.currentPercent}%
                      </strong>{" "}
                      on every new Privacy Shield account.
                    </>
                  )}
                </p>
              </div>
              <span className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-zinc-300">
                {slabProgress.paidAccounts} Paid Accounts
              </span>
            </div>

            {/* Visual Tier-to-Next-Tier Progress Bar */}
            {(() => {
              const activeSlab = slabProgress.slabs?.[slabProgress.tierIndex];
              const isTopTier = slabProgress.nextPercent === null;
              const tierFloor = Math.max(0, (activeSlab?.min ?? 1) - 1);
              const tierCeiling =
                activeSlab?.max ?? slabProgress.paidAccounts;
              const span = Math.max(1, tierCeiling - tierFloor);
              const inTier = Math.max(
                0,
                Math.min(span, slabProgress.paidAccounts - tierFloor)
              );
              const fillPct = isTopTier
                ? 100
                : Math.round((inTier / span) * 100);

              return (
                <div className="mt-4 rounded-2xl border border-white/[0.06] bg-zinc-950/75 px-4 py-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#F5DC84]">
                      Tier {slabProgress.tierIndex + 1} (
                      {slabProgress.currentPercent}%)
                    </span>
                    <span className="text-zinc-400">
                      {isTopTier
                        ? "100% · Max Tier Reached"
                        : `${slabProgress.paidAccounts} / ${tierCeiling} accounts (${fillPct}%)`}
                    </span>
                    <span className="text-emerald-300">
                      {isTopTier
                        ? `${slabProgress.currentPercent}% Active`
                        : `Tier ${slabProgress.tierIndex + 2} (${slabProgress.nextPercent}%)`}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isTopTier
                          ? "bg-gradient-to-r from-emerald-500 to-emerald-300"
                          : "bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-emerald-400"
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {slabProgress.slabs.map((s, idx) => {
                const isActive = idx === slabProgress.tierIndex;
                const isCompleted = idx < slabProgress.tierIndex;
                const rangeLabel = s.max
                  ? `${s.min ?? 1}–${s.max} accounts`
                  : `${s.min ?? 1}+ accounts`;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-3 transition ${
                      isActive
                        ? "border-[#D4AF37] bg-[#D4AF37]/15 shadow-[0_0_20px_rgba(212,175,55,0.12)]"
                        : isCompleted
                          ? "border-emerald-500/40 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-950/70"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                        Tier {idx + 1}
                      </span>
                      {isCompleted && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      {isActive && (
                        <span className="rounded-full bg-[#D4AF37] px-1.5 py-0.2 text-[9px] font-extrabold text-zinc-950 uppercase">
                          Active
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1 text-xl font-black ${
                        isActive
                          ? "text-[#F5DC84]"
                          : isCompleted
                            ? "text-emerald-300"
                            : "text-zinc-300"
                      }`}
                    >
                      {s.pct}%
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {rangeLabel}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-[11px] text-zinc-500">
              Earned on each unique buyer&apos;s initial Privacy Shield plan
              (Shield Plus ₹99 · Shield Pro ₹199 · Shield Ultra ₹449). Giving
              multiple stickers to the same user counts as 1 unique account.
            </p>
          </div>
        )}

        {/* Section Tabs */}
        <div className="inline-flex flex-wrap rounded-full border border-zinc-800 bg-zinc-950 p-1">
          {(
            [
              {
                id: "batches",
                label: `My Batches (${batches.length})`,
                icon: Package,
              },
              {
                id: "ledger",
                label: `Commissions (${commissions.length})`,
                icon: ShieldCheck,
              },
              {
                id: "payouts",
                label: `Payouts (${payouts.length})`,
                icon: IndianRupee,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const selected = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                  selected
                    ? "bg-[#D4AF37] text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: My Assigned Batches */}
        {activeTab === "batches" && (
          <div className="space-y-3">
            {batches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center text-xs text-zinc-400">
                No sticker batches assigned to your account yet. Once Healing
                Milestones assigns your envelope batch, it will appear here
                automatically.
              </div>
            ) : (
              batches.map((b) => {
                const actPct =
                  b.totalTags > 0
                    ? Math.round((b.claimedTags / b.totalTags) * 100)
                    : 0;
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-extrabold text-[#F5DC84]">
                          {b.batchNumber}
                        </span>
                        {b.stickerType && (
                          <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300">
                            {b.stickerType}
                          </span>
                        )}
                        {b.area && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                            <MapPin className="h-3 w-3 text-sky-400" />
                            {b.area}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        Assigned {formatShortDate(b.createdAt)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Stickers Claimed
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold text-white">
                          {b.claimedTags} / {b.totalTags}{" "}
                          <span className="text-[11px] font-bold text-emerald-400">
                            ({actPct}%)
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Unique Accounts
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-emerald-400">
                          <Users className="h-3.5 w-3.5" />
                          <span>{b.uniqueAccountsActivated}</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Paid Shield
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#F5DC84]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{b.paidAccountsCount}</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Earned
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-300">
                          {formatInrExact(b.earnedPaise)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Privacy-Safe Commission Ledger */}
        {activeTab === "ledger" && (
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/75">
            {commissions.length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-400">
                No Privacy Shield upgrades credited yet. When customers scan
                your stickers and unlock Privacy Shield, each sale appears here
                instantly!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-800 bg-zinc-950/80 text-[10px] text-zinc-400 uppercase">
                    <tr>
                      <th className="px-4 py-3">Acct #</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Tag / Batch</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3 text-right">Earned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {commissions.map((c) => (
                      <tr
                        key={c.id}
                        className={
                          c.status === "reversed"
                            ? "opacity-50 line-through"
                            : ""
                        }
                      >
                        <td className="px-4 py-3 font-mono font-bold text-zinc-400">
                          #{c.slabAccountNumber}
                        </td>
                        <td className="px-4 py-3 text-zinc-300">
                          {formatShortDate(c.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-white">
                            {c.maskedTagCode}
                          </span>
                          {c.batchNumber && (
                            <span className="ml-1.5 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                              {c.batchNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-zinc-200">
                          {c.planLabel}{" "}
                          <span className="text-zinc-500">
                            ({formatInrExact(c.orderAmountPaise)})
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-[#F5DC84]">
                          {c.commissionPercent}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-extrabold text-emerald-300">
                          {formatInrExact(c.commissionPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Payout History */}
        {activeTab === "payouts" && (
          <div className="space-y-2.5">
            {payouts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center text-xs text-zinc-400">
                No payouts settled yet. Your pending balance is{" "}
                <strong className="text-amber-300">
                  {formatInrExact(summary.pendingPayoutPaise)}
                </strong>
                .
              </div>
            ) : (
              payouts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/75 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-emerald-300">
                        {formatInrExact(p.amountPaise)}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        Paid
                      </span>
                    </div>
                    {p.upiReference && (
                      <p className="font-mono text-[11px] text-zinc-400">
                        UPI Ref: {p.upiReference}
                      </p>
                    )}
                    {p.notes && (
                      <p className="text-[11px] text-zinc-500">{p.notes}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    {formatShortDate(p.paidAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AwarenessShell>
  );
}

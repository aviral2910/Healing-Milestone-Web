"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  IndianRupee,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const PARTNER_URL = "https://healingmilestones.in/partner";

export interface CommissionSlab {
  min?: number;
  max: number | null;
  pct: number;
}

export interface SlabProgressInfo {
  mode: "tiered" | "flat" | "none";
  paidAccounts: number;
  currentPercent: number;
  nextPercent: number | null;
  accountsToNextTier: number;
  tierIndex: number;
  slabs: CommissionSlab[];
}

export interface DistributorBatchPerf {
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

export interface DistributorSummary {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  upiId?: string | null;
  commissionMode: "tiered" | "flat" | "none";
  flatPercent: number;
  slabs: CommissionSlab[];
  isActive: boolean;
  hasSignedInAccount?: boolean;
  notes?: string | null;
  createdAt?: string | null;
  batchesCount: number;
  totalTags: number;
  claimedTags: number;
  unclaimedTags: number;
  uniqueAccountsActivated: number;
  paidAccountsCount: number;
  conversionRatePct: number;
  grossAttributedPaise: number;
  totalEarnedPaise: number;
  totalPaidOutPaise: number;
  pendingPayoutPaise: number;
  slabProgress: SlabProgressInfo;
  batches: DistributorBatchPerf[];
}

interface CommissionEntry {
  id: string;
  orderId: string;
  batchNumber?: string | null;
  sourceTagCode?: string | null;
  planType: string;
  planLabel: string;
  orderAmountPaise: number;
  slabAccountNumber: number;
  commissionPercent: number;
  commissionPaise: number;
  status: "credited" | "reversed";
  buyerName?: string | null;
  buyerEmail?: string | null;
  createdAt?: string | null;
}

interface PayoutEntry {
  id: string;
  amountPaise: number;
  upiReference?: string | null;
  notes?: string | null;
  paidByEmail?: string | null;
  paidAt?: string | null;
}

interface UserSearchMatch {
  id: string;
  email: string;
  displayName?: string | null;
  username?: string | null;
  phone?: string | null;
  profilePicture?: string | null;
  alreadyDistributor: boolean;
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_SLABS: CommissionSlab[] = [
  { max: 10, pct: 10 },
  { max: 25, pct: 15 },
  { max: 50, pct: 20 },
  { max: null, pct: 25 },
];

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

export function DistributorsSubPanel({
  user,
  isSuperAdmin,
  distributors: externalDistributors,
  loading: externalLoading,
  onReload: externalOnReload,
  onStatusMsg,
}: {
  user: User | null;
  isSuperAdmin: boolean;
  distributors?: DistributorSummary[];
  loading?: boolean;
  onReload?: () => Promise<void>;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [internalDistributors, setInternalDistributors] = useState<
    DistributorSummary[]
  >([]);
  const [internalLoading, setInternalLoading] = useState(false);

  const loadInternalDistributors = useCallback(async () => {
    if (!user) return;
    setInternalLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/distributors`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error(`Failed to load distributors (${res.status}).`);
      }
      const data = await res.json();
      setInternalDistributors(
        Array.isArray(data.distributors) ? data.distributors : []
      );
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error ? err.message : "Could not load distributors.",
      });
    } finally {
      setInternalLoading(false);
    }
  }, [user, onStatusMsg]);

  useEffect(() => {
    if (externalDistributors === undefined) {
      void loadInternalDistributors();
    }
  }, [externalDistributors, loadInternalDistributors]);

  const distributors = externalDistributors ?? internalDistributors;
  const loading = externalLoading ?? internalLoading;
  const onReload = externalOnReload ?? loadInternalDistributors;

  const [copiedUrl, setCopiedUrl] = useState(false);

  // Add / Edit Distributor Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingDist, setEditingDist] = useState<DistributorSummary | null>(
    null
  );
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [upiInput, setUpiInput] = useState("");
  const [modeInput, setModeInput] = useState<"tiered" | "flat" | "none">(
    "tiered"
  );
  const [flatPctInput, setFlatPctInput] = useState(15);
  const [slabsInput, setSlabsInput] = useState<CommissionSlab[]>(DEFAULT_SLABS);
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [notesInput, setNotesInput] = useState("");
  const [savingForm, setSavingForm] = useState(false);

  // Live DB User Search inside Add Distributor modal
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<UserSearchMatch[]>(
    []
  );
  const [userSearching, setUserSearching] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [matchedUser, setMatchedUser] = useState<UserSearchMatch | null>(null);

  // Expanded detail ledger per distributor
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailCommissions, setDetailCommissions] = useState<CommissionEntry[]>(
    []
  );
  const [detailPayouts, setDetailPayouts] = useState<PayoutEntry[]>([]);

  // Record Payout Modal
  const [payoutTarget, setPayoutTarget] = useState<DistributorSummary | null>(
    null
  );
  const [payoutRupees, setPayoutRupees] = useState("");
  const [payoutUpiRef, setPayoutUpiRef] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");
  const [savingPayout, setSavingPayout] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const loadDetails = useCallback(
    async (distId: string) => {
      if (!user) return;
      setDetailLoading(true);
      try {
        const token = await user.getIdToken();
        const res = await fetch(
          `${API_BASE}/admin/distributors/${encodeURIComponent(distId)}/details`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) {
          const data = await res.json();
          setDetailCommissions(
            Array.isArray(data.commissions) ? data.commissions : []
          );
          setDetailPayouts(Array.isArray(data.payouts) ? data.payouts : []);
        }
      } finally {
        setDetailLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (expandedId) {
      void loadDetails(expandedId);
    }
  }, [expandedId, loadDetails]);

  // Debounced search of existing signed-in users from DB when adding a distributor
  useEffect(() => {
    if (!formOpen || editingDist || !user) {
      setUserSearchResults([]);
      setUserSearching(false);
      return;
    }
    const q = userSearchQuery.trim();
    if (q.length < 2) {
      setUserSearchResults([]);
      setUserSearching(false);
      return;
    }
    // Skip re-querying if input already matches the selected user's email
    if (matchedUser && q.toLowerCase() === matchedUser.email.toLowerCase()) {
      setUserSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setUserSearching(true);
      try {
        const token = await user.getIdToken();
        const res = await fetch(
          `${API_BASE}/admin/distributors/user-search?q=${encodeURIComponent(q)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!cancelled && res.ok) {
          const data = await res.json();
          setUserSearchResults(Array.isArray(data.users) ? data.users : []);
        }
      } catch {
        if (!cancelled) setUserSearchResults([]);
      } finally {
        if (!cancelled) setUserSearching(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [formOpen, editingDist, user, userSearchQuery, matchedUser]);

  const openCreateModal = () => {
    setEditingDist(null);
    setNameInput("");
    setEmailInput("");
    setUserSearchQuery("");
    setUserSearchResults([]);
    setUserDropdownOpen(false);
    setMatchedUser(null);
    setPhoneInput("");
    setUpiInput("");
    setModeInput("tiered");
    setFlatPctInput(15);
    setSlabsInput(DEFAULT_SLABS.map((s) => ({ ...s })));
    setIsActiveInput(true);
    setNotesInput("");
    setFormOpen(true);
  };

  const openEditModal = (d: DistributorSummary) => {
    setEditingDist(d);
    setNameInput(d.name);
    setEmailInput(d.email);
    setUserSearchQuery(d.email);
    setUserSearchResults([]);
    setUserDropdownOpen(false);
    setMatchedUser(null);
    setPhoneInput(d.phone || "");
    setUpiInput(d.upiId || "");
    setModeInput(d.commissionMode);
    setFlatPctInput(d.flatPercent || 0);
    setSlabsInput(
      d.slabs && d.slabs.length > 0
        ? d.slabs.map((s) => ({ max: s.max, pct: s.pct }))
        : DEFAULT_SLABS.map((s) => ({ ...s }))
    );
    setIsActiveInput(d.isActive);
    setNotesInput(d.notes || "");
    setFormOpen(true);
  };

  const handleSaveDistributor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!editingDist && !SIMPLE_EMAIL_RE.test(emailInput.trim())) {
      onStatusMsg({
        type: "err",
        text: "Select a signed-in user from the search list or enter a valid Gmail address to pre-add.",
      });
      return;
    }
    const phoneDigits = phoneInput.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      onStatusMsg({
        type: "err",
        text: "Please enter a valid 10-digit phone number for the distributor.",
      });
      return;
    }
    setSavingForm(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const bodyPayload = {
        ...(editingDist ? {} : { email: emailInput.trim().toLowerCase() }),
        name: nameInput.trim(),
        phone: phoneInput.trim(),
        upiId: upiInput.trim() || null,
        commissionMode: modeInput,
        flatPercent: Number(flatPctInput) || 0,
        slabs:
          modeInput === "tiered"
            ? slabsInput.map((s, idx) => ({
                max: idx === slabsInput.length - 1 ? null : s.max,
                pct: Number(s.pct) || 0,
              }))
            : undefined,
        ...(editingDist ? { isActive: isActiveInput } : {}),
        notes: notesInput.trim() || null,
      };
      const url = editingDist
        ? `${API_BASE}/admin/distributors/${encodeURIComponent(editingDist.id)}`
        : `${API_BASE}/admin/distributors`;
      const res = await fetch(url, {
        method: editingDist ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setFormOpen(false);
      await onReload();
      onStatusMsg({
        type: "ok",
        text: editingDist
          ? `Updated distributor ${nameInput.trim()}.`
          : `Added distributor ${nameInput.trim()} (${emailInput.trim().toLowerCase()}). They can sign in at /partner!`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error ? err.message : "Could not save distributor.",
      });
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteDistributor = async (d: DistributorSummary) => {
    if (
      !user ||
      !window.confirm(
        `Delete distributor "${d.name}" (${d.email})? Any assigned batches will be unlinked.`
      )
    ) {
      return;
    }
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distributors/${encodeURIComponent(d.id)}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      if (expandedId === d.id) setExpandedId(null);
      await onReload();
      onStatusMsg({ type: "ok", text: `Deleted distributor ${d.name}.` });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error ? err.message : "Could not delete distributor.",
      });
    }
  };

  const openPayoutModal = (d: DistributorSummary) => {
    setPayoutTarget(d);
    const pendingRs = (d.pendingPayoutPaise || 0) / 100;
    setPayoutRupees(pendingRs > 0 ? String(Number(pendingRs.toFixed(2))) : "");
    setPayoutUpiRef("");
    setPayoutNotes("");
    setCopiedUpi(false);
  };

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !payoutTarget) return;
    const rupeesNum = parseFloat(payoutRupees);
    if (!Number.isFinite(rupeesNum) || rupeesNum < 1) {
      onStatusMsg({ type: "err", text: "Enter a valid payout amount (₹1+)." });
      return;
    }
    setSavingPayout(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distributors/${encodeURIComponent(payoutTarget.id)}/payouts`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amountPaise: Math.round(rupeesNum * 100),
            upiReference: payoutUpiRef.trim() || null,
            notes: payoutNotes.trim() || null,
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      const targetId = payoutTarget.id;
      setPayoutTarget(null);
      await onReload();
      if (expandedId === targetId) await loadDetails(targetId);
      onStatusMsg({
        type: "ok",
        text: `Recorded ₹${rupeesNum.toLocaleString("en-IN")} payout for ${payoutTarget.name}.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not record payout.",
      });
    } finally {
      setSavingPayout(false);
    }
  };

  const handleDeletePayout = async (distId: string, payoutId: string) => {
    if (!user || !window.confirm("Remove this payout record?")) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distributors/${encodeURIComponent(distId)}/payouts/${encodeURIComponent(payoutId)}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        await onReload();
        await loadDetails(distId);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleCommissionStatus = async (
    distId: string,
    c: CommissionEntry
  ) => {
    if (!user) return;
    const nextStatus = c.status === "credited" ? "reversed" : "credited";
    const msg =
      nextStatus === "reversed"
        ? `Reverse this ${formatInrExact(c.commissionPaise)} commission (e.g. order refunded)?`
        : `Restore this ${formatInrExact(c.commissionPaise)} commission back to credited?`;
    if (!window.confirm(msg)) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distributors/commissions/${encodeURIComponent(c.id)}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (res.ok) {
        await onReload();
        await loadDetails(distId);
      }
    } catch {
      // ignore
    }
  };

  const totals = distributors.reduce(
    (acc, d) => {
      acc.uniqueAccts += d.uniqueAccountsActivated;
      acc.paidAccts += d.paidAccountsCount;
      acc.earnedPaise += d.totalEarnedPaise;
      acc.pendingPaise += d.pendingPayoutPaise;
      return acc;
    },
    { uniqueAccts: 0, paidAccts: 0, earnedPaise: 0, pendingPaise: 0 }
  );

  return (
    <div className="space-y-4">
      {/* Top Partner Portal Link & Add Distributor Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-r from-[#D4AF37]/10 via-zinc-900/90 to-zinc-950 p-4">
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-[#F5DC84]">
            Distributor Partner Portal (Google Sign-In · No Admin Passcode)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
              {PARTNER_URL}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(PARTNER_URL);
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 1800);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]/50 hover:text-white"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#D4AF37]" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Distributor</span>
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void onReload()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Active Partners
          </div>
          <div className="mt-1 text-2xl font-extrabold text-white">
            {distributors.filter((d) => d.isActive).length}
          </div>
          <div className="text-[10px] text-zinc-500">
            {distributors.length} total registered
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Unique Accounts
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">
            {totals.uniqueAccts}
          </div>
          <div className="text-[10px] text-zinc-500">
            Deduplicated across multi-envelope users
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Initial Shield Sales
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#F5DC84]">
            {totals.paidAccts}
          </div>
          <div className="text-[10px] text-zinc-500">
            {totals.uniqueAccts > 0
              ? `${Math.round((totals.paidAccts / totals.uniqueAccts) * 100)}% conversion`
              : "0% conversion"}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Pending Payouts
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-300">
            {formatInrExact(totals.pendingPaise)}
          </div>
          <div className="text-[10px] text-zinc-500">
            of {formatInrExact(totals.earnedPaise)} earned total
          </div>
        </div>
      </div>

      {/* Distributors List */}
      {distributors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-[#D4AF37]/70" />
          <p className="mt-3 text-sm font-extrabold text-white">
            No Distributors Registered Yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
            Add your car-wash, detailing, helmet shop, or campus partners here
            with their Gmail address, then assign Distribution Batches to them
            to auto-track incremental 10% → 15% → 20% → 25% commissions.
          </p>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Distributor</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {distributors.map((d) => {
            const isExpanded = expandedId === d.id;
            const slabLabel =
              d.commissionMode === "none"
                ? "0% (Free Partner)"
                : d.commissionMode === "flat"
                  ? `Flat ${d.flatPercent}%`
                  : `Tier ${d.slabProgress.tierIndex + 1} · ${d.slabProgress.currentPercent}%`;

            return (
              <div
                key={d.id}
                className={`overflow-hidden rounded-2xl border transition ${
                  d.isActive
                    ? "border-zinc-800 bg-zinc-900/75 hover:border-[#D4AF37]/35"
                    : "border-zinc-800/60 bg-zinc-950/60 opacity-70"
                }`}
              >
                <div className="space-y-3 p-4">
                  {/* Top Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-[220px] flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-white">
                          {d.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            d.commissionMode === "none"
                              ? "border border-zinc-700 bg-zinc-900 text-zinc-400"
                              : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F5DC84]"
                          }`}
                        >
                          <Award className="h-3 w-3" />
                          <span>{slabLabel}</span>
                        </span>
                        {!d.isActive && (
                          <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
                            Inactive
                          </span>
                        )}
                        {d.isActive && d.hasSignedInAccount === false && (
                          <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            Awaiting Sign-In
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3 text-zinc-500" />
                          {d.email}
                        </span>
                        {d.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-zinc-500" />
                            {d.phone}
                          </span>
                        )}
                        {d.upiId && (
                          <span className="inline-flex items-center gap-1 font-mono text-[#F5DC84]/90">
                            <Wallet className="h-3 w-3 text-[#D4AF37]" />
                            {d.upiId}
                          </span>
                        )}
                      </div>
                      {d.notes && (
                        <p className="text-[11px] text-zinc-500">{d.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => openPayoutModal(d)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-extrabold text-emerald-300 ring-1 ring-emerald-500/35 transition hover:bg-emerald-500/25"
                        >
                          <IndianRupee className="h-3.5 w-3.5" />
                          <span>Record Payout</span>
                        </button>
                      )}
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => openEditModal(d)}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-[#D4AF37]/50 hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : d.id)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-zinc-500 hover:text-white"
                      >
                        <span>{isExpanded ? "Hide Ledger" : "Ledger"}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                      <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                        Assigned QRs
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold text-white">
                        {d.totalTags}{" "}
                        <span className="text-[11px] font-normal text-zinc-500">
                          ({d.batchesCount}{" "}
                          {d.batchesCount === 1 ? "batch" : "batches"})
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                      <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                        Unique Accounts
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold text-emerald-400">
                        {d.uniqueAccountsActivated}{" "}
                        <span className="text-[11px] font-normal text-zinc-500">
                          ({d.claimedTags} QRs)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                      <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                        Paid Shield
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#F5DC84]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{d.paidAccountsCount}</span>
                        <span className="text-[11px] font-normal text-zinc-400">
                          ({d.conversionRatePct}%)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                      <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                        Earned
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-300">
                        {formatInrExact(d.totalEarnedPaise)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                      <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                        Pending Payout
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-extrabold text-amber-300">
                        {formatInrExact(d.pendingPayoutPaise)}{" "}
                        <span className="text-[10px] font-normal text-zinc-500">
                          (Paid {formatInrExact(d.totalPaidOutPaise)})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tier-to-Next-Tier Progress Bar (Incremental Mode Only — hidden for Flat / 0%) */}
                  {d.commissionMode === "tiered" &&
                    d.slabProgress?.mode === "tiered" &&
                    (() => {
                      const sp = d.slabProgress;
                      const activeSlab = sp.slabs?.[sp.tierIndex];
                      const isTopTier = sp.nextPercent === null;
                      const tierFloor = Math.max(
                        0,
                        (activeSlab?.min ?? 1) - 1
                      );
                      const tierCeiling = activeSlab?.max ?? sp.paidAccounts;
                      const span = Math.max(1, tierCeiling - tierFloor);
                      const inTier = Math.max(
                        0,
                        Math.min(span, sp.paidAccounts - tierFloor)
                      );
                      const fillPct = isTopTier
                        ? 100
                        : Math.round((inTier / span) * 100);

                      return (
                        <div className="rounded-xl border border-[#D4AF37]/20 bg-zinc-950/70 px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-zinc-200">
                              {isTopTier ? (
                                <>
                                  Top Tier Unlocked (
                                  <strong className="text-emerald-300">
                                    {sp.currentPercent}%
                                  </strong>
                                  )
                                </>
                              ) : (
                                <>
                                  Tier {sp.tierIndex + 1} (
                                  <strong className="text-[#F5DC84]">
                                    {sp.currentPercent}%
                                  </strong>
                                  ) &rarr; Tier {sp.tierIndex + 2} (
                                  <strong className="text-emerald-300">
                                    {sp.nextPercent}%
                                  </strong>
                                  )
                                </>
                              )}
                            </span>
                            <span className="text-[11px] font-semibold text-zinc-400">
                              {isTopTier ? (
                                <span className="text-emerald-300">
                                  {sp.paidAccounts} paid accounts
                                </span>
                              ) : (
                                <>
                                  <strong className="text-white">
                                    {sp.paidAccounts} / {tierCeiling}
                                  </strong>{" "}
                                  &bull;{" "}
                                  <span className="text-[#F5DC84]">
                                    {sp.accountsToNextTier} more to unlock{" "}
                                    {sp.nextPercent}%
                                  </span>
                                </>
                              )}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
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
                </div>

                {/* Expanded Ledger & Payout Details */}
                {isExpanded && (
                  <div className="space-y-4 border-t border-zinc-800 bg-zinc-950/80 p-4">
                    {detailLoading ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
                      </div>
                    ) : (
                      <>
                        {/* Assigned Batches */}
                        <div>
                          <p className="mb-2 text-[11px] font-extrabold tracking-wider text-zinc-400 uppercase">
                            Assigned Distribution Batches ({d.batches.length})
                          </p>
                          {d.batches.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              No batches assigned yet — assign one from the
                              Distribution Batches tab.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {d.batches.map((b) => (
                                <div
                                  key={b.id}
                                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs"
                                >
                                  <span className="font-mono font-extrabold text-[#F5DC84]">
                                    {b.batchNumber}
                                  </span>
                                  {b.area && (
                                    <span className="ml-1.5 text-[11px] text-zinc-400">
                                      · {b.area}
                                    </span>
                                  )}
                                  <div className="mt-0.5 text-[11px] text-zinc-400">
                                    {b.totalTags} QRs ·{" "}
                                    <strong className="text-emerald-300">
                                      {b.uniqueAccountsActivated} accounts
                                    </strong>{" "}
                                    ·{" "}
                                    <strong className="text-[#F5DC84]">
                                      {b.paidAccountsCount} paid
                                    </strong>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Commission Ledger */}
                        <div>
                          <p className="mb-2 text-[11px] font-extrabold tracking-wider text-zinc-400 uppercase">
                            Commission Ledger ({detailCommissions.length})
                          </p>
                          {detailCommissions.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              No Privacy Shield sales attributed yet.
                            </p>
                          ) : (
                            <div className="overflow-x-auto rounded-xl border border-zinc-800">
                              <table className="w-full text-left text-xs">
                                <thead className="border-b border-zinc-800 bg-zinc-900/90 text-[10px] text-zinc-400 uppercase">
                                  <tr>
                                    <th className="px-3 py-2">#</th>
                                    <th className="px-3 py-2">Date</th>
                                    <th className="px-3 py-2">Buyer / Tag</th>
                                    <th className="px-3 py-2">Plan</th>
                                    <th className="px-3 py-2">Rate</th>
                                    <th className="px-3 py-2">Earned</th>
                                    {isSuperAdmin && (
                                      <th className="px-3 py-2 text-right">
                                        Action
                                      </th>
                                    )}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-800/70">
                                  {detailCommissions.map((c) => (
                                    <tr
                                      key={c.id}
                                      className={
                                        c.status === "reversed"
                                          ? "opacity-50 line-through"
                                          : ""
                                      }
                                    >
                                      <td className="px-3 py-2 font-mono text-zinc-400">
                                        #{c.slabAccountNumber}
                                      </td>
                                      <td className="px-3 py-2 text-zinc-300">
                                        {formatShortDate(c.createdAt)}
                                      </td>
                                      <td className="px-3 py-2">
                                        <div className="font-semibold text-white">
                                          {c.buyerName || c.buyerEmail || "User"}
                                        </div>
                                        <div className="font-mono text-[10px] text-zinc-400">
                                          {c.sourceTagCode || "—"}
                                          {c.batchNumber
                                            ? ` · ${c.batchNumber}`
                                            : ""}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2 text-zinc-200">
                                        {c.planLabel} (
                                        {formatInrExact(c.orderAmountPaise)})
                                      </td>
                                      <td className="px-3 py-2 font-bold text-[#F5DC84]">
                                        {c.commissionPercent}%
                                      </td>
                                      <td className="px-3 py-2 font-mono font-extrabold text-emerald-300">
                                        {formatInrExact(c.commissionPaise)}
                                      </td>
                                      {isSuperAdmin && (
                                        <td className="px-3 py-2 text-right">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleToggleCommissionStatus(
                                                d.id,
                                                c
                                              )
                                            }
                                            className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-amber-400 hover:text-amber-200"
                                          >
                                            <RotateCcw className="h-3 w-3" />
                                            <span>
                                              {c.status === "credited"
                                                ? "Reverse"
                                                : "Restore"}
                                            </span>
                                          </button>
                                        </td>
                                      )}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* Payout History */}
                        <div>
                          <p className="mb-2 text-[11px] font-extrabold tracking-wider text-zinc-400 uppercase">
                            Payout History ({detailPayouts.length})
                          </p>
                          {detailPayouts.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              No payouts recorded yet.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {detailPayouts.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono font-extrabold text-emerald-300">
                                      {formatInrExact(p.amountPaise)}
                                    </span>
                                    <span className="text-zinc-400">
                                      on {formatShortDate(p.paidAt)}
                                    </span>
                                    {p.upiReference && (
                                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                                        UPI: {p.upiReference}
                                      </span>
                                    )}
                                    {p.notes && (
                                      <span className="text-[11px] text-zinc-400">
                                        · {p.notes}
                                      </span>
                                    )}
                                  </div>
                                  {isSuperAdmin && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleDeletePayout(d.id, p.id)
                                      }
                                      className="rounded-lg p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                                      title="Delete payout record"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {isSuperAdmin &&
                          detailCommissions.length === 0 &&
                          detailPayouts.length === 0 && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteDistributor(d)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/20"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Delete Distributor</span>
                              </button>
                            </div>
                          )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Distributor Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !savingForm && setFormOpen(false)}
        >
          <form
            onSubmit={handleSaveDistributor}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#D4AF37]/30 bg-[#121216] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-gradient-to-r from-[#D4AF37]/20 via-[#D4AF37]/8 to-transparent px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {editingDist ? `Edit ${editingDist.name}` : "Add Distributor"}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  They sign in with this Gmail at /partner — zero admin access.
                </p>
              </div>
              <button
                type="button"
                disabled={savingForm}
                onClick={() => setFormOpen(false)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 p-5">
              {/* Smart User Search + Pre-Add Gmail Field */}
              {!editingDist ? (
                <div className="relative">
                  <label className="mb-1 flex items-center justify-between text-[11px] font-bold text-zinc-300">
                    <span>Search Signed-In User or Enter Gmail *</span>
                    {matchedUser ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                        <UserCheck className="h-3 w-3" />
                        <span>Signed-Up Account</span>
                      </span>
                    ) : SIMPLE_EMAIL_RE.test(emailInput.trim()) ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                        <UserPlus className="h-3 w-3" />
                        <span>Pre-Add (Will Sign In Later)</span>
                      </span>
                    ) : null}
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      required
                      value={userSearchQuery}
                      onFocus={() => setUserDropdownOpen(true)}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUserSearchQuery(val);
                        setEmailInput(val.trim().toLowerCase());
                        setMatchedUser(null);
                        setUserDropdownOpen(true);
                      }}
                      placeholder="Search by name, Gmail, or phone — or type a new Gmail..."
                      className={`w-full rounded-xl border bg-zinc-950 py-2.5 pr-9 pl-9 text-xs text-white placeholder-zinc-500 focus:outline-none ${
                        matchedUser
                          ? "border-emerald-500/60 focus:border-emerald-400"
                          : "border-zinc-700 focus:border-[#D4AF37]"
                      }`}
                    />
                    {userSearching ? (
                      <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#D4AF37]" />
                    ) : userSearchQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setUserSearchQuery("");
                          setEmailInput("");
                          setMatchedUser(null);
                          setUserSearchResults([]);
                        }}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-zinc-500 hover:text-white"
                        aria-label="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {/* Live DB Results + Pre-add Fallback Dropdown */}
                  {userDropdownOpen &&
                    userSearchQuery.trim().length >= 2 &&
                    !matchedUser && (
                      <div className="mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-zinc-700/90 bg-zinc-950 p-1.5 shadow-2xl">
                        {userSearching && userSearchResults.length === 0 ? (
                          <div className="flex items-center justify-center gap-2 py-4 text-xs text-zinc-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />
                            <span>Searching registered accounts...</span>
                          </div>
                        ) : (
                          <>
                            {userSearchResults.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                disabled={u.alreadyDistributor}
                                onClick={() => {
                                  setMatchedUser(u);
                                  setEmailInput(u.email);
                                  setUserSearchQuery(u.email);
                                  if (!nameInput.trim() && u.displayName) {
                                    setNameInput(u.displayName);
                                  }
                                  if (!phoneInput.trim() && u.phone) {
                                    setPhoneInput(u.phone);
                                  }
                                  setUserDropdownOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition ${
                                  u.alreadyDistributor
                                    ? "cursor-not-allowed opacity-50"
                                    : "hover:bg-zinc-900"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/12 text-[11px] font-extrabold text-[#F5DC84]">
                                    {(
                                      u.displayName ||
                                      u.email ||
                                      "?"
                                    )[0].toUpperCase()}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="truncate text-xs font-bold text-white">
                                      {u.displayName || "Signed-In User"}
                                    </div>
                                    <div className="truncate font-mono text-[10px] text-zinc-400">
                                      {u.email}
                                      {u.phone ? ` · ${u.phone}` : ""}
                                    </div>
                                  </div>
                                </div>
                                {u.alreadyDistributor ? (
                                  <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-400">
                                    Already Partner
                                  </span>
                                ) : (
                                  <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                    Signed Up
                                  </span>
                                )}
                              </button>
                            ))}

                            {/* Pre-add option when email is valid & not in matched results */}
                            {(() => {
                              const typed = userSearchQuery.trim().toLowerCase();
                              const exactMatch = userSearchResults.find(
                                (u) => u.email.toLowerCase() === typed
                              );
                              if (exactMatch) return null;
                              if (SIMPLE_EMAIL_RE.test(typed)) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEmailInput(typed);
                                      setUserSearchQuery(typed);
                                      setMatchedUser(null);
                                      setUserDropdownOpen(false);
                                    }}
                                    className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-left transition hover:bg-[#D4AF37]/18"
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate text-xs font-extrabold text-[#F5DC84]">
                                        + Pre-add &ldquo;{typed}&rdquo;
                                      </div>
                                      <div className="text-[10px] text-zinc-300">
                                        Not signed in yet — activates
                                        automatically when they sign in at
                                        /partner.
                                      </div>
                                    </div>
                                    <UserPlus className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                                  </button>
                                );
                              }
                              if (
                                !userSearching &&
                                userSearchResults.length === 0
                              ) {
                                return (
                                  <div className="px-3 py-2.5 text-[11px] text-zinc-400">
                                    No signed-in user matches &ldquo;
                                    {userSearchQuery.trim()}&rdquo;. Type their
                                    full Gmail address (e.g.{" "}
                                    <span className="font-mono text-zinc-200">
                                      name@gmail.com
                                    </span>
                                    ) to pre-add them before they sign in.
                                  </div>
                                );
                              }
                              return null;
                            })()}
                          </>
                        )}
                      </div>
                    )}

                  {!matchedUser &&
                    SIMPLE_EMAIL_RE.test(emailInput.trim()) &&
                    !userDropdownOpen && (
                      <p className="mt-1 text-[10px] text-amber-300/90">
                        Not signed in yet — pre-registering{" "}
                        <span className="font-mono font-bold">
                          {emailInput.trim()}
                        </span>{" "}
                        so they automatically get /partner access on their first
                        Google sign-in.
                      </p>
                    )}
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Google Email (Sign-In)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={emailInput}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400 opacity-70"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Partner / Shop Name *
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Apex Car Wash - Rahul"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    UPI ID for Payouts (Optional)
                  </label>
                  <input
                    type="text"
                    value={upiInput}
                    onChange={(e) => setUpiInput(e.target.value)}
                    placeholder="rahul@ybl"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Commission Structure Selector */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Commission Structure (Initial Privacy Shield Plan Only)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "tiered", label: "Incremental Slabs" },
                      { id: "flat", label: "Flat %" },
                      { id: "none", label: "0% (Free Partner)" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setModeInput(opt.id)}
                      className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                        modeInput === opt.id
                          ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5DC84]"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {modeInput === "tiered" && (
                <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                      Incremental Tiers (Unique Paid Accounts)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSlabsInput(DEFAULT_SLABS.map((s) => ({ ...s })))
                      }
                      className="text-[10px] font-bold text-[#D4AF37] hover:underline"
                    >
                      Reset 10→15→20→25%
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {slabsInput.map((s, idx) => {
                      const prevMax =
                        idx === 0 ? 0 : Number(slabsInput[idx - 1].max || 0);
                      const isLast = idx === slabsInput.length - 1;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 text-[11px]"
                        >
                          <div className="mb-1.5 font-bold text-zinc-300">
                            Tier {idx + 1}:{" "}
                            <span className="text-[#F5DC84]">
                              {isLast
                                ? `${prevMax + 1}+ accts`
                                : `${prevMax + 1} – ${s.max ?? "?"} accts`}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {!isLast && (
                              <input
                                type="number"
                                min={prevMax + 1}
                                max={10000}
                                value={s.max ?? ""}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  setSlabsInput((prev) =>
                                    prev.map((row, i) =>
                                      i === idx
                                        ? {
                                            ...row,
                                            max: Number.isNaN(v) ? null : v,
                                          }
                                        : row
                                    )
                                  );
                                }}
                                title="Up to account #"
                                className="w-16 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-bold text-white"
                              />
                            )}
                            <span className="text-[10px] text-zinc-500">→</span>
                            <input
                              type="number"
                              min={0}
                              max={50}
                              value={s.pct}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                setSlabsInput((prev) =>
                                  prev.map((row, i) =>
                                    i === idx
                                      ? { ...row, pct: Number.isNaN(v) ? 0 : v }
                                      : row
                                  )
                                );
                              }}
                              className="w-14 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-extrabold text-[#F5DC84]"
                            />
                            <span className="text-[11px] font-bold text-zinc-400">
                              %
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {modeInput === "flat" && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Flat Commission % (0–50%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={flatPctInput}
                    onChange={(e) =>
                      setFlatPctInput(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-28 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-extrabold text-[#F5DC84] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Gomti Nagar Car Wash counter"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {editingDist && (
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <input
                    type="checkbox"
                    checked={isActiveInput}
                    onChange={(e) => setIsActiveInput(e.target.checked)}
                  />
                  <span>Active (can sign in to /partner & earn commissions)</span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => setFormOpen(false)}
                  className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                >
                  {savingForm && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {editingDist ? "Save Changes" : "Add Distributor"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Record Payout Modal */}
      {payoutTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !savingPayout && setPayoutTarget(null)}
        >
          <form
            onSubmit={handleRecordPayout}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-emerald-500/35 bg-[#121216] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-gradient-to-r from-emerald-500/18 via-emerald-500/8 to-transparent px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Record UPI Payout
                </h3>
                <p className="text-[11px] text-zinc-300">
                  {payoutTarget.name} · Pending{" "}
                  <strong className="text-amber-300">
                    {formatInrExact(payoutTarget.pendingPayoutPaise)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={savingPayout}
                onClick={() => setPayoutTarget(null)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 p-5">
              {payoutTarget.upiId && (
                <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-2 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase">
                      Partner UPI ID
                    </span>
                    <span className="font-mono font-extrabold text-[#F5DC84]">
                      {payoutTarget.upiId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        payoutTarget.upiId || ""
                      );
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-zinc-200 hover:text-white"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#D4AF37]" />
                        <span>Copy UPI</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Amount Paid (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={payoutRupees}
                  onChange={(e) => setPayoutRupees(e.target.value)}
                  placeholder="e.g. 250"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm font-extrabold text-emerald-300 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  UPI Reference / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={payoutUpiRef}
                  onChange={(e) => setPayoutUpiRef(e.target.value)}
                  placeholder="e.g. 436128941201"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  placeholder="e.g. Settled via GPay"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingPayout}
                  onClick={() => setPayoutTarget(null)}
                  className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {savingPayout && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Save Payout</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

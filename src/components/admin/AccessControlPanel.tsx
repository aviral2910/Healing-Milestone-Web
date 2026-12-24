"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  BookOpen,
  Car,
  Check,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  ListChecks,
  Loader2,
  Mail,
  Package,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const STORIES_API_BASE =
  "https://healing-milestones-api.onrender.com/api/stories";

export type AdminSectionKey =
  | "awareness"
  | "tags"
  | "orders"
  | "distribution"
  | "roadmap";

interface AccessGrantItem {
  id: string;
  email: string;
  sections: AdminSectionKey[];
  label?: string | null;
  grantedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

const SECTION_META: {
  key: AdminSectionKey;
  title: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  {
    key: "awareness",
    title: "Emergency Guides",
    desc: "Edit EN/HI awareness guides, science facts & publish",
    icon: BookOpen,
  },
  {
    key: "tags",
    title: "Vehicle QR Stickers",
    desc: "Generate print batches, export SVGs/PDFs & logos",
    icon: Car,
  },
  {
    key: "orders",
    title: "Orders & Fulfillment",
    desc: "View paid orders, itemized receipts, addresses & AWB tracking",
    icon: Package,
  },
  {
    key: "distribution",
    title: "Distribution Tracker",
    desc: "Create distribution packs, scan QRs & track buyers",
    icon: QrCode,
  },
  {
    key: "roadmap",
    title: "Roadmap & To-Do",
    desc: "Plan phases, manage tasks, backlog & estimated costs",
    icon: ListChecks,
  },
];

export function AccessControlPanel({
  user,
  onStatusMsg,
}: {
  user: User | null;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [superAdmins, setSuperAdmins] = useState<string[]>([
    "genesisappsofficial@gmail.com",
    "healingmilestones@gmail.com",
  ]);
  const [grants, setGrants] = useState<AccessGrantItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [emailInput, setEmailInput] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [selectedSections, setSelectedSections] = useState<AdminSectionKey[]>([
    "distribution",
  ]);
  const [saving, setSaving] = useState(false);

  // Master Passcode settings (Super Admin only)
  const [passcodeEnabled, setPasscodeEnabled] = useState(false);
  const [passcodeUpdatedAt, setPasscodeUpdatedAt] = useState<string | null>(
    null
  );
  const [passcodeUpdatedBy, setPasscodeUpdatedBy] = useState<string | null>(
    null
  );
  const [newPasscode, setNewPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [maxAttemptsInput, setMaxAttemptsInput] = useState(5);
  const [lockoutMinutesInput, setLockoutMinutesInput] = useState(15);
  const [showNewPasscode, setShowNewPasscode] = useState(false);
  const [savingPasscode, setSavingPasscode] = useState(false);

  // Configurable AI Daily Limits (Super Admin only)
  const [storyAiLimit, setStoryAiLimit] = useState(4);
  const [labAiLimit, setLabAiLimit] = useState(4);
  const [savingAiLimits, setSavingAiLimits] = useState(false);

  const loadAiLimits = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${STORIES_API_BASE}/admin/ai-limits`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.storyDailyLimit === "number") {
          setStoryAiLimit(data.storyDailyLimit);
        }
        if (typeof data.labDailyLimit === "number") {
          setLabAiLimit(data.labDailyLimit);
        }
      }
    } catch {
      // ignore
    }
  }, [user]);

  const handleSaveAiLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAiLimits(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${STORIES_API_BASE}/admin/ai-limits`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyDailyLimit: Math.max(0, Math.min(50, storyAiLimit)),
          labDailyLimit: Math.max(0, Math.min(50, labAiLimit)),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed to save AI limits (${res.status})`);
      }
      if (typeof data?.storyDailyLimit === "number") {
        setStoryAiLimit(data.storyDailyLimit);
      }
      if (typeof data?.labDailyLimit === "number") {
        setLabAiLimit(data.labDailyLimit);
      }
      onStatusMsg({
        type: "ok",
        text: `Saved daily AI limits: ${data?.storyDailyLimit ?? storyAiLimit} Story AI / day, ${data?.labDailyLimit ?? labAiLimit} Lab AI / day (resets midnight IST).`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error ? err.message : "Could not save AI daily limits.",
      });
    } finally {
      setSavingAiLimits(false);
    }
  };

  const loadPasscodeStatus = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setPasscodeEnabled(Boolean(data.passcodeEnabled));
        setPasscodeUpdatedAt(data.passcodeUpdatedAt || null);
        setPasscodeUpdatedBy(data.passcodeUpdatedBy || null);
        if (typeof data.passcodeMaxAttempts === "number") {
          setMaxAttemptsInput(data.passcodeMaxAttempts);
        }
        if (typeof data.passcodeLockoutMinutes === "number") {
          setLockoutMinutesInput(data.passcodeLockoutMinutes);
        }
      }
    } catch {
      // ignore
    }
  }, [user]);
  const [editingEmail, setEditingEmail] = useState<string | null>(null);

  const loadGrants = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/access`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.detail || `Failed to load access list (${res.status})`);
      }
      const data = await res.json();
      if (Array.isArray(data.superAdmins)) setSuperAdmins(data.superAdmins);
      setGrants(Array.isArray(data.grants) ? data.grants : []);
    } catch (e) {
      onStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Could not load access grants.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, onStatusMsg]);

  useEffect(() => {
    void loadGrants();
    void loadPasscodeStatus();
    void loadAiLimits();
  }, [loadGrants, loadPasscodeStatus, loadAiLimits]);

  const handleSaveMasterPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const clean = newPasscode.trim();
    if (!passcodeEnabled && clean.length < 4) {
      onStatusMsg({
        type: "err",
        text: "Master passcode must be at least 4 characters.",
      });
      return;
    }
    if (clean && clean.length < 4) {
      onStatusMsg({
        type: "err",
        text: "Master passcode must be at least 4 characters.",
      });
      return;
    }
    if (clean && clean !== confirmPasscode.trim()) {
      onStatusMsg({
        type: "err",
        text: "Passcodes do not match.",
      });
      return;
    }
    const clampedAttempts = Math.max(1, Math.min(20, Math.round(maxAttemptsInput || 5)));
    const clampedMinutes = Math.max(
      1,
      Math.min(1440, Math.round(lockoutMinutesInput || 15))
    );
    setSavingPasscode(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/passcode/set`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          passcode: clean || null,
          maxAttempts: clampedAttempts,
          lockoutMinutes: clampedMinutes,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      if (data?.passcodeToken && user.email && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            `hm_admin_passcode_${user.email.trim().toLowerCase()}`,
            data.passcodeToken
          );
        } catch {
          // ignore
        }
      }
      setNewPasscode("");
      setConfirmPasscode("");
      setPasscodeEnabled(true);
      setMaxAttemptsInput(data?.maxAttempts ?? clampedAttempts);
      setLockoutMinutesInput(data?.lockoutMinutes ?? clampedMinutes);
      setPasscodeUpdatedAt(data?.updatedAt || new Date().toISOString());
      setPasscodeUpdatedBy(data?.updatedBy || user.email || null);
      onStatusMsg({
        type: "ok",
        text: clean
          ? `Master Passcode updated (${clampedAttempts} tries / ${clampedMinutes} min lockout)! Other devices will re-verify on next sign-in.`
          : `Passcode lockout rules updated (${clampedAttempts} tries / ${clampedMinutes} min).`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Could not save master passcode.",
      });
    } finally {
      setSavingPasscode(false);
    }
  };

  const handleDisableMasterPasscode = async () => {
    if (!user) return;
    setSavingPasscode(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/passcode`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.detail || `Failed (${res.status})`);
      }
      setPasscodeEnabled(false);
      setNewPasscode("");
      setConfirmPasscode("");
      onStatusMsg({
        type: "ok",
        text: "Master Passcode disabled.",
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Could not disable master passcode.",
      });
    } finally {
      setSavingPasscode(false);
    }
  };

  const toggleSection = (key: AdminSectionKey) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSaveGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !emailInput.trim() || selectedSections.length === 0) return;
    setSaving(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/access`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailInput.trim().toLowerCase(),
          sections: selectedSections,
          label: labelInput.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      const savedEmail = data?.grant?.email || emailInput.trim().toLowerCase();
      setEmailInput("");
      setLabelInput("");
      setEditingEmail(null);
      setSelectedSections(["distribution"]);
      await loadGrants();
      onStatusMsg({
        type: "ok",
        text: `Saved admin access for ${savedEmail}.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save access.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (email: string) => {
    if (!user) return;
    const confirmed = window.confirm(
      `Revoke all admin panel access for ${email}?`
    );
    if (!confirmed) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/access/${encodeURIComponent(email)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.detail || `Failed (${res.status})`);
      }
      if (editingEmail === email) {
        setEditingEmail(null);
        setEmailInput("");
        setLabelInput("");
      }
      await loadGrants();
      onStatusMsg({
        type: "ok",
        text: `Revoked admin access for ${email}.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not revoke access.",
      });
    }
  };

  const startEdit = (g: AccessGrantItem) => {
    setEditingEmail(g.email);
    setEmailInput(g.email);
    setLabelInput(g.label || "");
    setSelectedSections(g.sections.length > 0 ? g.sections : ["distribution"]);
  };

  return (
    <div className="space-y-6">
      {/* Configurable Daily AI Limits (Super Admin Only) */}
      <form
        onSubmit={handleSaveAiLimits}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F2D779]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                AI Daily Usage Limits (Per User · IST)
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Enforced on the backend per user per calendar day (resets at
                midnight IST). Set to <span className="font-bold text-zinc-200">0</span>{" "}
                to pause an AI feature without redeploying.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              AI Story Assistant (uses / day)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={storyAiLimit}
              onChange={(e) =>
                setStoryAiLimit(
                  Math.max(0, Math.min(50, Number(e.target.value) || 0))
                )
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-bold text-[#F2D779] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              Lab Biomarker AI (extractions / day)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={labAiLimit}
              onChange={(e) =>
                setLabAiLimit(
                  Math.max(0, Math.min(50, Number(e.target.value) || 0))
                )
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-bold text-[#F2D779] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingAiLimits}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e5c453] disabled:opacity-50"
            >
              {savingAiLimits ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save AI Limits</span>
            </button>
          </div>
        </div>
      </form>

      {/* Master Admin Passcode Lock (New Sign-In Protection) */}
      <form
        onSubmit={handleSaveMasterPasscode}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F2D779]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-white">
                  Master Admin Passcode
                </h3>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    passcodeEnabled
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/12 text-amber-300"
                  }`}
                >
                  {passcodeEnabled ? "Active" : "Not Set"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                Asked once on every new sign-in / new device (remembered 30 days
                on trusted devices, currently{" "}
                <span className="font-bold text-zinc-200">
                  {maxAttemptsInput} tries / {lockoutMinutesInput} min lockout
                </span>
                ).
                {passcodeUpdatedAt && passcodeEnabled && (
                  <span className="ml-1 text-zinc-500">
                    Updated {new Date(passcodeUpdatedAt).toLocaleDateString("en-IN")}
                    {passcodeUpdatedBy ? ` by ${passcodeUpdatedBy}` : ""}.
                  </span>
                )}
              </p>
            </div>
          </div>

          {passcodeEnabled && (
            <button
              type="button"
              disabled={savingPasscode}
              onClick={() => void handleDisableMasterPasscode()}
              className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
            >
              Disable Passcode
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              {passcodeEnabled ? "New Passcode (optional)" : "Master Passcode *"}
            </label>
            <div className="relative">
              <input
                type={showNewPasscode ? "text" : "password"}
                maxLength={64}
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                placeholder={
                  passcodeEnabled ? "Leave blank to keep" : "Set passcode..."
                }
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2 pr-9 pl-3 font-mono text-xs font-bold text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPasscode((s) => !s)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
              >
                {showNewPasscode ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              Confirm Passcode
            </label>
            <input
              type={showNewPasscode ? "text" : "password"}
              maxLength={64}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="Confirm..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-bold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              Max Attempts (1–20)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={maxAttemptsInput}
              onChange={(e) =>
                setMaxAttemptsInput(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-bold text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold text-zinc-400">
              Lockout Time (mins)
            </label>
            <input
              type="number"
              min={1}
              max={1440}
              value={lockoutMinutesInput}
              onChange={(e) =>
                setLockoutMinutesInput(
                  Math.max(1, Math.min(1440, Number(e.target.value) || 1))
                )
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-bold text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingPasscode || (!passcodeEnabled && !newPasscode.trim())}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:opacity-50"
            >
              {savingPasscode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5" />
              )}
              <span>
                {!passcodeEnabled
                  ? "Enable Passcode"
                  : newPasscode.trim()
                    ? "Rotate Passcode"
                    : "Save Rules"}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-zinc-900 to-zinc-950 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#F2D779]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Admin Access Control
            </h2>
            <p className="text-xs text-zinc-400">
              Only Super Admins can grant, edit, or revoke Gmail permissions.
              Invited users only see the sections you enable for them.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadGrants()}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Permanent Super Admins */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#F2D779] uppercase">
          <Crown className="h-3.5 w-3.5" />
          <span>Super Admins (Permanent Full Access)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {superAdmins.map((email) => (
            <span
              key={email}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#F2D779]"
            >
              <Mail className="h-3 w-3" />
              {email}
            </span>
          ))}
        </div>
      </div>

      {/* Grant / Edit Gmail Access Form */}
      <form
        onSubmit={handleSaveGrant}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <UserPlus className="h-4 w-4 text-[#D4AF37]" />
            <span>
              {editingEmail
                ? `Edit Access for ${editingEmail}`
                : "Grant Access to a Gmail Account"}
            </span>
          </div>
          {editingEmail && (
            <button
              type="button"
              onClick={() => {
                setEditingEmail(null);
                setEmailInput("");
                setLabelInput("");
                setSelectedSections(["distribution"]);
              }}
              className="text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-zinc-400">
              Gmail Address *
            </label>
            <input
              type="email"
              required
              disabled={Boolean(editingEmail)}
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="teammate@gmail.com"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs font-semibold text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-zinc-400">
              Name / Role Label (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="e.g. Rahul — Field Distributor"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs font-semibold text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        {/* Section Access Picker */}
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-bold text-zinc-400">
            Select which sections this account can access *
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {SECTION_META.map((sec) => {
              const Icon = sec.icon;
              const active = selectedSections.includes(sec.key);
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => toggleSection(sec.key)}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition focus:outline-none ${
                    active
                      ? "border-[#D4AF37]/70 bg-[#D4AF37]/12 shadow-md shadow-[#D4AF37]/10"
                      : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      active
                        ? "border-[#D4AF37] bg-[#D4AF37] text-zinc-950"
                        : "border-zinc-700 bg-zinc-900 text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                      <Icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>{sec.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                      {sec.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={
              saving || !emailInput.trim() || selectedSections.length === 0
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{editingEmail ? "Update Access" : "Grant Access"}</span>
          </button>
        </div>
      </form>

      {/* Granted Accounts List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-extrabold text-white">
          Granted Team Accounts ({grants.length})
        </h3>
        {loading && grants.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
            <span>Loading team access list...</span>
          </div>
        ) : grants.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-400">
            No additional Gmail accounts have been granted access yet. Add one
            above and choose their sections!
          </div>
        ) : (
          grants.map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-white">
                    {g.email}
                  </span>
                  {g.label && (
                    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                      {g.label}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {g.sections.map((secKey) => {
                    const meta = SECTION_META.find((m) => m.key === secKey);
                    return (
                      <span
                        key={secKey}
                        className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#F2D779]"
                      >
                        {meta?.title || secKey}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(g)}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:border-[#D4AF37]/60 hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRevoke(g.email)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-400 hover:border-red-500/60 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Revoke</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

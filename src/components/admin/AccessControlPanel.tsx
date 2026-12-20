"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  BookOpen,
  Car,
  Check,
  Crown,
  ListChecks,
  Loader2,
  Mail,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";

export type AdminSectionKey = "awareness" | "tags" | "distribution" | "roadmap";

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
    desc: "Generate print batches, export SVGs/PDFs & orders",
    icon: Car,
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
  }, [loadGrants]);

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

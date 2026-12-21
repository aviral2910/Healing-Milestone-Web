"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  Bell,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Smartphone,
  Users,
  XCircle,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr/admin/push";

interface RegisteredPushUser {
  email: string;
  displayName: string;
  deviceCount: number;
  platforms: string[];
  lastActiveAt?: string | null;
}

interface PushStatsResponse {
  firebaseReady: boolean;
  totalDevices: number;
  androidDevices: number;
  iosDevices: number;
  uniqueUsers: number;
  users: RegisteredPushUser[];
}

interface SendResult {
  ok: boolean;
  firebaseReady: boolean;
  email: string;
  tokensFound: number;
  delivered: number;
  detail: string;
}

const PRESETS = [
  {
    label: "Vehicle Alert",
    title: "UP32NZ3207 • Headlights Left On",
    body: "Someone scanned your vehicle QR sticker and alerted you that your headlights are left on.",
    routeType: "vehicle_tag_alert",
    urgent: true,
  },
  {
    label: "Vehicle Emergency",
    title: "UP32NZ3207 • Urgent Roadside Alert",
    body: "Emergency scan triggered on your vehicle QR tag. Tap immediately to check details.",
    routeType: "vehicle_emergency",
    urgent: true,
  },
  {
    label: "Order Shipped",
    title: "Your Vehicle QR Sticker has shipped!",
    body: "Order status updated to shipped. AWB: SR9876543210",
    routeType: "order_update",
    urgent: false,
  },
  {
    label: "Comment",
    title: "Aviral commented on your story",
    body: "So inspiring to read your recovery journey! Wishing you strength every single day.",
    routeType: "story_comment",
    urgent: false,
  },
  {
    label: "Like / Reaction",
    title: "Aviral reacted (love)",
    body: "On \"My 6-Month Healing Milestone\"",
    routeType: "story_reaction",
    urgent: false,
  },
  {
    label: "Message / Chat",
    title: "New chat request from Aviral",
    body: "Tap to accept or view the conversation.",
    routeType: "chat_request",
    urgent: true,
  },
  {
    label: "Profile / Verified",
    title: "Verification Badge Approved!",
    body: "Congratulations! Your Healing Milestones profile is now verified.",
    routeType: "verification_update",
    urgent: false,
  },
] as const;

export function PushNotificationsPanel({
  user,
  onStatusMsg,
}: {
  user: User | null;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [stats, setStats] = useState<PushStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const [targetEmail, setTargetEmail] = useState(user?.email || "");
  const [title, setTitle] = useState<string>(PRESETS[0].title);
  const [body, setBody] = useState<string>(PRESETS[0].body);
  const [routeType, setRouteType] = useState<string>(PRESETS[0].routeType);
  const [urgent, setUrgent] = useState<boolean>(PRESETS[0].urgent);
  const [respectUserPrefs, setRespectUserPrefs] = useState(true);
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<SendResult | null>(null);

  const loadStats = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed to load push stats (${res.status})`);
      }
      setStats(data);
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not load push stats.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, onStatusMsg]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (user?.email && !targetEmail) {
      setTargetEmail(user.email);
    }
  }, [user?.email, targetEmail]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !targetEmail.trim() || !title.trim() || !body.trim()) return;
    setSending(true);
    setLastResult(null);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: targetEmail.trim(),
          title: title.trim(),
          body: body.trim(),
          routeType,
          urgent,
          respectUserPrefs,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Send failed (${res.status})`);
      }
      setLastResult(data);
      onStatusMsg({
        type: data.ok ? "ok" : "err",
        text: data.detail || (data.ok ? "Push sent!" : "Push failed."),
      });
      void loadStats();
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not send test push.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Firebase Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#D4AF37]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Push Notifications Console
            </h2>
            <p className="text-xs text-zinc-400">
              Test &amp; send live FCM pushes to registered app devices
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {stats && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                stats.firebaseReady
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/15 text-rose-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  stats.firebaseReady ? "bg-emerald-400" : "bg-rose-400"
                }`}
              />
              {stats.firebaseReady ? "FCM Service Account Live" : "Mock Mode (No Key)"}
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:border-zinc-700 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-4">
          <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            Registered Devices
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {stats?.totalDevices ?? "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-4">
          <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            Unique Users
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#F5DC84]">
            {stats?.uniqueUsers ?? "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-4">
          <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            Android
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-300">
            {stats?.androidDevices ?? "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-4">
          <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
            iOS
          </p>
          <p className="mt-1 text-2xl font-extrabold text-sky-300">
            {stats?.iosDevices ?? "—"}
          </p>
        </div>
      </div>

      {/* Two-Column Layout: Send Form + Registered Users List */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-5 lg:col-span-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-white">
              Send Test Push Notification
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setTitle(p.title);
                    setBody(p.body);
                    setRouteType(p.routeType);
                    setUrgent(p.urgent);
                  }}
                  className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-zinc-300 hover:border-[#D4AF37]/50 hover:text-[#F5DC84]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-zinc-400">
              Recipient Email
            </label>
            <input
              type="email"
              required
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="healingmilestones@gmail.com"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#D4AF37]/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-zinc-400">
              Notification Title
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#D4AF37]/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-zinc-400">
              Message Body
            </label>
            <textarea
              required
              rows={3}
              maxLength={300}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#D4AF37]/60"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-zinc-400">
                Demo Notification Type
              </label>
              <select
                value={routeType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setRouteType(nextType);
                  const matched = PRESETS.find((p) => p.routeType === nextType);
                  if (matched) {
                    setTitle(matched.title);
                    setBody(matched.body);
                    setUrgent(matched.urgent);
                  }
                }}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#D4AF37]/60"
              >
                <option value="vehicle_tag_alert">Vehicle QR Alert (Gold)</option>
                <option value="vehicle_emergency">Vehicle Emergency (Red)</option>
                <option value="order_update">Sticker Order Shipped (Violet)</option>
                <option value="story_comment">Story Comment (Avatar)</option>
                <option value="story_reaction">Story Like / Reaction (Avatar)</option>
                <option value="chat_request">Message / Chat Request (Emerald)</option>
                <option value="verification_update">Profile / Verification (Emerald)</option>
              </select>
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-200">
                <span>Respect User Mute Settings</span>
                <input
                  type="checkbox"
                  checked={respectUserPrefs}
                  onChange={(e) => setRespectUserPrefs(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
              <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-200">
                <span>Urgent High-Priority Channel</span>
                <input
                  type="checkbox"
                  checked={urgent}
                  onChange={(e) => setUrgent(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{sending ? "Sending Push..." : "Send Test Push Now"}</span>
          </button>

          {lastResult && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                lastResult.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-200"
              }`}
            >
              {lastResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <div>
                <p className="font-bold">{lastResult.detail}</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Target: {lastResult.email} &bull; Devices: {lastResult.tokensFound} &bull;
                  Delivered: {lastResult.delivered}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Registered Users Quick-Pick */}
        <div className="flex flex-col rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
              <Users className="h-4 w-4 text-[#D4AF37]" />
              <span>Registered App Users</span>
            </h3>
            <span className="text-[11px] text-zinc-500">Tap to fill email</span>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto max-h-[380px]">
            {!stats || stats.users.length === 0 ? (
              <div className="rounded-xl border border-zinc-800/70 bg-zinc-900/40 py-8 text-center text-xs text-zinc-500">
                No registered app devices yet.
              </div>
            ) : (
              stats.users.map((u) => (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => setTargetEmail(u.email)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                    targetEmail.toLowerCase() === u.email.toLowerCase()
                      ? "border-[#D4AF37]/60 bg-[#D4AF37]/10"
                      : "border-zinc-800/80 bg-zinc-900/50 hover:border-zinc-700"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {u.displayName}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">{u.email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                    <Smartphone className="h-3 w-3 text-[#D4AF37]" />
                    <span>{u.deviceCount}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

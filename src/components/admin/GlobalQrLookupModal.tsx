"use client";

import { useState } from "react";
import type { User } from "firebase/auth";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  AlertTriangle,
  Loader2,
  MapPin,
  ScanLine,
  User as UserIcon,
  X,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";

interface LookupTagDetail {
  tagCode: string;
  url: string;
  printBatchCode?: string | null;
  printBatchName?: string | null;
  printStatus?: string | null;
  printCardType?: string | null;
  claimed: boolean;
  claimedAt?: string | null;
  vehicleNumber?: string | null;
  vehicleLabel?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  planType: string;
  planActive: boolean;
  totalPaidPaise: number;
  alertsCount: number;
  distributionBatch?: {
    id: string;
    batchNumber: string;
    distributedBy: string;
    area?: string | null;
    stickerType?: string | null;
    notes?: string | null;
    distributedAt?: string | null;
  } | null;
}

function formatPlan(planType: string, active: boolean): string {
  if (!active || planType === "free") return "Free";
  if (planType === "privacy_starter") return "Shield Plus";
  if (planType === "privacy_plus") return "Shield Pro";
  if (planType === "privacy_pro") return "Shield Ultra";
  if (planType === "privacy_lifetime") return "Shield Lifetime";
  return planType;
}

function formatDate(iso?: string | null): string {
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

export function GlobalQrLookupModal({
  open,
  user,
  onClose,
}: {
  open: boolean;
  user: User | null;
  onClose: () => void;
}) {
  const [cameraActive, setCameraActive] = useState(true);
  const [manualCode, setManualCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [tag, setTag] = useState<LookupTagDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const runLookup = async (rawCode: string) => {
    if (!user || !rawCode.trim() || busy) return;
    setBusy(true);
    setCameraActive(false);
    setError(null);
    setTag(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/qr-lookup?q=${encodeURIComponent(rawCode.trim())}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.detail || `Lookup failed (${res.status})`);
        return;
      }
      setTag(data.tag || null);
      setManualCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D4AF37]/40 bg-zinc-950 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-white">
              Global QR Lookup
            </h3>
            <p className="text-xs text-zinc-400">
              Scan any QR sticker to inspect its distribution batch, owner,
              plan, and payment status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTag(null);
              setError(null);
              setCameraActive(true);
              onClose();
            }}
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cameraActive && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-black">
            <Scanner
              onScan={(detected) => {
                const val = detected?.[0]?.rawValue;
                if (val) void runLookup(val);
              }}
            />
          </div>
        )}

        {busy && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-xs text-zinc-300">
            <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
            <span>Fetching QR details...</span>
          </div>
        )}

        {error && !busy && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/15 p-3 text-xs font-bold text-red-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setCameraActive(true);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <ScanLine className="h-4 w-4" />
              <span>Rescan</span>
            </button>
          </div>
        )}

        {tag && !busy && (
          <div className="mt-4 space-y-3">
            <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-[#D4AF37]">
                    {tag.tagCode}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      tag.claimed
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {tag.claimed ? "Activated" : "Unclaimed"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      tag.planActive
                        ? "bg-[#D4AF37]/20 text-[#F2D779]"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {formatPlan(tag.planType, tag.planActive)}
                  </span>
                </div>
                {tag.totalPaidPaise > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                    Paid ₹
                    {Math.round(tag.totalPaidPaise / 100).toLocaleString(
                      "en-IN"
                    )}
                  </span>
                )}
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  tag.distributionBatch
                    ? "border-[#D4AF37]/35 bg-[#D4AF37]/10"
                    : "border-zinc-800 bg-zinc-950/70"
                }`}
              >
                <div className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  Distribution Batch
                </div>
                {tag.distributionBatch ? (
                  <div className="mt-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#F2D779]">
                        {tag.distributionBatch.batchNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2 py-0.5 text-[10px] font-bold text-white">
                        <UserIcon className="h-2.5 w-2.5 text-[#D4AF37]" />
                        {tag.distributionBatch.distributedBy ||
                          "Not assigned yet"}
                      </span>
                      {tag.distributionBatch.area && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
                          <MapPin className="h-2.5 w-2.5 text-sky-400" />
                          {tag.distributionBatch.area}
                        </span>
                      )}
                      {tag.distributionBatch.stickerType && (
                        <span className="rounded-full bg-zinc-950/80 px-2 py-0.5 text-[10px] font-bold text-[#F2D779]">
                          {tag.distributionBatch.stickerType}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      Assigned: {formatDate(tag.distributionBatch.distributedAt)}
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 text-xs font-semibold text-zinc-400">
                    Not yet assigned to any distribution batch
                  </div>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
                  <div className="text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
                    Print Batch
                  </div>
                  <div className="mt-0.5 font-mono font-bold text-zinc-200">
                    {tag.printBatchCode || "—"}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {[tag.printBatchName, tag.printCardType]
                      .filter(Boolean)
                      .join(" • ") || tag.printStatus || "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
                  <div className="text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
                    Vehicle &amp; Owner
                  </div>
                  {tag.claimed ? (
                    <>
                      <div className="mt-0.5 font-bold text-white">
                        {tag.vehicleNumber || tag.vehicleLabel || "Claimed"}
                      </div>
                      <div className="truncate text-[11px] text-zinc-400">
                        {tag.ownerName || "User"}
                        {tag.ownerEmail ? ` (${tag.ownerEmail})` : ""}
                      </div>
                    </>
                  ) : (
                    <div className="mt-0.5 text-zinc-500">
                      Not activated yet
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTag(null);
                setError(null);
                setCameraActive(true);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <ScanLine className="h-4 w-4" />
              <span>Rescan Another QR</span>
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLookup(manualCode);
          }}
          className="mt-4 flex gap-2 border-t border-zinc-800 pt-3"
        >
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Or enter QR code (HM...)"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !manualCode.trim()}
            className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-700 disabled:opacity-40"
          >
            Lookup
          </button>
        </form>
      </div>
    </div>
  );
}

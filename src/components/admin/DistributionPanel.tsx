"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronRight,
  IndianRupee,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  ScanLine,
  Search,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import {
  DistributorsSubPanel,
  type DistributorSummary,
} from "./DistributorsSubPanel";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";

const STICKER_TYPE_OPTIONS = [
  "Rectangle Badge",
  "Shield Badge",
  "Mixed",
] as const;

function getStickerTypeStyle(type?: string | null) {
  if (type === "Rectangle Badge") {
    return {
      bar: "bg-sky-400",
      cardBorder: "border-sky-500/25 hover:border-sky-500/45",
      pill: "border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25",
      dot: "bg-sky-400",
      filterActive: "border-sky-400 bg-sky-500/20 text-sky-200",
    };
  }
  if (type === "Shield Badge") {
    return {
      bar: "bg-[#D4AF37]",
      cardBorder: "border-[#D4AF37]/30 hover:border-[#D4AF37]/55",
      pill: "border-[#D4AF37]/55 bg-[#D4AF37]/15 text-[#F2D779] hover:bg-[#D4AF37]/25",
      dot: "bg-[#D4AF37]",
      filterActive: "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]",
    };
  }
  if (type === "Mixed") {
    return {
      bar: "bg-violet-400",
      cardBorder: "border-violet-500/25 hover:border-violet-500/45",
      pill: "border-violet-500/45 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25",
      dot: "bg-violet-400",
      filterActive: "border-violet-400 bg-violet-500/20 text-violet-200",
    };
  }
  return {
    bar: "bg-zinc-700",
    cardBorder: "border-zinc-800 hover:border-zinc-700",
    pill: "border-dashed border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200",
    dot: "bg-zinc-500",
    filterActive: "border-zinc-500 bg-zinc-800 text-white",
  };
}

interface DistributionBatchSummary {
  id: string;
  batchNumber: string;
  distributedBy: string;
  distributorId?: string | null;
  distributorName?: string | null;
  distributorEmail?: string | null;
  area?: string | null;
  stickerType?: string | null;
  notes?: string | null;
  createdAt?: string | null;
  totalTags: number;
  claimedCount: number;
  unclaimedCount: number;
  uniqueAccountsCount?: number;
  paidUsersCount: number;
  totalRevenuePaise: number;
  earnedCommissionPaise?: number;
}

interface RichTagDetail {
  tagCode: string;
  url: string;
  printBatchCode?: string | null;
  printBatchName?: string | null;
  printStatus?: string | null;
  printCardType?: string | null;
  isActive: boolean;
  claimed: boolean;
  claimedAt?: string | null;
  createdAt?: string | null;
  vehicleNumber?: string | null;
  vehicleLabel?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  planType: string;
  planActive: boolean;
  callsRemaining: number;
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

interface QueuedScanItem {
  tagCode: string;
  forceMove: boolean;
  fromBatch?: string | null;
}

function extractTagCode(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "";
  const m = s.match(/\/tag\/([A-Za-z0-9_-]+)/i);
  if (m) return m[1].trim().toUpperCase();
  return s.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase();
}

function formatPlanLabel(planType: string, active: boolean): string {
  if (!active || planType === "free") return "Free";
  if (planType === "privacy_starter") return "Shield Plus";
  if (planType === "privacy_plus") return "Shield Pro";
  if (planType === "privacy_pro") return "Shield Ultra";
  if (planType === "privacy_lifetime") return "Shield Lifetime";
  return planType;
}

function formatInr(paise: number): string {
  const rs = Math.round((paise || 0) / 100);
  return `₹${rs.toLocaleString("en-IN")}`;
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

function TagDetailSummaryCard({ tag }: { tag: RichTagDetail }) {
  return (
    <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-base font-extrabold text-[#D4AF37]">
            {tag.tagCode}
          </span>
          {tag.claimed ? (
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Activated
            </span>
          ) : (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              Unclaimed
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              tag.planActive
                ? "bg-[#D4AF37]/20 text-[#F2D779]"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {formatPlanLabel(tag.planType, tag.planActive)}
          </span>
        </div>
        {tag.totalPaidPaise > 0 && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
            Paid {formatInr(tag.totalPaidPaise)}
          </span>
        )}
      </div>

      {/* Distribution Batch Info */}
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
                {tag.distributionBatch.distributedBy || "Not assigned yet"}
              </span>
              {tag.distributionBatch.area && (
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
                  <MapPin className="h-2.5 w-2.5 text-sky-400" />
                  {tag.distributionBatch.area}
                </span>
              )}
              {tag.distributionBatch.stickerType && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStickerTypeStyle(tag.distributionBatch.stickerType).pill}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${getStickerTypeStyle(tag.distributionBatch.stickerType).dot}`}
                  />
                  {tag.distributionBatch.stickerType}
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-300">
              Assigned: {formatShortDate(tag.distributionBatch.distributedAt)}
              {tag.distributionBatch.notes
                ? ` • ${tag.distributionBatch.notes}`
                : ""}
            </div>
          </div>
        ) : (
          <div className="mt-1 text-xs font-semibold text-zinc-400">
            Not yet assigned to any distribution batch
          </div>
        )}
      </div>

      {/* Print Batch & Owner Details */}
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
                {tag.vehicleNumber || tag.vehicleLabel || "Claimed Vehicle"}
              </div>
              <div className="truncate text-[11px] text-zinc-400">
                {tag.ownerName || "User"}
                {tag.ownerEmail ? ` (${tag.ownerEmail})` : ""}
              </div>
              <div className="text-[10px] text-zinc-500">
                Activated {formatShortDate(tag.claimedAt)} • {tag.alertsCount}{" "}
                alerts
              </div>
            </>
          ) : (
            <div className="mt-0.5 text-zinc-500">Not activated yet</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DistributionPanel({
  user,
  isSuperAdmin = false,
  onStatusMsg,
}: {
  user: User | null;
  isSuperAdmin?: boolean;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [activeSubTab, setActiveSubTab] = useState<"batches" | "distributors">(
    "batches"
  );
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [loadingDistributors, setLoadingDistributors] = useState(false);

  const [batches, setBatches] = useState<DistributionBatchSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [removeTagConfirm, setRemoveTagConfirm] = useState<{
    batchId: string;
    batchNumber: string;
    tagCode: string;
    vehicleLabel?: string | null;
  } | null>(null);
  const [removingTag, setRemovingTag] = useState(false);

  // Create Distribution Batch bottom sheet / modal (distributedBy is optional — can be edited later)
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [suggestedBatchNumber, setSuggestedBatchNumber] = useState("Batch01");
  const [batchNumberInput, setBatchNumberInput] = useState("");
  const [distributorIdInput, setDistributorIdInput] = useState("");
  const [distributedByInput, setDistributedByInput] = useState("");
  const [areaInput, setAreaInput] = useState("");
  const [stickerTypeInput, setStickerTypeInput] = useState<string>("");
  const [notesInput, setNotesInput] = useState("");
  const [creating, setCreating] = useState(false);

  // Inline Edit Distribution Batch modal/form
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [editBatchNumber, setEditBatchNumber] = useState("");
  const [editDistributorId, setEditDistributorId] = useState("");
  const [editDistributedBy, setEditDistributedBy] = useState("");
  const [editArea, setEditArea] = useState("");
  const [editStickerType, setEditStickerType] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Expanded batch tags
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const [expandedTags, setExpandedTags] = useState<RichTagDetail[]>([]);
  const [loadingExpanded, setLoadingExpanded] = useState(false);

  // Per-batch Queue-First Scan Modal
  const [scanBatch, setScanBatch] = useState<DistributionBatchSummary | null>(
    null
  );
  const [scannerCameraActive, setScannerCameraActive] = useState(true);
  const [manualScanCode, setManualScanCode] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [committingQueue, setCommittingQueue] = useState(false);
  const [scanQueue, setScanQueue] = useState<QueuedScanItem[]>([]);
  const [scanNotice, setScanNotice] = useState<{
    kind: "queued" | "duplicate" | "already_assigned" | "error";
    sameBatch?: boolean;
    message: string;
    tag?: RichTagDetail;
  } | null>(null);

  // Global QR Lookup Modal
  const [globalLookupOpen, setGlobalLookupOpen] = useState(false);
  const [globalCameraActive, setGlobalCameraActive] = useState(true);
  const [globalManualCode, setGlobalManualCode] = useState("");
  const [globalBusy, setGlobalBusy] = useState(false);
  const [globalTag, setGlobalTag] = useState<RichTagDetail | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadBatches = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/distribution-batches`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error(`Failed to load distribution batches (${res.status}).`);
      }
      const data = await res.json();
      setBatches(Array.isArray(data.batches) ? data.batches : []);
      if (data.suggestedNextBatchNumber) {
        setSuggestedBatchNumber(data.suggestedNextBatchNumber);
        setBatchNumberInput((prev) =>
          prev.trim() ? prev : data.suggestedNextBatchNumber
        );
      }
    } catch (e) {
      onStatusMsg({
        type: "err",
        text:
          e instanceof Error ? e.message : "Could not load distribution batches.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, onStatusMsg]);

  const loadDistributors = useCallback(async () => {
    if (!user) return;
    setLoadingDistributors(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/distributors`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDistributors(
          Array.isArray(data.distributors) ? data.distributors : []
        );
      }
    } catch {
      // ignore
    } finally {
      setLoadingDistributors(false);
    }
  }, [user]);

  useEffect(() => {
    void loadBatches();
    void loadDistributors();
  }, [loadBatches, loadDistributors]);

  const loadBatchTags = async (batchId: string) => {
    if (!user) return;
    setLoadingExpanded(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(batchId)}/tags`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setExpandedTags(Array.isArray(data.tags) ? data.tags : []);
      }
    } finally {
      setLoadingExpanded(false);
    }
  };

  const handleToggleExpand = async (batchId: string) => {
    if (expandedBatchId === batchId) {
      setExpandedBatchId(null);
      setExpandedTags([]);
      return;
    }
    setExpandedBatchId(batchId);
    await loadBatchTags(batchId);
  };

  const openCreateSheet = () => {
    setBatchNumberInput(suggestedBatchNumber || "Batch01");
    setDistributorIdInput("");
    setDistributedByInput("");
    setAreaInput("");
    setStickerTypeInput("");
    setNotesInput("");
    setCreateSheetOpen(true);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreating(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/distribution-batches`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          batchNumber: batchNumberInput.trim() || null,
          distributorId: distributorIdInput || null,
          distributedBy: distributedByInput.trim() || null,
          area: areaInput.trim() || null,
          stickerType: stickerTypeInput.trim() || null,
          notes: notesInput.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setBatchNumberInput("");
      setDistributorIdInput("");
      setDistributedByInput("");
      setAreaInput("");
      setStickerTypeInput("");
      setNotesInput("");
      setCreateSheetOpen(false);
      await Promise.all([loadBatches(), loadDistributors()]);
      onStatusMsg({
        type: "ok",
        text: `Created distribution batch ${data.batch?.batchNumber}. Tap "Scan QRs" to scan stickers into it!`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Could not create distribution batch.",
      });
    } finally {
      setCreating(false);
    }
  };

  const startEditBatch = (b: DistributionBatchSummary) => {
    setEditingBatchId(b.id);
    setEditBatchNumber(b.batchNumber);
    setEditDistributorId(b.distributorId || "");
    setEditDistributedBy(b.distributedBy || "");
    setEditArea(b.area || "");
    setEditStickerType(b.stickerType || "");
    setEditNotes(b.notes || "");
  };

  const handleQuickStickerTypeChange = async (
    batchId: string,
    stickerType: string
  ) => {
    if (!user) return;
    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId ? { ...b, stickerType: stickerType || null } : b
      )
    );
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(batchId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ stickerType }),
        }
      );
      if (!res.ok) {
        await loadBatches();
      }
    } catch {
      await loadBatches();
    }
  };

  const handleSaveEditBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingBatchId) return;
    setSavingEdit(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(editingBatchId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            batchNumber: editBatchNumber.trim(),
            distributorId: editDistributorId,
            distributedBy: editDistributedBy.trim(),
            area: editArea.trim(),
            stickerType: editStickerType.trim(),
            notes: editNotes.trim(),
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setEditingBatchId(null);
      await Promise.all([loadBatches(), loadDistributors()]);
      onStatusMsg({
        type: "ok",
        text: `Updated distribution batch ${data.batchNumber || editBatchNumber}.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not update batch.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteBatch = async (b: DistributionBatchSummary) => {
    if (!user) return;
    const confirmed = window.confirm(
      `Delete distribution batch "${b.batchNumber}"?\n\nYour printed QR codes will NOT be deleted — they will simply become unassigned from this distribution batch.`
    );
    if (!confirmed) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(b.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      if (expandedBatchId === b.id) {
        setExpandedBatchId(null);
        setExpandedTags([]);
      }
      await loadBatches();
      onStatusMsg({
        type: "ok",
        text: `Removed distribution batch ${b.batchNumber}.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not delete batch.",
      });
    }
  };

  const handleRemoveTagFromBatch = async (batchId: string, tagCode: string) => {
    if (!user) return;
    setRemovingTag(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(batchId)}/tags/${encodeURIComponent(tagCode)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        setExpandedTags((prev) => prev.filter((t) => t.tagCode !== tagCode));
        setRemoveTagConfirm(null);
        await loadBatches();
        onStatusMsg({
          type: "ok",
          text: `Removed ${tagCode} from distribution batch.`,
        });
      }
    } catch {
      onStatusMsg({
        type: "err",
        text: `Could not remove ${tagCode}.`,
      });
    } finally {
      setRemovingTag(false);
    }
  };

  const openBatchScanner = (b: DistributionBatchSummary) => {
    setScanBatch(b);
    setScannerCameraActive(true);
    setManualScanCode("");
    setScanQueue([]);
    setScanNotice(null);
  };

  const handleInspectAndQueueCode = async (rawCode: string) => {
    if (!user || !scanBatch || scanBusy) return;
    const code = extractTagCode(rawCode);
    if (!code) return;

    // Duplicate check against current scan queue
    if (scanQueue.some((q) => q.tagCode === code)) {
      setScannerCameraActive(false);
      setScanNotice({
        kind: "duplicate",
        message: `${code} is already in your scan list (duplicate skipped).`,
      });
      return;
    }

    setScanBusy(true);
    setScannerCameraActive(false);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/qr-lookup?q=${encodeURIComponent(code)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setScanNotice({
          kind: "error",
          message: data?.detail || `QR '${code}' not found in database.`,
        });
        return;
      }

      const tag: RichTagDetail = data.tag;
      if (tag.distributionBatch) {
        const sameBatch = tag.distributionBatch.id === scanBatch.id;
        setScanNotice({
          kind: "already_assigned",
          sameBatch,
          message: sameBatch
            ? `${tag.tagCode} is already in THIS distribution batch (${tag.distributionBatch.batchNumber}).`
            : `${tag.tagCode} is already in Distribution Batch ${tag.distributionBatch.batchNumber}!`,
          tag,
        });
        return;
      }

      setScanQueue((prev) => [
        { tagCode: tag.tagCode, forceMove: false },
        ...prev,
      ]);
      setManualScanCode("");
      setScanNotice({
        kind: "queued",
        message: `Added ${tag.tagCode} to scan list.`,
        tag,
      });
    } catch (err) {
      setScanNotice({
        kind: "error",
        message: err instanceof Error ? err.message : "Could not check QR code.",
      });
    } finally {
      setScanBusy(false);
    }
  };

  const handleQueueForceMove = (tag: RichTagDetail) => {
    setScanQueue((prev) => {
      if (prev.some((q) => q.tagCode === tag.tagCode)) return prev;
      return [
        {
          tagCode: tag.tagCode,
          forceMove: true,
          fromBatch: tag.distributionBatch?.batchNumber || null,
        },
        ...prev,
      ];
    });
    setScanNotice({
      kind: "queued",
      message: `Queued ${tag.tagCode} (will move from ${tag.distributionBatch?.batchNumber || "other batch"}).`,
      tag,
    });
  };

  const handleCommitScanQueue = async () => {
    if (!user || !scanBatch || scanQueue.length === 0 || committingQueue) return;
    setCommittingQueue(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/distribution-batches/${encodeURIComponent(scanBatch.id)}/scan-bulk`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: scanQueue.map((q) => ({
              rawCode: q.tagCode,
              forceMove: q.forceMove,
            })),
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      const targetId = scanBatch.id;
      const targetNum = scanBatch.batchNumber;
      setScanBatch(null);
      setScanQueue([]);
      setScanNotice(null);
      await loadBatches();
      if (expandedBatchId === targetId) {
        await loadBatchTags(targetId);
      }
      onStatusMsg({
        type: "ok",
        text: `Added ${data.addedCount ?? 0} QR sticker(s) to ${targetNum}${
          data.skippedAlreadyAssigned?.length
            ? ` (${data.skippedAlreadyAssigned.length} skipped)`
            : ""
        }.`,
      });
    } catch (err) {
      setScanNotice({
        kind: "error",
        message: err instanceof Error ? err.message : "Could not save scanned QRs.",
      });
    } finally {
      setCommittingQueue(false);
    }
  };

  const runGlobalLookup = async (rawCode: string) => {
    if (!user || !rawCode.trim() || globalBusy) return;
    setGlobalBusy(true);
    setGlobalCameraActive(false);
    setGlobalError(null);
    setGlobalTag(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/admin/qr-lookup?q=${encodeURIComponent(rawCode.trim())}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setGlobalError(data?.detail || `Lookup failed (${res.status})`);
        return;
      }
      setGlobalTag(data.tag || null);
      setGlobalManualCode("");
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setGlobalBusy(false);
    }
  };

  const totals = useMemo(() => {
    const totalTags = batches.reduce((s, b) => s + b.totalTags, 0);
    const claimed = batches.reduce((s, b) => s + b.claimedCount, 0);
    const paidUsers = batches.reduce((s, b) => s + b.paidUsersCount, 0);
    const revenuePaise = batches.reduce((s, b) => s + b.totalRevenuePaise, 0);
    return { totalTags, claimed, paidUsers, revenuePaise };
  }, [batches]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: batches.length,
      "Rectangle Badge": 0,
      "Shield Badge": 0,
      Mixed: 0,
      unset: 0,
    };
    for (const b of batches) {
      if (b.stickerType && b.stickerType in counts) {
        counts[b.stickerType] += 1;
      } else {
        counts.unset += 1;
      }
    }
    return counts;
  }, [batches]);

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return batches.filter((b) => {
      if (typeFilter === "unset") {
        if (b.stickerType) return false;
      } else if (typeFilter !== "all") {
        if (b.stickerType !== typeFilter) return false;
      }
      if (!q) return true;
      return (
        b.batchNumber.toLowerCase().includes(q) ||
        (b.distributedBy || "").toLowerCase().includes(q) ||
        (b.area || "").toLowerCase().includes(q) ||
        (b.stickerType || "").toLowerCase().includes(q) ||
        (b.notes || "").toLowerCase().includes(q)
      );
    });
  }, [batches, searchQuery, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Sub-Tab Switcher: Distribution Batches vs Distributors & Payouts */}
      <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-1">
        <button
          type="button"
          onClick={() => setActiveSubTab("batches")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
            activeSubTab === "batches"
              ? "bg-[#D4AF37] text-zinc-950 shadow-sm"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          <span>Distribution Batches ({batches.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("distributors")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
            activeSubTab === "distributors"
              ? "bg-[#D4AF37] text-zinc-950 shadow-sm"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Distributors &amp; Payouts ({distributors.length})</span>
        </button>
      </div>

      {activeSubTab === "distributors" ? (
        <DistributorsSubPanel
          user={user}
          isSuperAdmin={isSuperAdmin}
          distributors={distributors}
          loading={loadingDistributors}
          onReload={async () => {
            await Promise.all([loadDistributors(), loadBatches()]);
          }}
          onStatusMsg={onStatusMsg}
        />
      ) : (
        <>
      {/* Top Action Bar: Global QR Lookup + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4">
        <div>
          <h2 className="text-lg font-extrabold text-white">
            Distribution &amp; Conversion Tracker
          </h2>
          <p className="text-xs text-zinc-400">
            Pack distribution batches ahead of time, scan stickers in a queue,
            assign distributor/area anytime, and track activations &amp; paid
            plans.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateSheet}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
          >
            <Plus className="h-4 w-4" />
            <span>New Batch</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGlobalLookupOpen(true);
              setGlobalCameraActive(true);
              setGlobalTag(null);
              setGlobalError(null);
              setGlobalManualCode("");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3.5 py-2 text-xs font-extrabold text-[#F2D779] transition hover:bg-[#D4AF37]/20"
          >
            <ScanLine className="h-4 w-4" />
            <span>Lookup QR</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadBatches()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Distributed QRs
          </div>
          <div className="mt-1 text-2xl font-extrabold text-white">
            {totals.totalTags}
          </div>
          <div className="text-[10px] text-zinc-500">
            Across {batches.length} distribution{" "}
            {batches.length === 1 ? "batch" : "batches"}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Activated (Claimed)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">
            {totals.claimed}
          </div>
          <div className="text-[10px] text-zinc-500">
            {totals.totalTags > 0
              ? `${Math.round((totals.claimed / totals.totalTags) * 100)}% activation rate`
              : "0% activation rate"}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Paid Plan Buyers
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#F2D779]">
            {totals.paidUsers}
          </div>
          <div className="text-[10px] text-zinc-500">
            {totals.claimed > 0
              ? `${Math.round((totals.paidUsers / totals.claimed) * 100)}% of activated`
              : "0% of activated"}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Revenue Generated
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-300">
            {formatInr(totals.revenuePaise)}
          </div>
          <div className="text-[10px] text-zinc-500">
            From paid orders by these users
          </div>
        </div>
      </div>

      {/* Create New Distribution Batch Bottom Sheet (Mobile) / Modal (Desktop) */}
      {createSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !creating && setCreateSheetOpen(false)}
        >
          <form
            onSubmit={handleCreateBatch}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-[#121216] p-5 pb-7 shadow-2xl sm:rounded-2xl sm:border sm:p-6"
          >
            {/* Mobile Sheet Handle */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />

            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                  <Plus className="h-4 w-4 text-[#D4AF37]" />
                  <span>New Distribution Batch</span>
                </h3>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Leave Distributor / Area blank to assign later.
                </p>
              </div>
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateSheetOpen(false)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-bold text-zinc-300">
                    Batch Number
                  </label>
                  <span className="text-[10px] font-semibold text-[#D4AF37]">
                    Auto-next (editable)
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={64}
                  value={batchNumberInput}
                  onChange={(e) => setBatchNumberInput(e.target.value)}
                  placeholder={suggestedBatchNumber || "Batch01"}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm font-bold text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Sticker Type (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {STICKER_TYPE_OPTIONS.map((opt) => {
                    const selected = stickerTypeInput === opt;
                    const style = getStickerTypeStyle(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setStickerTypeInput(selected ? "" : opt)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          selected
                            ? style.filterActive
                            : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-white"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                        />
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Link Partner / Distributor Account (Optional — auto-tracks
                  commissions)
                </label>
                <select
                  value={distributorIdInput}
                  onChange={(e) => {
                    const id = e.target.value;
                    setDistributorIdInput(id);
                    const found = distributors.find((d) => d.id === id);
                    if (found) setDistributedByInput(found.name);
                  }}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="">— No linked distributor account —</option>
                  {distributors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Distributed By Label (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={distributedByInput}
                    onChange={(e) => setDistributedByInput(e.target.value)}
                    placeholder="e.g. Rahul / Self / Guard"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Area / Location (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={areaInput}
                    onChange={(e) => setAreaInput(e.target.value)}
                    placeholder="e.g. Gomti Nagar - Wave Mall"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Car wash / Bike parking"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateSheetOpen(false)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300 transition hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755] disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Package className="h-3.5 w-3.5" />
                )}
                <span>Create Batch</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search, Sticker Type Filters & Distribution Batch List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-sm font-extrabold text-white">
            Distribution Batches ({filteredBatches.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by batch, person, area..."
              className="w-full rounded-full border border-zinc-800 bg-zinc-950 py-1.5 pr-3 pl-8 text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        {/* Sticker Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "All Batches" },
              { key: "Rectangle Badge", label: "Rectangle Badge" },
              { key: "Shield Badge", label: "Shield Badge" },
              { key: "Mixed", label: "Mixed" },
              { key: "unset", label: "Unassigned Type" },
            ] as const
          ).map((f) => {
            const active = typeFilter === f.key;
            const style =
              f.key === "all"
                ? {
                    dot: "bg-white",
                    filterActive: "border-white/40 bg-white/10 text-white",
                  }
                : getStickerTypeStyle(f.key === "unset" ? null : f.key);
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setTypeFilter(f.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  active
                    ? style.filterActive
                    : "border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {f.key !== "all" && (
                  <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                )}
                <span>{f.label}</span>
                <span className="rounded-full bg-black/30 px-1.5 py-0.2 text-[10px] opacity-80">
                  {typeCounts[f.key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {loading && batches.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
            <span>Loading distribution batches...</span>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-8 text-center text-xs text-zinc-400">
            No distribution batches yet. Create your first one above, then tap{" "}
            <strong className="text-[#F2D779]">Scan QRs</strong> to scan printed
            stickers into it!
          </div>
        ) : (
          filteredBatches.map((b) => {
            const isExpanded = expandedBatchId === b.id;
            const isEditing = editingBatchId === b.id;
            const typeStyle = getStickerTypeStyle(b.stickerType);
            const activationPct =
              b.totalTags > 0
                ? Math.round((b.claimedCount / b.totalTags) * 100)
                : 0;
            return (
              <div
                key={b.id}
                className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br from-zinc-900/95 via-zinc-900/80 to-zinc-950 transition ${typeStyle.cardBorder}`}
              >
                {/* Left color-coded visual accent strip */}
                <div
                  className={`absolute top-0 bottom-0 left-0 w-1 ${typeStyle.bar}`}
                />
                {isEditing ? (
                  <form
                    onSubmit={handleSaveEditBatch}
                    className="space-y-3 p-4 pl-5"
                  >
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[10px] font-bold text-zinc-400">
                          Batch Number
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={64}
                          value={editBatchNumber}
                          onChange={(e) => setEditBatchNumber(e.target.value)}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs font-bold text-[#F2D779] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold text-zinc-400">
                          Linked Distributor Account
                        </label>
                        <select
                          value={editDistributorId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setEditDistributorId(id);
                            const found = distributors.find((d) => d.id === id);
                            if (found) setEditDistributedBy(found.name);
                          }}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                        >
                          <option value="">— Unlinked —</option>
                          {distributors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold text-zinc-400">
                          Distributed By Label
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={editDistributedBy}
                          onChange={(e) => setEditDistributedBy(e.target.value)}
                          placeholder="e.g. Rahul / Self"
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold text-zinc-400">
                          Area / Location
                        </label>
                        <input
                          type="text"
                          maxLength={160}
                          value={editArea}
                          onChange={(e) => setEditArea(e.target.value)}
                          placeholder="e.g. Gomti Nagar"
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold text-zinc-400">
                          Notes
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-zinc-400">
                          Sticker Type:
                        </span>
                        {STICKER_TYPE_OPTIONS.map((opt) => {
                          const selected = editStickerType === opt;
                          const st = getStickerTypeStyle(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setEditStickerType(selected ? "" : opt)
                              }
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                                selected
                                  ? st.filterActive
                                  : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-white"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                              />
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDeleteBatch(b)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-400 hover:border-red-500/60 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete Batch</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBatchId(null)}
                          className="rounded-full border border-zinc-700 px-3.5 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-4 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                        >
                          {savingEdit ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Save className="h-3 w-3" />
                          )}
                          <span>Save Details</span>
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3.5 p-4 pl-5">
                    {/* Top Row: Identity + Badges + Actions */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-[220px] flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-extrabold tracking-tight text-white">
                            {b.batchNumber}
                          </span>
                          <select
                            aria-label="Sticker type"
                            value={b.stickerType || ""}
                            onChange={(e) =>
                              void handleQuickStickerTypeChange(
                                b.id,
                                e.target.value
                              )
                            }
                            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-bold outline-none transition ${typeStyle.pill}`}
                          >
                            <option
                              value=""
                              className="bg-zinc-950 text-zinc-300"
                            >
                              + Sticker Type
                            </option>
                            {STICKER_TYPE_OPTIONS.map((opt) => (
                              <option
                                key={opt}
                                value={opt}
                                className="bg-zinc-950 text-white"
                              >
                                {opt}
                              </option>
                            ))}
                          </select>
                          <span className="text-[11px] font-medium text-zinc-500">
                            {formatShortDate(b.createdAt)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {b.distributedBy ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                b.distributorId
                                  ? "border-[#D4AF37]/40 bg-[#D4AF37]/12 text-[#F5DC84]"
                                  : "border-zinc-800 bg-zinc-950/80 text-zinc-200"
                              }`}
                            >
                              <UserIcon className="h-3 w-3 text-[#D4AF37]" />
                              {b.distributorName || b.distributedBy}
                              {b.distributorId && (
                                <span className="rounded bg-[#D4AF37]/20 px-1 py-0.2 text-[9px] font-extrabold uppercase">
                                  Partner
                                </span>
                              )}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditBatch(b)}
                              className="inline-flex items-center gap-1 rounded-full border border-dashed border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
                            >
                              <UserIcon className="h-3 w-3" />
                              <span>Assign Distributor</span>
                            </button>
                          )}
                          {b.area && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                              <MapPin className="h-3 w-3 text-sky-400" />
                              {b.area}
                            </span>
                          )}
                          {b.notes && (
                            <span className="text-[11px] text-zinc-400">
                              &bull; {b.notes}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openBatchScanner(b)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 shadow-sm shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>Scan QRs</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditBatch(b)}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3 py-1.5 text-[11px] font-semibold text-zinc-300 transition hover:border-[#D4AF37]/60 hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleExpand(b.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3 py-1.5 text-[11px] font-semibold text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                        >
                          <span>{isExpanded ? "Hide QRs" : "View QRs"}</span>
                          <ChevronRight
                            className={`h-3 w-3 transition-transform ${
                              isExpanded ? "rotate-90" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Bottom Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Total QRs
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold text-white">
                          {b.totalTags}
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-500 uppercase">
                          <span>Activated</span>
                          <span className="font-bold text-emerald-400">
                            {activationPct}%
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="text-sm font-extrabold text-emerald-400">
                            {b.claimedCount}
                          </span>
                          {typeof b.uniqueAccountsCount === "number" && (
                            <span className="text-[10px] font-semibold text-zinc-400">
                              ({b.uniqueAccountsCount} accts)
                            </span>
                          )}
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-all"
                              style={{ width: `${activationPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          {b.distributorId ? "Attributed Shield" : "Paid Buyers"}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#F2D779]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{b.paidUsersCount}</span>
                          {b.distributorId &&
                            (b.earnedCommissionPaise ?? 0) > 0 && (
                              <span className="ml-1 text-[10px] font-bold text-amber-300">
                                (Comm ₹
                                {Math.round(
                                  (b.earnedCommissionPaise || 0) / 100
                                )}
                                )
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2">
                        <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                          Revenue
                        </div>
                        <div className="mt-0.5 flex items-center gap-0.5 font-mono text-sm font-extrabold text-emerald-300">
                          <IndianRupee className="h-3.5 w-3.5" />
                          <span>
                            {Math.round(
                              (b.totalRevenuePaise || 0) / 100
                            ).toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isExpanded && (
                  <div className="border-t border-zinc-800 bg-zinc-950/70 p-4">
                    {loadingExpanded ? (
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />
                        <span>Loading QR tags in {b.batchNumber}...</span>
                      </div>
                    ) : expandedTags.length === 0 ? (
                      <div className="text-xs text-zinc-500">
                        No QR codes scanned into this distribution batch yet.
                        Tap <strong className="text-[#F2D779]">Scan QRs</strong>{" "}
                        to add stickers.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-zinc-800 text-[10px] tracking-wider text-zinc-500 uppercase">
                              <th className="py-2 pr-3">Tag Code</th>
                              <th className="py-2 pr-3">Status</th>
                              <th className="py-2 pr-3">Vehicle &amp; Owner</th>
                              <th className="py-2 pr-3">Plan</th>
                              <th className="py-2 pr-3">Paid</th>
                              <th className="py-2 text-right">Remove</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/70">
                            {expandedTags.map((t) => (
                              <tr key={t.tagCode}>
                                <td className="py-2.5 pr-3">
                                  <div className="font-mono font-bold text-[#D4AF37]">
                                    {t.tagCode}
                                  </div>
                                  <div className="text-[10px] text-zinc-500">
                                    {t.printBatchCode || "—"}
                                  </div>
                                </td>
                                <td className="py-2.5 pr-3">
                                  {t.claimed ? (
                                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                      Activated
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                                      Unclaimed
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 pr-3">
                                  {t.claimed ? (
                                    <div>
                                      <div className="font-bold text-white">
                                        {t.vehicleNumber || t.vehicleLabel || "—"}
                                      </div>
                                      <div className="text-[10px] text-zinc-400">
                                        {t.ownerName || "User"}
                                        {t.ownerEmail
                                          ? ` • ${t.ownerEmail}`
                                          : ""}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-500">—</span>
                                  )}
                                </td>
                                <td className="py-2.5 pr-3">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      t.planActive
                                        ? "bg-[#D4AF37]/20 text-[#F2D779]"
                                        : "bg-zinc-800 text-zinc-400"
                                    }`}
                                  >
                                    {formatPlanLabel(t.planType, t.planActive)}
                                  </span>
                                </td>
                                <td className="py-2.5 pr-3 font-mono font-bold text-emerald-300">
                                  {t.totalPaidPaise > 0
                                    ? formatInr(t.totalPaidPaise)
                                    : "₹0"}
                                </td>
                                <td className="py-2.5 text-right">
                                  <button
                                    type="button"
                                    title="Remove from this distribution batch"
                                    onClick={() =>
                                      setRemoveTagConfirm({
                                        batchId: b.id,
                                        batchNumber: b.batchNumber,
                                        tagCode: t.tagCode,
                                        vehicleLabel:
                                          t.vehicleNumber || t.vehicleLabel,
                                      })
                                    }
                                    className="rounded-lg border border-zinc-800 p-1 text-zinc-400 hover:border-red-500/50 hover:text-red-400"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Per-Batch Queue-First Scan QR Modal */}
      {scanBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D4AF37]/40 bg-zinc-950 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#D4AF37]">
                    {scanBatch.batchNumber}
                  </span>
                  <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold text-[#F2D779]">
                    {scanQueue.length} queued
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {scanBatch.distributedBy || "Distributor not assigned yet"}
                  {scanBatch.area ? ` • ${scanBatch.area}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScanBatch(null)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Camera View */}
            {scannerCameraActive && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-black">
                <Scanner
                  onScan={(detected) => {
                    const val = detected?.[0]?.rawValue;
                    if (val) void handleInspectAndQueueCode(val);
                  }}
                />
              </div>
            )}

            {scanBusy && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-xs text-zinc-300">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                <span>Checking QR sticker...</span>
              </div>
            )}

            {/* Scan Notice Card */}
            {scanNotice && !scanBusy && (
              <div className="mt-4 space-y-3">
                {scanNotice.kind === "queued" && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-200">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>{scanNotice.message}</span>
                  </div>
                )}

                {scanNotice.kind === "duplicate" && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-sky-500/40 bg-sky-500/15 p-3 text-xs font-bold text-sky-200">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-sky-400" />
                    <span>{scanNotice.message}</span>
                  </div>
                )}

                {scanNotice.kind === "already_assigned" && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/50 bg-amber-500/15 p-3 text-xs font-bold text-amber-200">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <div>{scanNotice.message}</div>
                      <div className="mt-1 text-[11px] font-normal text-amber-100/80">
                        Not added automatically. Review details below, rescan
                        another sticker, or queue it to move here.
                      </div>
                    </div>
                  </div>
                )}

                {scanNotice.kind === "error" && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/15 p-3 text-xs font-bold text-red-200">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-red-400" />
                    <span>{scanNotice.message}</span>
                  </div>
                )}

                {scanNotice.kind === "already_assigned" && scanNotice.tag && (
                  <TagDetailSummaryCard tag={scanNotice.tag} />
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setScanNotice(null);
                      setScannerCameraActive(true);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2 text-xs font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/25"
                  >
                    <ScanLine className="h-4 w-4" />
                    <span>Rescan / Scan Next</span>
                  </button>

                  {scanNotice.kind === "already_assigned" &&
                    !scanNotice.sameBatch &&
                    scanNotice.tag && (
                      <button
                        type="button"
                        onClick={() => handleQueueForceMove(scanNotice.tag!)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        <span>Queue Move Here</span>
                      </button>
                    )}
                </div>
              </div>
            )}

            {/* Queued Codes List */}
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-zinc-300">
                  Scanned List ({scanQueue.length})
                </span>
                {scanQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setScanQueue([])}
                    className="text-[10px] font-semibold text-zinc-400 hover:text-red-400"
                  >
                    Clear All
                  </button>
                )}
              </div>
              {scanQueue.length === 0 ? (
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Scan QR stickers one by one — duplicates are automatically
                  skipped. When done, tap &ldquo;Add All&rdquo; below.
                </p>
              ) : (
                <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                  {scanQueue.map((item) => (
                    <span
                      key={item.tagCode}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold ${
                        item.forceMove
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                          : "border-zinc-700 bg-zinc-950 text-[#F2D779]"
                      }`}
                    >
                      <span>{item.tagCode}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setScanQueue((prev) =>
                            prev.filter((q) => q.tagCode !== item.tagCode)
                          )
                        }
                        className="text-zinc-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Manual Code Entry Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleInspectAndQueueCode(manualScanCode);
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={manualScanCode}
                onChange={(e) => setManualScanCode(e.target.value)}
                placeholder="Or type/paste QR code (HM...)"
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={scanBusy || !manualScanCode.trim()}
                className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-700 disabled:opacity-40"
              >
                Queue
              </button>
            </form>

            {/* Final Commit Button */}
            <div className="mt-4 border-t border-zinc-800 pt-4">
              <button
                type="button"
                disabled={scanQueue.length === 0 || committingQueue}
                onClick={() => void handleCommitScanQueue()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {committingQueue ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Adding {scanQueue.length} QRs...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      Add All {scanQueue.length} QR
                      {scanQueue.length === 1 ? "" : "s"} to{" "}
                      {scanBatch.batchNumber}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Scan / Lookup QR Modal */}
      {globalLookupOpen && (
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
                onClick={() => setGlobalLookupOpen(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {globalCameraActive && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-black">
                <Scanner
                  onScan={(detected) => {
                    const val = detected?.[0]?.rawValue;
                    if (val) void runGlobalLookup(val);
                  }}
                />
              </div>
            )}

            {globalBusy && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-xs text-zinc-300">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                <span>Fetching QR details...</span>
              </div>
            )}

            {globalError && !globalBusy && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/15 p-3 text-xs font-bold text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{globalError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalError(null);
                    setGlobalCameraActive(true);
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Rescan</span>
                </button>
              </div>
            )}

            {globalTag && !globalBusy && (
              <div className="mt-4 space-y-3">
                <TagDetailSummaryCard tag={globalTag} />
                <button
                  type="button"
                  onClick={() => {
                    setGlobalTag(null);
                    setGlobalError(null);
                    setGlobalCameraActive(true);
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
                void runGlobalLookup(globalManualCode);
              }}
              className="mt-4 flex gap-2 border-t border-zinc-800 pt-3"
            >
              <input
                type="text"
                value={globalManualCode}
                onChange={(e) => setGlobalManualCode(e.target.value)}
                placeholder="Or enter QR code (HM...)"
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={globalBusy || !globalManualCode.trim()}
                className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-700 disabled:opacity-40"
              >
                Lookup
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Removing a QR from a Distribution Batch */}
      {removeTagConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-red-500/35 bg-zinc-950 p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Remove QR from Batch?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Remove{" "}
                  <span className="font-mono font-bold text-[#F2D779]">
                    {removeTagConfirm.tagCode}
                  </span>
                  {removeTagConfirm.vehicleLabel
                    ? ` (${removeTagConfirm.vehicleLabel})`
                    : ""}{" "}
                  from{" "}
                  <span className="font-mono font-bold text-white">
                    {removeTagConfirm.batchNumber}
                  </span>
                  ?
                </p>
                <p className="mt-2 text-[11px] text-zinc-500">
                  The QR sticker itself stays active in the database — it will
                  only be unassigned from this distribution batch.
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={removingTag}
                onClick={() => setRemoveTagConfirm(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 hover:text-white disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingTag}
                onClick={() =>
                  void handleRemoveTagFromBatch(
                    removeTagConfirm.batchId,
                    removeTagConfirm.tagCode
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-red-500 disabled:opacity-40"
              >
                {removingTag ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Yes, Remove QR</span>
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

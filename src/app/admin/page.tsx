"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { reauthenticateWithPopup } from "firebase/auth";
import {
  buildCorelVectorDefs,
  buildPureVectorStickerSvgGroup,
  renderStickerCardDataUrl as renderSharedStickerCardDataUrl,
} from "@/lib/stickerRenderer";
import { buildZipBlob } from "@/lib/zipBuilder";
import {
  LOGO_STICKER_SPECS,
  LogoStickerShape,
  buildLogoShieldCutPathMm,
  buildLogoVectorDefs,
  buildPureVectorLogoStickerSvgGroup,
  renderLogoStickerDataUrl,
} from "@/lib/logoStickerRenderer";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { db, googleProvider } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import { AdminShell } from "@/components/admin/AdminShell";
import { DistributionPanel } from "@/components/admin/DistributionPanel";
import { AccessControlPanel } from "@/components/admin/AccessControlPanel";
import { ExpensesPanel } from "@/components/admin/ExpensesPanel";
import { PushNotificationsPanel } from "@/components/admin/PushNotificationsPanel";
import { RoadmapPanel } from "@/components/admin/RoadmapPanel";
import { RestoreQrScannerModal } from "@/components/admin/RestoreQrScannerModal";
import { GlobalQrLookupModal } from "@/components/admin/GlobalQrLookupModal";
import { LanguagePill } from "@/components/awareness/LanguagePill";
import {
  CategoryIcon,
  getCategoryColor,
} from "@/components/awareness/CategoryIcon";
import {
  getCachedBundle,
  type AwarenessContentBundle,
} from "@/lib/awareness/awarenessSync";
import type {
  AwarenessLanguage,
  EmergencyCategory,
  EmergencyGuide,
  EmergencyQuizQuestion,
  EmergencyScienceInfo,
  ScienceDepth,
} from "@/lib/awareness/types";

const ADMIN_EMAILS = new Set([
  "genesisappsofficial@gmail.com",
  "healingmilestones@gmail.com",
]);

const CATEGORIES: EmergencyCategory[] = [
  "cardiac",
  "breathing",
  "bleeding",
  "neurological",
  "burns",
  "allergy",
];

const ADMIN_API_TAGS = "https://healing-milestones-api.onrender.com/api/tags-qr/admin/batch";
const ADMIN_API_ORDERS = "https://healing-milestones-api.onrender.com/api/tags-qr/admin/orders";

interface AdminOrderItem {
  id: string;
  orderKind: string;
  label: string;
  category: string;
  totalPaise: number;
  shippingPaise: number;
  fulfillmentStatus: string;
  tagCode?: string | null;
  stickerTemplate?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  courierName?: string | null;
  etaDays?: string | null;
  awbTracking?: string | null;
  userEmail?: string | null;
  createdAt?: string | null;
}

interface BatchTagItem {
  tagCode: string;
  url: string;
  claimed: boolean;
  vehicleLabel?: string | null;
  batchCode?: string | null;
  batchName?: string | null;
  printStatus?: string;
  printCardType?: string | null;
}

interface BatchSummaryItem {
  batchCode: string;
  batchName?: string | null;
  count: number;
  claimed: number;
  unclaimed: number;
  printStatus: "not_printed" | "pending_print" | "sent_to_print" | "printed" | "in_use";
  printCardType?: string | null;
  generated?: boolean;
  isSelf?: boolean;
  createdAt?: string | null;
}

const PRINT_CARD_TYPE_OPTIONS = [
  "Dark Gold · Car",
  "Light Pearl · Car",
  "Shield · Car",
  "Dark Gold · Bike",
  "Light Pearl · Bike",
  "Shield · Bike",
  "Mixed (Car + Bike)",
] as const;

type EditorTab = "basic" | "steps" | "science" | "quizzes";

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export default function AwarenessAdminPage() {
  const { user, loading: authLoading, loginWithGoogle, logout } = useAuth();

  const [language, setLanguage] = useState<AwarenessLanguage>("en");
  const [bundle, setBundle] = useState<AwarenessContentBundle>(() =>
    getCachedBundle("en")
  );
  const [remoteVersion, setRemoteVersion] = useState<number>(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tab, setTab] = useState<EditorTab>("basic");
  const [scienceDepth, setScienceDepth] = useState<ScienceDepth>("simple");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [loadingRemote, setLoadingRemote] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [stickerTheme, setStickerTheme] = useState<"dark" | "light" | "shield">("dark");
  const [batchPrintSize, setBatchPrintSize] = useState<"car" | "bike">("car");
  const [adminSection, setAdminSection] = useState<
    | "awareness"
    | "tags"
    | "distribution"
    | "notifications"
    | "expenses"
    | "roadmap"
    | "access"
  >("distribution");
  const [tagsSubTab, setTagsSubTab] = useState<
    "batches" | "logos" | "orders" | "privacy" | "danger"
  >("batches");
  const [topGlobalScanOpen, setTopGlobalScanOpen] = useState(false);
  const [batchCount, setBatchCount] = useState(50);
  const [newBatchName, setNewBatchName] = useState("");
  const [editingBatchNameCode, setEditingBatchNameCode] = useState<string | null>(null);
  const [editingBatchNameDraft, setEditingBatchNameDraft] = useState("");
  const [openCardTypeMenu, setOpenCardTypeMenu] = useState<string | null>(null);
  const [deleteBatchTarget, setDeleteBatchTarget] =
    useState<BatchSummaryItem | null>(null);
  const [deleteBatchConfirmInput, setDeleteBatchConfirmInput] = useState("");
  const [deleteBatchIncludeClaimed, setDeleteBatchIncludeClaimed] =
    useState(false);
  const [deletingBatch, setDeletingBatch] = useState(false);
  const [deleteBatchError, setDeleteBatchError] = useState<string | null>(null);
  const [batchTags, setBatchTags] = useState<BatchTagItem[]>([]);
  const [batches, setBatches] = useState<BatchSummaryItem[]>([]);
  const [batchStats, setBatchStats] = useState<{
    total: number;
    claimed: number;
    unclaimed: number;
  }>({ total: 0, claimed: 0, unclaimed: 0 });
  const [batchLoading, setBatchLoading] = useState(false);
  const [confirmGenerateOpen, setConfirmGenerateOpen] = useState(false);
  const [openStatusMenu, setOpenStatusMenu] = useState<string | null>(null);
  const [printingSheet, setPrintingSheet] = useState(false);
  const [batchFilter, setBatchFilter] = useState<
    "all" | "not_printed" | "sent_to_print" | "printed" | "in_use" | "self"
  >("all");
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);
  const [expandedBatchTags, setExpandedBatchTags] = useState<BatchTagItem[]>(
    []
  );
  const [adminOrders, setAdminOrders] = useState<AdminOrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [awbDrafts, setAwbDrafts] = useState<Record<string, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [loadingExpanded, setLoadingExpanded] = useState(false);

  // Mixed Print Composer & Multi-Select state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerBatchCode, setComposerBatchCode] = useState<string>("");
  const [composerSheetSize, setComposerSheetSize] = useState<"13x19" | "a4" | "a3">("13x19");
  const [carWidthIn, setCarWidthIn] = useState<2.6 | 2.7 | 2.8>(2.7);
  const [bikeWidthIn, setBikeWidthIn] = useState<2.0 | 2.1 | 2.2>(2.1);
  const [printGapX, setPrintGapX] = useState<number>(8);
  const [printGapY, setPrintGapY] = useState<number>(8);
  const [printMargin, setPrintMargin] = useState<number>(8);
  const [printOrientation, setPrintOrientation] = useState<
    "auto" | "portrait" | "landscape"
  >("auto");
  const [selectedBatchCodes, setSelectedBatchCodes] = useState<string[]>([]);
  const [privacyAccounts, setPrivacyAccounts] = useState<
    {
      userId: string;
      displayName?: string | null;
      email?: string | null;
      phoneNumber?: string | null;
      planTier?: string | null;
      isActive: boolean;
      maxQrSlots: number;
      callsUsed: number;
      callsLimit: number;
      expiresAt?: string | null;
    }[]
  >([]);
  const [loadingPrivacyAccounts, setLoadingPrivacyAccounts] = useState(false);
  const [cleanupPreview, setCleanupPreview] = useState<{
    keptOwnedCount: number;
    keptOrderedCount: number;
    keptPrintedCount: number;
    deleteCount: number;
  } | null>(null);
  const [cleaningUnclaimed, setCleaningUnclaimed] = useState(false);
  const [dangerZoneOpen, setDangerZoneOpen] = useState(false);
  const [keepPrintedOnCleanup, setKeepPrintedOnCleanup] = useState(true);
  const [cleanupConfirmPhrase, setCleanupConfirmPhrase] = useState("");
  const [restoreCodesInput, setRestoreCodesInput] = useState("");
  const [restoringCodes, setRestoringCodes] = useState(false);
  const [restoreScannerOpen, setRestoreScannerOpen] = useState(false);
  const [composerBatchSize, setComposerBatchSize] = useState<"car" | "bike">("car");
  const [composerMode, setComposerMode] = useState<"counts" | "codes">("counts");
  const [composerCounts, setComposerCounts] = useState<{
    dark: number;
    light: number;
    shield: number;
  }>({ dark: 4, light: 4, shield: 4 });
  const [composerRandomizeCodes, setComposerRandomizeCodes] = useState(true);
  const [composerSelectedTheme, setComposerSelectedTheme] = useState<
    "dark" | "light" | "shield"
  >("shield");
  const [composerCodesInput, setComposerCodesInput] = useState("");
  const [composerBatchTags, setComposerBatchTags] = useState<BatchTagItem[]>([]);
  const [composerLoadingBatch, setComposerLoadingBatch] = useState(false);
  const [composerQueue, setComposerQueue] = useState<
    {
      id: string;
      tagCode: string;
      url: string;
      theme: "dark" | "light" | "shield";
      size: "car" | "bike";
      source: string;
    }[]
  >([]);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Brand Logo Stickers (No QR - 13x19 Max-Pack & CorelDRAW SVG)
  const [logoPreviews, setLogoPreviews] = useState<
    Partial<Record<LogoStickerShape, string>>
  >({});
  const [selectedLogoShape, setSelectedLogoShape] =
    useState<LogoStickerShape>("pill");
  const [logoPerPage, setLogoPerPage] = useState<number>(
    LOGO_STICKER_SPECS.pill.maxPer13x19
  );
  const [logoPagesCount, setLogoPagesCount] = useState<number>(1);

  const isSuperAdmin =
    Boolean(user?.email) && ADMIN_EMAILS.has(user!.email!.toLowerCase());

  const [checkingAccess, setCheckingAccess] = useState(false);
  const [accessCheckNonce, setAccessCheckNonce] = useState(0);
  const [accessCheckError, setAccessCheckError] = useState<string | null>(null);
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [passcodeVerified, setPasscodeVerified] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeShow, setPasscodeShow] = useState(false);
  const [passcodeVerifying, setPasscodeVerifying] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [allowedSections, setAllowedSections] = useState<
    (
      | "awareness"
      | "tags"
      | "distribution"
      | "notifications"
      | "expenses"
      | "roadmap"
      | "access"
    )[]
  >([]);
  const [accessLabel, setAccessLabel] = useState<string | null>(null);

  const passcodeStorageKey = user?.email
    ? `hm_admin_passcode_${user.email.trim().toLowerCase()}`
    : null;

  const handleAdminSignOut = async () => {
    const signedOut = await logout();
    if (!signedOut) return;
    if (passcodeStorageKey && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(passcodeStorageKey);
      } catch {
        // ignore storage errors
      }
    }
    setPasscodeInput("");
    setPasscodeError(null);
  };

  useEffect(() => {
    if (!user) {
      setAllowedSections([]);
      setAccessLabel(null);
      setAccessCheckError(null);
      setPasscodeRequired(false);
      setPasscodeVerified(true);
      setCheckingAccess(false);
      return;
    }
    let active = true;
    setCheckingAccess(true);
    setAccessCheckError(null);
    (async () => {
      try {
        const token = await user.getIdToken(accessCheckNonce > 0);
        let savedPasscodeToken = "";
        if (passcodeStorageKey && typeof window !== "undefined") {
          try {
            savedPasscodeToken =
              window.localStorage.getItem(passcodeStorageKey) || "";
          } catch {
            savedPasscodeToken = "";
          }
        }
        const res = await fetch(
          "https://healing-milestones-api.onrender.com/api/tags-qr/admin/me",
          {
            headers: {
              Authorization: `Bearer ${token}`,
              ...(savedPasscodeToken
                ? { "X-Admin-Passcode-Token": savedPasscodeToken }
                : {}),
            },
            cache: "no-store",
          }
        );
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (isSuperAdmin) {
            setAllowedSections([
              "awareness",
              "tags",
              "distribution",
              "notifications",
              "expenses",
              "roadmap",
              "access",
            ]);
            setAccessLabel("Super Admin");
          } else {
            const list = Array.isArray(data.allowedSections)
              ? (data.allowedSections as (
                  | "awareness"
                  | "tags"
                  | "distribution"
                  | "roadmap"
                  | "access"
                )[])
              : [];
            setAllowedSections(list);
            setAccessLabel(data.label || (list.length > 0 ? "Team Admin" : null));
          }
          setPasscodeRequired(Boolean(data.passcodeEnabled));
          setPasscodeVerified(
            data.passcodeEnabled ? Boolean(data.passcodeVerified) : true
          );
          setAccessCheckError(null);
        } else if (isSuperAdmin) {
          setAllowedSections([
            "awareness",
            "tags",
            "distribution",
            "notifications",
            "expenses",
            "roadmap",
            "access",
          ]);
          setAccessLabel("Super Admin");
          setPasscodeRequired(false);
          setPasscodeVerified(true);
        } else {
          const errBody = await res.json().catch(() => null);
          setAllowedSections([]);
          setAccessLabel(null);
          setAccessCheckError(
            errBody?.detail || `Server returned ${res.status}. Tap Re-check Access.`
          );
        }
      } catch (err) {
        if (active) {
          if (isSuperAdmin) {
            setAllowedSections([
              "awareness",
              "tags",
              "distribution",
              "notifications",
              "expenses",
              "roadmap",
              "access",
            ]);
            setAccessLabel("Super Admin");
            setPasscodeRequired(false);
            setPasscodeVerified(true);
          } else {
            setAllowedSections([]);
            setAccessLabel(null);
            setAccessCheckError(
              err instanceof Error
                ? err.message
                : "Could not reach server. Tap Re-check Access."
            );
          }
        }
      } finally {
        if (active) setCheckingAccess(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, isSuperAdmin, accessCheckNonce, passcodeStorageKey]);

  const handleVerifyMasterPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !passcodeInput.trim()) return;
    setPasscodeVerifying(true);
    setPasscodeError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        "https://healing-milestones-api.onrender.com/api/tags-qr/admin/passcode/verify",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ passcode: passcodeInput.trim() }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Verification failed (${res.status})`);
      }
      if (data?.passcodeToken && passcodeStorageKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(passcodeStorageKey, data.passcodeToken);
        } catch {
          // ignore
        }
      }
      setPasscodeInput("");
      setPasscodeVerified(true);
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : "Incorrect master passcode."
      );
    } finally {
      setPasscodeVerifying(false);
    }
  };

  const isAdmin = isSuperAdmin || allowedSections.length > 0;

  // Ensure active section is always one the signed-in user is allowed to see
  useEffect(() => {
    if (allowedSections.length === 0) return;
    if (!allowedSections.includes(adminSection)) {
      const next = allowedSections[0];
      setAdminSection(next);
      if (next === "tags") {
        if (batches.length === 0) loadBatchTags();
        if (adminOrders.length === 0) loadAdminOrders();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedSections]);

  useEffect(() => {
    if (adminSection !== "tags") return;
    if (logoPreviews.pill && logoPreviews.circle && logoPreviews.shield) return;
    let active = true;
    Promise.all([
      renderLogoStickerDataUrl("pill"),
      renderLogoStickerDataUrl("circle"),
      renderLogoStickerDataUrl("shield"),
    ]).then(([pill, circle, shield]) => {
      if (active) setLogoPreviews({ pill, circle, shield });
    });
    return () => {
      active = false;
    };
  }, [adminSection, logoPreviews.pill, logoPreviews.circle, logoPreviews.shield]);

  const loadFromFirestore = async (lang: AwarenessLanguage) => {
    setLoadingRemote(true);
    setStatusMsg(null);
    try {
      const [manifestSnap, contentSnap] = await Promise.all([
        getDoc(doc(db, "awareness_meta", "manifest")),
        getDoc(doc(db, "awareness_content", lang)),
      ]);
      const ver = manifestSnap.exists()
        ? Number(manifestSnap.data()?.version || 1)
        : 1;
      setRemoteVersion(ver);

      if (contentSnap.exists()) {
        const data = contentSnap.data() as AwarenessContentBundle;
        if (Array.isArray(data.guides) && data.guides.length > 0) {
          setBundle(data);
          setHasUnsavedChanges(false);
          setLoadingRemote(false);
          return;
        }
      }
      const fallback = getCachedBundle(lang);
      setBundle(fallback);
      setHasUnsavedChanges(false);
    } catch (e) {
      setStatusMsg({
        type: "err",
        text: `Failed to load from Firestore: ${
          e instanceof Error ? e.message : String(e)
        }`,
      });
    } finally {
      setLoadingRemote(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadFromFirestore(language);
    }
  }, [isAdmin, language]);

  const loadAdminOrders = async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(ADMIN_API_ORDERS, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list: AdminOrderItem[] = Array.isArray(data.orders) ? data.orders : [];
        setAdminOrders(list);
        const drafts: Record<string, string> = {};
        for (const o of list) {
          drafts[o.id] = o.awbTracking || "";
        }
        setAwbDrafts(drafts);
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    fulfillmentStatus: string
  ) => {
    if (!user) return;
    setSavingOrderId(orderId);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${ADMIN_API_ORDERS}/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fulfillmentStatus,
          awbTracking: awbDrafts[orderId] ?? "",
        }),
      });
      if (res.ok) {
        await loadAdminOrders();
      }
    } finally {
      setSavingOrderId(null);
    }
  };

  const loadBatchTags = async () => {
    if (!user) return;
    setBatchLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(ADMIN_API_TAGS, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const tagsList: BatchTagItem[] = Array.isArray(data.tags)
          ? data.tags
          : [];
        setBatchTags(tagsList);
        setBatches(Array.isArray(data.batches) ? data.batches : []);
        if (data.stats) {
          setBatchStats({
            total: Number(data.stats.total ?? tagsList.length),
            claimed: Number(data.stats.claimed ?? 0),
            unclaimed: Number(data.stats.unclaimed ?? 0),
          });
        } else {
          const claimed = tagsList.filter((t) => t.claimed).length;
          setBatchStats({
            total: tagsList.length,
            claimed,
            unclaimed: tagsList.length - claimed,
          });
        }
      }
    } catch {
    } finally {
      setBatchLoading(false);
    }
  };

  const getCurrentCardTypeLabel = () => {
    const themeLabel =
      stickerTheme === "shield"
        ? "Shield"
        : stickerTheme === "light"
          ? "Light Pearl"
          : "Dark Gold";
    const sizeLabel = batchPrintSize === "bike" ? "Bike" : "Car";
    return `${themeLabel} · ${sizeLabel}`;
  };

  const handleGenerateBatch = async () => {
    if (!user) return;
    setBatchLoading(true);
    setStatusMsg(null);
    const trimmedName = newBatchName.trim();
    const selectedCardType = getCurrentCardTypeLabel();
    try {
      const token = await user.getIdToken();
      const res = await fetch(ADMIN_API_TAGS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          count: batchCount,
          batchName: trimmedName || undefined,
          printCardType: selectedCardType,
        }),
      });
      if (!res.ok) throw new Error("Failed to generate batch.");
      const data = await res.json();
      const created = Array.isArray(data.tags) ? data.tags : [];
      setBatchTags((prev) => [...created, ...prev]);
      if (data.batchCode) {
        setBatches((prev) => [
          {
            batchCode: data.batchCode,
            batchName: data.batchName ?? (trimmedName || null),
            count: created.length,
            claimed: 0,
            unclaimed: created.length,
            printStatus: "not_printed",
            printCardType: data.printCardType ?? selectedCardType,
            generated: true,
            isSelf: false,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setNewBatchName("");
      setBatchStats((prev) => ({
        total: prev.total + created.length,
        claimed: prev.claimed,
        unclaimed: prev.unclaimed + created.length,
      }));
      setStatusMsg({
        type: "ok",
        text: `Generated batch ${trimmedName ? `"${trimmedName}" (${data.batchCode || ""})` : data.batchCode || ""} — ${created.length} unclaimed stickers.`,
      });
    } catch (e) {
      setStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Batch generation failed.",
      });
    } finally {
      setBatchLoading(false);
    }
  };

  const fetchBatchTagsForCode = async (
    batchCode?: string
  ): Promise<BatchTagItem[]> => {
    if (!batchCode && batchTags.length > 0) {
      const unclaimed = batchTags.filter((t) => !t.claimed);
      return unclaimed.length > 0 ? unclaimed : batchTags;
    }
    if (!user) return [];
    const token = await user.getIdToken();
    const url = batchCode
      ? `${ADMIN_API_TAGS}?batch_code=${encodeURIComponent(batchCode)}`
      : `${ADMIN_API_TAGS}?include_tags=true`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.tags) ? data.tags : [];
  };

  const loadPrivacyAccounts = async () => {
    if (!user) return;
    setLoadingPrivacyAccounts(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        "https://healing-milestones-api.onrender.com/api/tags-qr/admin/privacy-accounts",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setPrivacyAccounts(Array.isArray(data?.accounts) ? data.accounts : []);
      }
    } finally {
      setLoadingPrivacyAccounts(false);
    }
  };

  const handleCleanupUnclaimed = async (dryRun: boolean) => {
    if (!user) return;
    setCleaningUnclaimed(true);
    setStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        "https://healing-milestones-api.onrender.com/api/tags-qr/admin/cleanup-unclaimed",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            dryRun,
            keepPrinted: keepPrintedOnCleanup,
            confirmPhrase: dryRun ? undefined : cleanupConfirmPhrase,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Cleanup failed.");
      }
      if (dryRun) {
        setCleanupPreview({
          keptOwnedCount: Number(data.keptOwnedCount ?? 0),
          keptOrderedCount: Number(data.keptOrderedCount ?? 0),
          keptPrintedCount: Number(data.keptPrintedCount ?? 0),
          deleteCount: Number(data.deleteCount ?? 0),
        });
      } else {
        setCleanupPreview(null);
        setCleanupConfirmPhrase("");
        setStatusMsg({
          type: "ok",
          text: `Deleted ${data.deleteCount ?? 0} unclaimed QR tags. Kept ${data.keptOwnedCount ?? 0} owned + ${data.keptOrderedCount ?? 0} ordered + ${data.keptPrintedCount ?? 0} printed tags.`,
        });
        await loadBatchTags();
      }
    } catch (e) {
      setStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Cleanup failed.",
      });
    } finally {
      setCleaningUnclaimed(false);
    }
  };

  const handleRestorePrintedCodes = async (overrideCodes?: string[]) => {
    if (!user) return;
    const rawList =
      overrideCodes && overrideCodes.length > 0
        ? overrideCodes
        : restoreCodesInput
            .split(/[\s,]+/)
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean);
    const codes = Array.from(new Set(rawList));
    if (codes.length === 0) return;
    setRestoringCodes(true);
    setStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        "https://healing-milestones-api.onrender.com/api/tags-qr/admin/restore-codes",
        {
          method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ codes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Restore failed.");
      }
      setRestoreCodesInput("");
      setStatusMsg({
        type: "ok",
        text: `Restored ${data.addedCount ?? 0} printed QR code(s) into batch ${data.batchCode} (${data.skippedExistingCount ?? 0} already existed).`,
      });
      await loadBatchTags();
    } catch (e) {
      setStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Restore failed.",
      });
    } finally {
      setRestoringCodes(false);
    }
  };

  const toggleExpandBatch = async (batchCode: string) => {
    setSelectedBatchCodes([]);
    if (expandedBatch === batchCode) {
      setExpandedBatch(null);
      setExpandedBatchTags([]);
      return;
    }
    setExpandedBatch(batchCode);
    setLoadingExpanded(true);
    try {
      const list = await fetchBatchTagsForCode(batchCode);
      setExpandedBatchTags(list);
    } finally {
      setLoadingExpanded(false);
    }
  };

  const handleUpdateBatchMeta = async (
    batchCode: string,
    patch: {
      printStatus?:
        | "not_printed"
        | "pending_print"
        | "sent_to_print"
        | "printed"
        | "in_use";
      batchName?: string;
      printCardType?: string;
    }
  ) => {
    if (!user) return;
    const prevBatch = batches.find((b) => b.batchCode === batchCode);
    // Auto-record currently selected card type when marking Sent to Print / Printed / In Use if unset
    const effectivePatch = { ...patch };
    if (
      patch.printStatus &&
      ["sent_to_print", "printed", "in_use"].includes(patch.printStatus) &&
      !prevBatch?.printCardType &&
      !patch.printCardType
    ) {
      effectivePatch.printCardType = getCurrentCardTypeLabel();
    }

    setBatches((prev) =>
      prev.map((b) =>
        b.batchCode === batchCode
          ? {
              ...b,
              ...(effectivePatch.printStatus !== undefined
                ? { printStatus: effectivePatch.printStatus }
                : {}),
              ...(effectivePatch.batchName !== undefined
                ? { batchName: effectivePatch.batchName.trim() || null }
                : {}),
              ...(effectivePatch.printCardType !== undefined
                ? { printCardType: effectivePatch.printCardType.trim() || null }
                : {}),
            }
          : b
      )
    );
    setStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${ADMIN_API_TAGS}/${encodeURIComponent(batchCode)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(effectivePatch),
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail || `Failed to update batch (${res.status}).`);
      }
      if (effectivePatch.printStatus) {
        const label =
          effectivePatch.printStatus === "in_use"
            ? "In Use"
            : effectivePatch.printStatus === "printed"
              ? "Printed"
              : effectivePatch.printStatus === "sent_to_print"
                ? "Sent to Print"
                : "Not Yet Printed";
        setStatusMsg({
          type: "ok",
          text: `Batch ${batchCode} marked as ${label}${effectivePatch.printCardType ? ` (${effectivePatch.printCardType})` : ""}.`,
        });
      } else if (effectivePatch.batchName !== undefined) {
        setStatusMsg({
          type: "ok",
          text: effectivePatch.batchName.trim()
            ? `Batch ${batchCode} named "${effectivePatch.batchName.trim()}".`
            : `Cleared custom name for ${batchCode}.`,
        });
      } else if (effectivePatch.printCardType !== undefined) {
        setStatusMsg({
          type: "ok",
          text: `Batch ${batchCode} card type set to ${effectivePatch.printCardType}.`,
        });
      }
    } catch (e) {
      if (prevBatch) {
        setBatches((prev) =>
          prev.map((b) => (b.batchCode === batchCode ? prevBatch : b))
        );
      }
      setStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Could not update batch.",
      });
    }
  };

  const handleUpdateBatchStatus = async (
    batchCode: string,
    printStatus:
      | "not_printed"
      | "pending_print"
      | "sent_to_print"
      | "printed"
      | "in_use"
  ) => handleUpdateBatchMeta(batchCode, { printStatus });

  const handleDeleteBatch = async () => {
    if (!user || !deleteBatchTarget) return;
    const targetCode = deleteBatchTarget.batchCode;
    if (
      deleteBatchConfirmInput.trim().toUpperCase() !== targetCode.toUpperCase()
    ) {
      setDeleteBatchError(`Type "${targetCode}" exactly to confirm.`);
      return;
    }

    setDeletingBatch(true);
    setDeleteBatchError(null);
    try {
      // Live Google re-authentication gate before destructive batch deletion
      await reauthenticateWithPopup(user, googleProvider);
      const freshToken = await user.getIdToken(true);

      const res = await fetch(
        `${ADMIN_API_TAGS}/${encodeURIComponent(targetCode)}/delete`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${freshToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            confirmBatchCode: deleteBatchConfirmInput.trim(),
            deleteClaimed: deleteBatchIncludeClaimed,
          }),
        }
      );

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          data?.detail || `Failed to delete batch (${res.status}).`
        );
      }

      if (expandedBatch === targetCode) {
        setExpandedBatch(null);
        setExpandedBatchTags([]);
        setSelectedBatchCodes([]);
      }

      setDeleteBatchTarget(null);
      setDeleteBatchConfirmInput("");
      setDeleteBatchIncludeClaimed(false);

      await loadBatchTags();

      const keptTotal =
        (data?.keptClaimedCount || 0) + (data?.keptOrderedCount || 0);
      setStatusMsg({
        type: "ok",
        text:
          keptTotal > 0
            ? `Deleted ${data?.deletedCount ?? 0} unclaimed QR tag(s) from ${targetCode}. Kept ${keptTotal} claimed/ordered tag(s) safe.`
            : `Permanently deleted batch ${targetCode} (${data?.deletedCount ?? 0} QR tags).`,
      });
    } catch (e: unknown) {
      const code =
        typeof e === "object" && e !== null && "code" in e
          ? String((e as { code?: unknown }).code)
          : "";
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        setDeleteBatchError(
          "Google verification cancelled — batch was not deleted."
        );
      } else if (code === "auth/user-mismatch") {
        setDeleteBatchError(
          "Please verify with the same admin Google account currently signed in."
        );
      } else {
        setDeleteBatchError(
          e instanceof Error ? e.message : "Could not delete batch."
        );
      }
    } finally {
      setDeletingBatch(false);
    }
  };

  const handleExportBatchCsv = async (batchCode?: string) => {
    const list = await fetchBatchTagsForCode(batchCode);
    if (list.length === 0) return;
    const rows = ["tagCode,url", ...list.map((t) => `${t.tagCode},${t.url}`)];
    const blob = new Blob([rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = batchCode
      ? `healing-milestones-${batchCode}-${list.length}.csv`
      : `healing-milestones-stickers-${list.length}.csv`;
    link.click();
  };

  const renderStickerCardDataUrl = async (
    tagCode: string,
    qrUrl?: string,
    theme: "dark" | "light" | "shield" = stickerTheme,
    vehicleSize: "car" | "bike" = "car"
  ): Promise<string> => {
    return renderSharedStickerCardDataUrl({
      tagCode,
      qrUrl,
      theme,
      vehicleSize,
      headlineOverride: theme === "shield" ? undefined : "Scan to Contact Owner",
    });
  };

  const handleDownloadMasterTemplate = async (
    themeOverride?: "dark" | "light" | "shield"
  ) => {
    const targetTheme = themeOverride || stickerTheme;
    const dataUrl = await renderStickerCardDataUrl(
      "HMXXXXXXXX",
      undefined,
      targetTheme
    );
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `healing-milestones-master-template-${targetTheme}.png`;
    link.click();
  };

  const rotateDataUrl90 = (src: string): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.height;
        canvas.height = img.width;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });

  const SHEET_DIMENSIONS_MM: Record<
    "13x19" | "a4" | "a3",
    { w: number; h: number; label: string }
  > = {
    "13x19": { w: 330.2, h: 482.6, label: "13×19 in" },
    a4: { w: 210.0, h: 297.0, label: "A4" },
    a3: { w: 297.0, h: 420.0, label: "A3" },
  };

  const STICKER_DIMENSIONS_MM: Record<"car" | "bike", { w: number; h: number }> =
    {
      car: {
        w: Number((carWidthIn * 25.4).toFixed(2)),
        h: Number((carWidthIn * (1100 / 900) * 25.4).toFixed(2)),
      },
      bike: {
        w: Number((bikeWidthIn * 25.4).toFixed(2)),
        h: Number((bikeWidthIn * (1100 / 900) * 25.4).toFixed(2)),
      },
    };

  const computeSheetGridStats = (
    sheetSize: "13x19" | "a4" | "a3",
    stickerSize: "car" | "bike",
    gapX: number,
    gapY: number,
    margin: number,
    orientation: "auto" | "portrait" | "landscape"
  ) => {
    const sheet = SHEET_DIMENSIONS_MM[sheetSize];
    const sticker = STICKER_DIMENSIONS_MM[stickerSize];
    const safeGapX = Math.max(0, gapX);
    const safeGapY = Math.max(0, gapY);
    const safeMargin = Math.max(0, margin);
    const printableW = Math.max(10, sheet.w - 2 * safeMargin);
    const printableH = Math.max(10, sheet.h - 2 * safeMargin);

    const fitGrid = (w: number, h: number) => {
      const cols =
        w <= printableW
          ? Math.floor((printableW + safeGapX + 0.01) / (w + safeGapX))
          : 0;
      const rows =
        h <= printableH
          ? Math.floor((printableH + safeGapY + 0.01) / (h + safeGapY))
          : 0;
      return { cols, rows, count: cols * rows };
    };

    const portrait = fitGrid(sticker.w, sticker.h);
    const landscape = fitGrid(sticker.h, sticker.w);

    const rotated =
      orientation === "landscape"
        ? true
        : orientation === "portrait"
          ? false
          : landscape.count > portrait.count;

    const chosen = rotated ? landscape : portrait;
    return {
      cols: chosen.cols,
      rows: chosen.rows,
      perSheet: chosen.count,
      rotated,
      portraitCount: portrait.count,
      landscapeCount: landscape.count,
      printableW,
      printableH,
      sheetW: sheet.w,
      sheetH: sheet.h,
      gapX: safeGapX,
      gapY: safeGapY,
      margin: safeMargin,
    };
  };

  const sheetGridStats = computeSheetGridStats(
    composerSheetSize,
    batchPrintSize,
    printGapX,
    printGapY,
    printMargin,
    printOrientation
  );

  const packSheetPages = <
    T extends {
      tagCode: string;
      url: string;
      theme: "dark" | "light" | "shield";
      size: "car" | "bike";
      src: string;
    },
  >(
    rendered: T[],
    sheetSize: "13x19" | "a4" | "a3"
  ) => {
    const sheet = SHEET_DIMENSIONS_MM[sheetSize];
    const safeMargin = Math.max(0, printMargin);
    const GAP_X = Math.max(0, printGapX);
    const GAP_Y = Math.max(0, printGapY);
    const MAX_W = Math.max(10, sheet.w - 2 * safeMargin);
    const MAX_H = Math.max(10, sheet.h - 2 * safeMargin);
    type PackedItem = T & { wMm: number; hMm: number; rotated: boolean };
    const pages: PackedItem[][][] = [];
    let currentPage: PackedItem[][] = [];
    let currentRow: PackedItem[] = [];
    let rowW = 0;
    let rowH = 0;
    let pageH = 0;

    for (const card of rendered) {
      const stats = computeSheetGridStats(
        sheetSize,
        card.size,
        GAP_X,
        GAP_Y,
        safeMargin,
        printOrientation
      );
      const rotated = stats.rotated;
      const base = STICKER_DIMENSIONS_MM[card.size];
      const wMm = rotated ? base.h : base.w;
      const hMm = rotated ? base.w : base.h;
      const nextRowW = currentRow.length === 0 ? wMm : rowW + GAP_X + wMm;
      if (nextRowW > MAX_W + 0.01 && currentRow.length > 0) {
        const nextPageH =
          currentPage.length === 0 ? rowH : pageH + GAP_Y + rowH;
        if (nextPageH > MAX_H + 0.01 && currentPage.length > 0) {
          pages.push(currentPage);
          currentPage = [currentRow];
          pageH = rowH;
        } else {
          currentPage.push(currentRow);
          pageH = nextPageH;
        }
        currentRow = [{ ...card, wMm, hMm, rotated }];
        rowW = wMm;
        rowH = hMm;
      } else {
        currentRow.push({ ...card, wMm, hMm, rotated });
        rowW = nextRowW;
        rowH = Math.max(rowH, hMm);
      }
    }
    if (currentRow.length > 0) {
      const nextPageH =
        currentPage.length === 0 ? rowH : pageH + GAP_Y + rowH;
      if (nextPageH > MAX_H + 0.01 && currentPage.length > 0) {
        pages.push(currentPage);
        pages.push([currentRow]);
      } else {
        currentPage.push(currentRow);
        pages.push(currentPage);
      }
    }
    return {
      pages,
      sheetW: sheet.w,
      sheetH: sheet.h,
      margin: safeMargin,
      GAP_X,
      GAP_Y,
    };
  };

  const buildShieldCutPathMm = (
    ox: number,
    oy: number,
    wMm: number,
    hMm: number
  ): string => {
    const sx = wMm / 720;
    const sy = hMm / 880;
    const px = (x: number) => (ox + x * sx).toFixed(2);
    const py = (y: number) => (oy + y * sy).toFixed(2);

    const left = 26;
    const right = 694;
    const topPeakY = 26;
    const shoulderY = 92;
    const shoulderR = 14;
    const waistY = 485;
    const waistInset = 10;
    const bottomY = 856;
    const tipRound = 9;
    const cx = 360;

    return [
      `M ${px(cx)} ${py(topPeakY)}`,
      `Q ${px(561.6)} ${py(topPeakY + 12)} ${px(right - shoulderR)} ${py(shoulderY - 4)}`,
      `Q ${px(right)} ${py(shoulderY)} ${px(right)} ${py(shoulderY + shoulderR)}`,
      `L ${px(right - waistInset)} ${py(waistY)}`,
      `C ${px(right - waistInset - 10)} ${py(665)} ${px(cx + 150)} ${py(782)} ${px(cx + tipRound)} ${py(bottomY - 4)}`,
      `Q ${px(cx)} ${py(bottomY + 3)} ${px(cx - tipRound)} ${py(bottomY - 4)}`,
      `C ${px(cx - 150)} ${py(782)} ${px(left + waistInset + 10)} ${py(665)} ${px(left + waistInset)} ${py(waistY)}`,
      `L ${px(left)} ${py(shoulderY + shoulderR)}`,
      `Q ${px(left)} ${py(shoulderY)} ${px(left + shoulderR)} ${py(shoulderY - 4)}`,
      `Q ${px(158.4)} ${py(topPeakY + 12)} ${px(cx)} ${py(topPeakY)}`,
      "Z",
    ].join(" ");
  };

  const handleDownloadCorelSvg = async (
    items: {
      tagCode: string;
      url: string;
      theme: "dark" | "light" | "shield";
      size: "car" | "bike";
    }[],
    sheetSize: "13x19" | "a4" | "a3" = composerSheetSize,
    filePrefix = "healing-milestones-corel"
  ) => {
    if (items.length === 0) return;
    setPrintingSheet(true);
    try {
      // Pure vector export: 1 lightweight unlocked SVG file per sheet (no multi-page mega-files).
      const prepared = items.map((item) => ({ ...item, src: "" }));
      const { pages, sheetW, sheetH, margin, GAP_X, GAP_Y } = packSheetPages(
        prepared,
        sheetSize
      );
      const topMargin = margin;

      const svgFiles: { name: string; content: string }[] = [];

      pages.forEach((pageRows, pageIdx) => {
        const artworkEls: string[] = [];
        let curY = topMargin;

        for (const row of pageRows) {
          const rowTotalW =
            row.reduce((acc, c) => acc + c.wMm, 0) +
            Math.max(0, row.length - 1) * GAP_X;
          let curX = (sheetW - rowTotalW) / 2;
          const rowMaxH = Math.max(...row.map((c) => c.hMm));

          for (const c of row) {
            const yOffset = curY + (rowMaxH - c.hMm) / 2;
            artworkEls.push(
              buildPureVectorStickerSvgGroup({
                tagCode: c.tagCode,
                qrUrl: c.url,
                theme: c.theme,
                xMm: curX,
                yMm: yOffset,
                wMm: c.wMm,
                hMm: c.hMm,
                rotated: c.rotated,
              })
            );
            curX += c.wMm + GAP_X;
          }
          curY += rowMaxH + GAP_Y;
        }

        const defsBlock = buildCorelVectorDefs();
        const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW.toFixed(2)}mm" height="${sheetH.toFixed(2)}mm" viewBox="0 0 ${sheetW.toFixed(2)} ${sheetH.toFixed(2)}">${defsBlock ? `\n${defsBlock}` : ""}
${artworkEls.join("\n")}
</svg>`;

        const pageNum = String(pageIdx + 1).padStart(2, "0");
        svgFiles.push({
          name: `${filePrefix}-${sheetSize}-sheet-${pageNum}.svg`,
          content: svgContent,
        });
      });

      if (svgFiles.length === 1) {
        const blob = new Blob([svgFiles[0].content], {
          type: "image/svg+xml;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = svgFiles[0].name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setStatusMsg({
          type: "ok",
          text: `Downloaded 1 unlocked CorelDRAW SVG (${items.length} stickers, baked mm vectors — zero transforms, zero locks).`,
        });
      } else {
        const zipBlob = buildZipBlob(svgFiles);
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${filePrefix}-${sheetSize}-${items.length}pcs-${svgFiles.length}sheets.zip`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setStatusMsg({
          type: "ok",
          text: `Downloaded 1 ZIP containing ${svgFiles.length} unlocked CorelDRAW SVG sheets (${items.length} stickers total, baked mm vectors — zero locks).`,
        });
      }
    } finally {
      setPrintingSheet(false);
    }
  };

  const openA3PrintWindow = async (
    items: {
      tagCode: string;
      url: string;
      theme: "dark" | "light" | "shield";
      size: "car" | "bike";
    }[],
    sheetSize: "13x19" | "a4" | "a3" = composerSheetSize
  ) => {
    if (items.length === 0) return;
    const win = window.open("", "_blank");
    if (!win) {
      setStatusMsg({
        type: "err",
        text: "Pop-up blocked. Please allow pop-ups to open the print sheet.",
      });
      return;
    }
    setPrintingSheet(true);
    try {
      // 100% pure-vector inline <svg> pages (tiny PDF size ~3-6 MB for 512 QRs, razor-sharp at any DPI)
      const prepared = items.map((item) => ({ ...item, src: "" }));
      const { pages, sheetW, sheetH, margin, GAP_X, GAP_Y } = packSheetPages(
        prepared,
        sheetSize
      );

      const pageRule =
        sheetSize === "13x19"
          ? `size: 13in 19in; margin: 0;`
          : sheetSize === "a4"
            ? `size: A4 portrait; margin: 0;`
            : `size: A3 portrait; margin: 0;`;

      const pageSvgs = pages.map((pageRows) => {
        const artworkEls: string[] = [];
        let curY = margin;
        for (const row of pageRows) {
          const rowTotalW =
            row.reduce((acc, c) => acc + c.wMm, 0) +
            Math.max(0, row.length - 1) * GAP_X;
          let curX = (sheetW - rowTotalW) / 2;
          const rowMaxH = Math.max(...row.map((c) => c.hMm));
          for (const c of row) {
            const yOffset = curY + (rowMaxH - c.hMm) / 2;
            artworkEls.push(
              buildPureVectorStickerSvgGroup({
                tagCode: c.tagCode,
                qrUrl: c.url,
                theme: c.theme,
                xMm: curX,
                yMm: yOffset,
                wMm: c.wMm,
                hMm: c.hMm,
                rotated: c.rotated,
              })
            );
            curX += c.wMm + GAP_X;
          }
          curY += rowMaxH + GAP_Y;
        }
        return `<div class="page"><svg xmlns="http://www.w3.org/2000/svg" width="${sheetW.toFixed(2)}mm" height="${sheetH.toFixed(2)}mm" viewBox="0 0 ${sheetW.toFixed(2)} ${sheetH.toFixed(2)}">${artworkEls.join("")}</svg></div>`;
      });

      win.document.open();
      win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title></title>
  <style>
    @page { ${pageRule} }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .page {
      width: ${sheetW}mm;
      height: ${sheetH}mm;
      margin: 0 auto;
      overflow: hidden;
      page-break-after: always;
    }
    .page:last-child { page-break-after: auto; }
    .page svg { display: block; width: ${sheetW}mm; height: ${sheetH}mm; }
  </style>
</head>
<body>
  ${pageSvgs.join("\n")}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
</body>
</html>`);
      win.document.close();
    } finally {
      setPrintingSheet(false);
    }
  };

  const handlePrintA3Sheet = async (batchCode?: string) => {
    const list = await fetchBatchTagsForCode(batchCode);
    if (list.length === 0) return;
    await openA3PrintWindow(
      list.map((t) => ({
        tagCode: t.tagCode,
        url: t.url,
        theme: stickerTheme,
        size: batchPrintSize,
      }))
    );
  };

  const parseOrderTemplate = (
    raw?: string | null
  ): { theme: "dark" | "light" | "shield"; size: "car" | "bike" } => {
    const s = (raw || "").toLowerCase();
    const theme: "dark" | "light" | "shield" = s.includes("shield")
      ? "shield"
      : s.includes("light")
        ? "light"
        : "dark";
    const size: "car" | "bike" = s.includes("bike") ? "bike" : "car";
    return { theme, size };
  };

  const loadComposerBatch = async (batchCode: string) => {
    setComposerBatchCode(batchCode);
    if (!batchCode) {
      setComposerBatchTags([]);
      return;
    }
    setComposerLoadingBatch(true);
    try {
      const list = await fetchBatchTagsForCode(batchCode);
      setComposerBatchTags(list);
    } finally {
      setComposerLoadingBatch(false);
    }
  };

  const openComposerForBatch = async (batchCode?: string) => {
    const target = batchCode || batches[0]?.batchCode || "";
    setComposerOpen(true);
    if (target) {
      await loadComposerBatch(target);
    }
  };

  const handleLoadPendingOrdersToComposer = () => {
    const pending = adminOrders.filter(
      (o) =>
        o.category === "sticker" &&
        o.fulfillmentStatus === "pending" &&
        Boolean(o.tagCode)
    );
    if (pending.length === 0) {
      setStatusMsg({
        type: "err",
        text: "No pending sticker delivery orders with a QR code found.",
      });
      return;
    }
    const items: typeof composerQueue = [];
    for (const o of pending) {
      const code = (o.tagCode || "").trim().toUpperCase();
      if (!code) continue;
      const { theme, size } = parseOrderTemplate(o.stickerTemplate);
      const qty = o.label.toLowerCase().includes("2x") ? 2 : 1;
      for (let i = 0; i < qty; i++) {
        items.push({
          id: `order-${o.id}-${i}-${Date.now()}-${Math.random()}`,
          tagCode: code,
          url: `https://healingmilestones.in/tag/${code}`,
          theme,
          size,
          source: `Order (${o.recipientName || o.userEmail})`,
        });
      }
    }
    setComposerQueue((prev) => [...prev, ...items]);
    setStatusMsg({
      type: "ok",
      text: `Added ${items.length} sticker(s) from ${pending.length} pending order(s) to the A3 queue.`,
    });
  };

  const handleAddBatchMixToComposer = () => {
    if (composerBatchTags.length === 0) {
      setStatusMsg({
        type: "err",
        text: "Select a batch with codes first.",
      });
      return;
    }
    const alreadyQueued = new Set(composerQueue.map((q) => q.tagCode));
    let pool = composerBatchTags.filter(
      (t) => !t.claimed && !alreadyQueued.has(t.tagCode)
    );
    if (pool.length === 0) {
      pool = composerBatchTags.filter((t) => !alreadyQueued.has(t.tagCode));
    }
    if (pool.length === 0) {
      setStatusMsg({
        type: "err",
        text: "All codes in this batch are already in the A3 print queue.",
      });
      return;
    }
    if (composerRandomizeCodes) {
      pool = [...pool].sort(() => Math.random() - 0.5);
    }

    const allocations: ("dark" | "light" | "shield")[] = [];
    for (let i = 0; i < Math.max(0, composerCounts.dark); i++) {
      allocations.push("dark");
    }
    for (let i = 0; i < Math.max(0, composerCounts.light); i++) {
      allocations.push("light");
    }
    for (let i = 0; i < Math.max(0, composerCounts.shield); i++) {
      allocations.push("shield");
    }
    if (allocations.length === 0) {
      setStatusMsg({
        type: "err",
        text: "Set at least 1 sticker count across Dark Gold, Light Pearl, or Shield.",
      });
      return;
    }

    const toTake = Math.min(allocations.length, pool.length);
    const added: typeof composerQueue = [];
    for (let i = 0; i < toTake; i++) {
      const tag = pool[i];
      added.push({
        id: `batch-${tag.tagCode}-${i}-${Date.now()}`,
        tagCode: tag.tagCode,
        url: tag.url,
        theme: allocations[i],
        size: composerBatchSize,
        source: `Batch ${composerBatchCode}`,
      });
    }
    setComposerQueue((prev) => [...prev, ...added]);
    setStatusMsg({
      type: "ok",
      text: `Added ${added.length} ${composerBatchSize.toUpperCase()} sticker(s) from ${composerBatchCode} to A3 queue.`,
    });
  };

  const handleAddSpecificCodesToComposer = () => {
    const rawCodes = composerCodesInput
      .split(/[\s,;]+/)
      .map((c) => c.trim().toUpperCase())
      .filter((c) => c.length >= 4);
    if (rawCodes.length === 0) {
      setStatusMsg({
        type: "err",
        text: "Enter or select at least one tag code (e.g. HM9RAPJJ).",
      });
      return;
    }
    const batchMap = new Map(
      composerBatchTags.map((t) => [t.tagCode.toUpperCase(), t.url])
    );
    const added: typeof composerQueue = rawCodes.map((code, idx) => ({
      id: `code-${code}-${idx}-${Date.now()}`,
      tagCode: code,
      url: batchMap.get(code) || `https://healingmilestones.in/tag/${code}`,
      theme: composerSelectedTheme,
      size: composerBatchSize,
      source: composerBatchCode ? `Selected (${composerBatchCode})` : "Manual",
    }));
    setComposerQueue((prev) => [...prev, ...added]);
    setComposerCodesInput("");
    setStatusMsg({
      type: "ok",
      text: `Added ${added.length} ${composerSelectedTheme} (${composerBatchSize}) sticker(s) to A3 queue.`,
    });
  };

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return bundle.guides;
    return bundle.guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q)
    );
  }, [bundle.guides, searchQuery]);

  const activeGuide = editingId
    ? bundle.guides.find((g) => g.id === editingId) ?? null
    : null;

  const updateGuide = (updater: (g: EmergencyGuide) => EmergencyGuide) => {
    if (!editingId) return;
    setHasUnsavedChanges(true);
    setBundle((prev) => ({
      ...prev,
      guides: prev.guides.map((g) => (g.id === editingId ? updater(g) : g)),
    }));
  };

  const handleCreateGuide = () => {
    const newId = `guide_${Date.now().toString(36)}`;
    const newGuide: EmergencyGuide = {
      id: newId,
      title: language === "hi" ? "नया आपातकालीन गाइड" : "New Emergency Guide",
      subtitle:
        language === "hi"
          ? "संक्षिप्त विवरण जोड़ें"
          : "Add a short description",
      category: "cardiac",
      isCritical: false,
      hasMetronome: false,
      estimatedReadMinutes: 2,
      whenToCallEmergency:
        language === "hi"
          ? "आपातकालीन स्थिति में तुरंत कॉल करें।"
          : "Call emergency services immediately if symptoms are severe.",
      steps: [
        {
          stepNumber: 1,
          title: language === "hi" ? "पहला कदम" : "First Step",
          instruction: "",
          voicePrompt: "",
        },
      ],
      doNots: [""],
      quizzes: [
        {
          question: "",
          options: ["", "", ""],
          correctIndex: 0,
          explanation: "",
        },
      ],
    };
    setBundle((prev) => ({
      ...prev,
      guides: [newGuide, ...prev.guides],
    }));
    setHasUnsavedChanges(true);
    setEditingId(newId);
    setTab("basic");
  };

  const handleDeleteGuide = (id: string) => {
    setBundle((prev) => {
      const nextSimple = { ...prev.scienceSimple };
      const nextClinical = { ...prev.scienceClinical };
      const nextQuizzes = { ...prev.scienceQuizzes };
      delete nextSimple[id];
      delete nextClinical[id];
      delete nextQuizzes[id];
      return {
        ...prev,
        guides: prev.guides.filter((g) => g.id !== id),
        scienceSimple: nextSimple,
        scienceClinical: nextClinical,
        scienceQuizzes: nextQuizzes,
      };
    });
    setHasUnsavedChanges(true);
    setConfirmDeleteId(null);
    if (editingId === id) {
      setEditingId(null);
    }
  };

  const handleRenameGuideId = (oldId: string, rawNewId: string) => {
    const newId = slugifyId(rawNewId);
    if (!newId || newId === oldId) return;
    if (bundle.guides.some((g) => g.id === newId)) return;

    setBundle((prev) => {
      const nextSimple = { ...prev.scienceSimple };
      const nextClinical = { ...prev.scienceClinical };
      const nextQuizzes = { ...prev.scienceQuizzes };
      if (nextSimple[oldId]) {
        nextSimple[newId] = nextSimple[oldId];
        delete nextSimple[oldId];
      }
      if (nextClinical[oldId]) {
        nextClinical[newId] = nextClinical[oldId];
        delete nextClinical[oldId];
      }
      if (nextQuizzes[oldId]) {
        nextQuizzes[newId] = nextQuizzes[oldId];
        delete nextQuizzes[oldId];
      }
      return {
        ...prev,
        guides: prev.guides.map((g) =>
          g.id === oldId ? { ...g, id: newId } : g
        ),
        scienceSimple: nextSimple,
        scienceClinical: nextClinical,
        scienceQuizzes: nextQuizzes,
      };
    });
    setEditingId(newId);
    setHasUnsavedChanges(true);
  };

  const activeScienceMap =
    scienceDepth === "clinical" ? bundle.scienceClinical : bundle.scienceSimple;
  const activeScience: EmergencyScienceInfo =
    (editingId ? activeScienceMap[editingId] : undefined) ?? {
      bodyMechanism: "",
      facts: [],
      mythBuster: "",
      reference: "AHA / Red Cross / WHO First-Aid Guidelines",
    };

  const updateScience = (
    updater: (s: EmergencyScienceInfo) => EmergencyScienceInfo
  ) => {
    if (!editingId) return;
    setHasUnsavedChanges(true);
    const key =
      scienceDepth === "clinical" ? "scienceClinical" : "scienceSimple";
    setBundle((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [editingId]: updater(activeScience),
      },
    }));
  };

  const activeScienceQuizzes: EmergencyQuizQuestion[] =
    (editingId ? bundle.scienceQuizzes[editingId] : undefined) ?? [];

  const updateScienceQuizzes = (
    updater: (list: EmergencyQuizQuestion[]) => EmergencyQuizQuestion[]
  ) => {
    if (!editingId) return;
    setHasUnsavedChanges(true);
    setBundle((prev) => ({
      ...prev,
      scienceQuizzes: {
        ...prev.scienceQuizzes,
        [editingId]: updater(activeScienceQuizzes),
      },
    }));
  };

  const handlePublish = async () => {
    setPublishing(true);
    setStatusMsg(null);
    try {
      const nextVersion = Math.max(remoteVersion, bundle.version) + 1;
      const payload: AwarenessContentBundle = {
        ...bundle,
        version: nextVersion,
        language,
      };
      await Promise.all([
        setDoc(doc(db, "awareness_content", language), payload),
        setDoc(doc(db, "awareness_meta", "manifest"), {
          version: nextVersion,
          updatedAt: new Date().toISOString(),
        }),
      ]);
      setBundle(payload);
      setRemoteVersion(nextVersion);
      setHasUnsavedChanges(false);
      setStatusMsg({
        type: "ok",
        text: `Published ${language.toUpperCase()} bundle as v${nextVersion}. Mobile app & web app will sync automatically.`,
      });
    } catch (e) {
      setStatusMsg({
        type: "err",
        text: `Publish failed: ${e instanceof Error ? e.message : String(e)}`,
      });
    } finally {
      setPublishing(false);
    }
  };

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
          <ShieldAlert className="mx-auto h-12 w-12 text-[#D4AF37]" />
          <h1 className="mt-4 text-2xl font-extrabold text-white">
            Awareness Content Admin
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in with an authorized Healing Milestones admin Google account to
            edit and publish emergency guides.
          </p>
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-[#e8c755]"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </AwarenessShell>
    );
  }

  if (checkingAccess) {
    return (
      <AwarenessShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
          <p className="text-xs font-semibold text-zinc-400">
            Checking admin permissions...
          </p>
        </div>
      </AwarenessShell>
    );
  }

  if (!isAdmin) {
    return (
      <AwarenessShell>
        <div className="mx-auto max-w-md px-5 py-20 text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-400" />
          <h1 className="mt-4 text-2xl font-extrabold text-white">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Signed in as <span className="font-semibold text-white">{user.email}</span>.{" "}
            {accessCheckError
              ? "We couldn't verify your admin permissions right now."
              : "Ask a Super Admin to grant this exact Gmail account access to the Admin Console."}
          </p>
          {accessCheckError && (
            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
              {accessCheckError}
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setAccessCheckNonce((n) => n + 1)}
              className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Re-check Access</span>
            </button>
            <button
              type="button"
              onClick={handleAdminSignOut}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:border-zinc-500"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </AwarenessShell>
    );
  }

  if (passcodeRequired && !passcodeVerified) {
    return (
      <AwarenessShell>
        <div className="mx-auto max-w-md px-5 py-16">
          <form
            onSubmit={handleVerifyMasterPasscode}
            className="rounded-3xl border border-[#D4AF37]/30 bg-zinc-900/90 p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#F2D779]">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-white">
              Enter Master Passcode
            </h1>
            <p className="mt-1.5 text-xs text-zinc-400">
              Signed in as{" "}
              <span className="font-semibold text-zinc-200">{user.email}</span>.
              Verify once on this device to unlock the Admin Console.
            </p>

            <div className="relative mt-5">
              <input
                type={passcodeShow ? "text" : "password"}
                autoFocus
                required
                maxLength={64}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Master passcode..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pr-10 pl-4 text-center font-mono text-sm font-bold tracking-widest text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPasscodeShow((s) => !s)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                aria-label="Toggle passcode visibility"
              >
                {passcodeShow ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {passcodeError && (
              <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300">
                {passcodeError}
              </div>
            )}

            <button
              type="submit"
              disabled={passcodeVerifying || !passcodeInput.trim()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755] disabled:opacity-50"
            >
              {passcodeVerifying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              <span>Unlock Admin Console</span>
            </button>

            <button
              type="button"
              onClick={handleAdminSignOut}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </AwarenessShell>
    );
  }

  const handleSelectAdminSection = (
    section:
      | "awareness"
      | "tags"
      | "distribution"
      | "notifications"
      | "expenses"
      | "roadmap"
      | "access"
  ) => {
    setEditingId(null);
    setConfirmDeleteId(null);
    setAdminSection(section);
    if (section === "tags") {
      if (batches.length === 0) loadBatchTags();
      if (adminOrders.length === 0) loadAdminOrders();
    }
  };

  const pendingOrdersCount = adminOrders.filter(
    (o) =>
      o.category === "sticker" &&
      o.fulfillmentStatus !== "delivered" &&
      o.fulfillmentStatus !== "shipped"
  ).length;

  const tagsSubTabLabels: Record<
    "batches" | "logos" | "orders" | "privacy" | "danger",
    string
  > = {
    batches: "Print Batches",
    logos: "Logo Stickers",
    orders: "Orders",
    privacy: "Privacy Users",
    danger: "Restore / Danger",
  };

  const awarenessToolbar = (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgba(212,175,55,0.22)] bg-zinc-900/80 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        {activeGuide ? (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setConfirmDeleteId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-white hover:border-[#D4AF37]/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Guides</span>
          </button>
        ) : (
          <Link
            href="/awareness"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Awareness</span>
          </Link>
        )}

        <div>
          <h2 className="text-base font-extrabold text-white sm:text-lg">
            {activeGuide ? activeGuide.title : "Awareness Content Editor"}
          </h2>
          <p className="text-xs text-zinc-400">
            Firestore{" "}
            <span className="font-bold text-[#D4AF37]">v{remoteVersion}</span>
            {hasUnsavedChanges && (
              <span className="ml-2 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Unpublished changes
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {!activeGuide && (
          <LanguagePill
            language={language}
            onChange={(l) => {
              setLanguage(l);
              setEditingId(null);
            }}
          />
        )}

        <button
          type="button"
          onClick={() => loadFromFirestore(language)}
          disabled={loadingRemote}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-zinc-500 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingRemote ? "animate-spin" : ""}`}
          />
          <span>Reload</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmPublishOpen(true)}
          disabled={publishing}
          className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
        >
          {publishing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>Publish v{Math.max(remoteVersion, bundle.version) + 1}</span>
        </button>
      </div>
    </div>
  );

  return (
    <AdminShell
      userEmail={user.email || ""}
      roleLabel={accessLabel || (isSuperAdmin ? "Super Admin" : "Team Admin")}
      allowedSections={allowedSections}
      activeSection={adminSection}
      subSectionLabel={
        adminSection === "tags"
          ? tagsSubTabLabels[tagsSubTab]
          : activeGuide
            ? activeGuide.title
            : undefined
      }
      guideCount={bundle.guides.length}
      batchCount={batches.length}
      pendingOrdersCount={pendingOrdersCount}
      onSelectSection={handleSelectAdminSection}
      onOpenGlobalScan={() => setTopGlobalScanOpen(true)}
      onSignOut={handleAdminSignOut}
    >
      <div>
        {statusMsg && (
          <div
            className={`mb-5 flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
              statusMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/40 bg-red-500/10 text-red-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {statusMsg.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Awareness Content Editor Toolbar (ONLY inside Emergency Guides / Guide Editor) */}
        {(adminSection === "awareness" || Boolean(activeGuide)) &&
          allowedSections.includes("awareness") && (
            <div className="mb-6">{awarenessToolbar}</div>
          )}

        {/* PUSH NOTIFICATIONS PANEL (Super Admin Only) */}
        {!activeGuide && adminSection === "notifications" && isSuperAdmin && (
          <div>
            <PushNotificationsPanel user={user} onStatusMsg={setStatusMsg} />
          </div>
        )}

        {/* EXPENSES & BILLING PANEL (Super Admin Only) */}
        {!activeGuide && adminSection === "expenses" && isSuperAdmin && (
          <div>
            <ExpensesPanel user={user} onStatusMsg={setStatusMsg} />
          </div>
        )}

        {/* ROADMAP & TO-DO PANEL */}
        {!activeGuide &&
          adminSection === "roadmap" &&
          allowedSections.includes("roadmap") && (
            <div>
              <RoadmapPanel
                user={user}
                isSuperAdmin={isSuperAdmin}
                onStatusMsg={setStatusMsg}
              />
            </div>
          )}

        {/* ACCESS CONTROL PANEL (Super Admin Only) */}
        {!activeGuide && adminSection === "access" && isSuperAdmin && (
          <div>
            <AccessControlPanel user={user} onStatusMsg={setStatusMsg} />
          </div>
        )}

        {/* DISTRIBUTION TRACKER PANEL */}
        {!activeGuide &&
          adminSection === "distribution" &&
          allowedSections.includes("distribution") && (
            <div>
              <DistributionPanel user={user} onStatusMsg={setStatusMsg} />
            </div>
          )}

        {/* VEHICLE QR STICKER BATCHES */}
        {!activeGuide &&
          adminSection === "tags" &&
          allowedSections.includes("tags") && (
          <div className="space-y-5">
            {/* Single-Row Horizontally Swipeable Sub-Tabs */}
            <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
              {(
                [
                  {
                    id: "batches",
                    label: "Print Batches",
                    badge: batches.length > 0 ? batches.length : undefined,
                  },
                  { id: "logos", label: "Logo Stickers", badge: undefined },
                  {
                    id: "orders",
                    label: "Orders",
                    badge:
                      pendingOrdersCount > 0
                        ? `${pendingOrdersCount} pending`
                        : adminOrders.length > 0
                          ? adminOrders.length
                          : undefined,
                  },
                  {
                    id: "privacy",
                    label: "Privacy Users",
                    badge:
                      privacyAccounts.length > 0
                        ? privacyAccounts.length
                        : undefined,
                  },
                  { id: "danger", label: "Restore / Danger", badge: undefined },
                ] as const
              ).map((t) => {
                const active = tagsSubTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTagsSubTab(t.id);
                      if (t.id === "orders" && adminOrders.length === 0) {
                        void loadAdminOrders();
                      }
                      if (t.id === "privacy" && privacyAccounts.length === 0) {
                        void loadPrivacyAccounts();
                      }
                      if (t.id === "danger") {
                        setDangerZoneOpen(true);
                      }
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition focus:outline-none ${
                      active
                        ? "border-[#D4AF37]/70 bg-[#D4AF37] text-zinc-950 shadow-sm shadow-[#D4AF37]/20"
                        : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          active
                            ? "bg-zinc-950/20 text-zinc-950"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* SUB-TAB: LOGO STICKERS */}
            {tagsSubTab === "logos" && (
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-zinc-900/75 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Brand Logo Stickers (No QR &bull; 13&times;19 Max-Pack)
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Print-ready matte charcoal &amp; brushed gold logo stickers
                    packed tightly onto 13&times;19 in sheets with CorelDRAW
                    vector cutlines.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLogoShape("pill");
                      setLogoPerPage(LOGO_STICKER_SPECS.pill.maxPer13x19);
                      setLogoPagesCount(1);
                    }}
                    className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]"
                  >
                    1 Page Pill ({LOGO_STICKER_SPECS.pill.maxPer13x19})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLogoShape("circle");
                      setLogoPerPage(LOGO_STICKER_SPECS.circle.maxPer13x19);
                      setLogoPagesCount(1);
                    }}
                    className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]"
                  >
                    1 Page Circle ({LOGO_STICKER_SPECS.circle.maxPer13x19})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLogoShape("shield");
                      setLogoPerPage(LOGO_STICKER_SPECS.shield.maxPer13x19);
                      setLogoPagesCount(1);
                    }}
                    className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]"
                  >
                    1 Page Shield ({LOGO_STICKER_SPECS.shield.maxPer13x19})
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(["pill", "circle", "shield"] as const).map((shape) => {
                  const spec = LOGO_STICKER_SPECS[shape];
                  const preview = logoPreviews[shape];
                  const isSelected = selectedLogoShape === shape;
                  return (
                    <div
                      key={shape}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedLogoShape(shape);
                        setLogoPerPage(spec.maxPer13x19);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedLogoShape(shape);
                          setLogoPerPage(spec.maxPer13x19);
                        }
                      }}
                      className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 transition ${
                        isSelected
                          ? "border-[#D4AF37] bg-[#D4AF37]/10 shadow-lg shadow-[#D4AF37]/10"
                          : "border-zinc-800 bg-zinc-950/80 hover:border-zinc-700"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white">
                            {spec.label}
                          </span>
                          <span className="rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                            Max {spec.maxPer13x19}/page
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-zinc-400">
                          {spec.sizeLabel}
                        </p>

                        <div className="mt-3 flex h-24 items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-2">
                          {preview ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={preview}
                              alt={spec.label}
                              className="max-h-20 w-auto object-contain drop-shadow-md"
                            />
                          ) : (
                            <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            isSelected
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <span>Click to Select</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const url =
                              preview || (await renderLogoStickerDataUrl(shape));
                            if (!url) return;
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `healing-milestones-logo-${shape}.png`;
                            a.click();
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-2.5 py-1 text-[10px] font-bold text-zinc-200 hover:border-[#D4AF37]"
                        >
                          <Download className="h-3 w-3 text-[#D4AF37]" />
                          <span>PNG</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-zinc-300">
                      Stickers / Page:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={LOGO_STICKER_SPECS[selectedLogoShape].maxPer13x19}
                      value={logoPerPage || ""}
                      onChange={(e) => {
                        const max =
                          LOGO_STICKER_SPECS[selectedLogoShape].maxPer13x19;
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw)) {
                          setLogoPerPage(0);
                        } else {
                          setLogoPerPage(
                            Math.min(max, Math.max(0, Math.floor(raw)))
                          );
                        }
                      }}
                      className="w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-extrabold text-[#D4AF37] outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLogoPerPage(
                          LOGO_STICKER_SPECS[selectedLogoShape].maxPer13x19
                        )
                      }
                      className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] font-bold text-zinc-300 hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      Max ({LOGO_STICKER_SPECS[selectedLogoShape].maxPer13x19})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-zinc-300">
                      Pages:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={logoPagesCount || ""}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw)) {
                          setLogoPagesCount(0);
                        } else {
                          setLogoPagesCount(
                            Math.min(50, Math.max(0, Math.floor(raw)))
                          );
                        }
                      }}
                      className="w-16 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-extrabold text-[#D4AF37] outline-none focus:border-[#D4AF37]"
                    />
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 5, 10].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setLogoPagesCount(p)}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                            logoPagesCount === p
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-400">
                  <strong className="text-white">
                    {LOGO_STICKER_SPECS[selectedLogoShape].label}
                  </strong>{" "}
                  &bull; {logoPerPage || 0}/page &times; {logoPagesCount || 0}{" "}
                  {logoPagesCount === 1 ? "page" : "pages"} ={" "}
                  <strong className="text-[#D4AF37]">
                    {(logoPerPage || 0) * (logoPagesCount || 0)} stickers
                  </strong>
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={
                      printingSheet || logoPerPage < 1 || logoPagesCount < 1
                    }
                    onClick={() => {
                      const spec = LOGO_STICKER_SPECS[selectedLogoShape];
                      const perPage = Math.min(
                        spec.maxPer13x19,
                        Math.max(1, logoPerPage)
                      );
                      const numPages = Math.min(
                        50,
                        Math.max(1, logoPagesCount)
                      );
                      setPrintingSheet(true);
                      try {
                        const sheetW = 330.2;
                        const sheetH = 482.6;
                        const MAX_W = 314;
                        const GAP = 2;
                        const topMargin = 8.0;
                        const PAGE_GAP = 15.0;

                        // Pack `perPage` stickers into clean centered rows for 1 page
                        const colsPerRow = Math.max(
                          1,
                          Math.floor((MAX_W + GAP) / (spec.wMm + GAP))
                        );
                        const pageRows: number[] = [];
                        let rem = perPage;
                        while (rem > 0) {
                          const take = Math.min(colsPerRow, rem);
                          pageRows.push(take);
                          rem -= take;
                        }

                        // Export 1 lightweight unlocked SVG for a single sheet (avoids multi-page mega-files).
                        const artworkEls: string[] = [];
                        const cutlineEls: string[] = [];
                        let curY = topMargin;
                        for (const countInRow of pageRows) {
                          const rowTotalW =
                            countInRow * spec.wMm +
                            Math.max(0, countInRow - 1) * GAP;
                          let curX = (sheetW - rowTotalW) / 2;
                          for (let i = 0; i < countInRow; i++) {
                            artworkEls.push(
                              buildPureVectorLogoStickerSvgGroup({
                                shape: selectedLogoShape,
                                xMm: curX,
                                yMm: curY,
                                wMm: spec.wMm,
                                hMm: spec.hMm,
                              })
                            );
                            if (selectedLogoShape === "pill") {
                              const r = (spec.hMm / 2).toFixed(2);
                              cutlineEls.push(
                                `<rect x="${curX.toFixed(2)}" y="${curY.toFixed(2)}" width="${spec.wMm.toFixed(2)}" height="${spec.hMm.toFixed(2)}" rx="${r}" ry="${r}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`
                              );
                            } else if (selectedLogoShape === "circle") {
                              const cx = (curX + spec.wMm / 2).toFixed(2);
                              const cy = (curY + spec.hMm / 2).toFixed(2);
                              const r = (spec.wMm / 2).toFixed(2);
                              cutlineEls.push(
                                `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`
                              );
                            } else {
                              cutlineEls.push(
                                `<path d="${buildLogoShieldCutPathMm(curX, curY, spec.wMm, spec.hMm)}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`
                              );
                            }
                            curX += spec.wMm + GAP;
                          }
                          curY += spec.hMm + GAP;
                        }

                        const defsBlock = buildLogoVectorDefs();
                        const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW.toFixed(2)}mm" height="${sheetH.toFixed(2)}mm" viewBox="0 0 ${sheetW.toFixed(2)} ${sheetH.toFixed(2)}">${defsBlock ? `\n${defsBlock}` : ""}
${artworkEls.join("\n")}
</svg>`;
                        const blob = new Blob([svgContent], {
                          type: "image/svg+xml;charset=utf-8",
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `healing-milestones-logo-${selectedLogoShape}-${perPage}pcs-1sheet.svg`;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                        setStatusMsg({
                          type: "ok",
                          text: `Downloaded 1 lightweight 13×19 CorelDRAW SVG (${perPage} ${spec.label} stickers, print ${numPages} copies in CorelDRAW).`,
                        });
                      } finally {
                        setPrintingSheet(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-4 py-2 text-xs font-extrabold text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CorelDRAW Sheet SVG ({logoPerPage || 0}/pg)</span>
                  </button>

                  <button
                    type="button"
                    disabled={printingSheet}
                    onClick={() => {
                      const spec = LOGO_STICKER_SPECS[selectedLogoShape];
                      const pad = 1;
                      const art = buildPureVectorLogoStickerSvgGroup({
                        shape: selectedLogoShape,
                        xMm: pad,
                        yMm: pad,
                        wMm: spec.wMm,
                        hMm: spec.hMm,
                      });
                      const cut =
                        selectedLogoShape === "pill"
                          ? `<rect x="${pad}" y="${pad}" width="${spec.wMm.toFixed(2)}" height="${spec.hMm.toFixed(2)}" rx="${(spec.hMm / 2).toFixed(2)}" ry="${(spec.hMm / 2).toFixed(2)}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`
                          : selectedLogoShape === "circle"
                            ? `<circle cx="${(pad + spec.wMm / 2).toFixed(2)}" cy="${(pad + spec.hMm / 2).toFixed(2)}" r="${(spec.wMm / 2).toFixed(2)}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`
                            : `<path d="${buildLogoShieldCutPathMm(pad, pad, spec.wMm, spec.hMm)}" fill="none" stroke="#FF00FF" stroke-width="0.1" />`;
                      const totalW = spec.wMm + pad * 2;
                      const totalH = spec.hMm + pad * 2;
                      const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW.toFixed(2)}mm" height="${totalH.toFixed(2)}mm" viewBox="0 0 ${totalW.toFixed(2)} ${totalH.toFixed(2)}">
${art}
</svg>`;
                      const blob = new Blob([svgContent], {
                        type: "image/svg+xml;charset=utf-8",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `healing-milestones-logo-${selectedLogoShape}-single.svg`;
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                      setStatusMsg({
                        type: "ok",
                        text: `Downloaded ultra-light 1-sticker CorelDRAW SVG (${spec.label}, ready to copy-paste onto any page).`,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 text-xs font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/20 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>1 Sticker SVG (Light)</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      printingSheet || logoPerPage < 1 || logoPagesCount < 1
                    }
                    onClick={async () => {
                      const spec = LOGO_STICKER_SPECS[selectedLogoShape];
                      const perPage = Math.min(
                        spec.maxPer13x19,
                        Math.max(1, logoPerPage)
                      );
                      const numPages = Math.min(
                        50,
                        Math.max(1, logoPagesCount)
                      );
                      setPrintingSheet(true);
                      try {
                        const win = window.open("", "_blank");
                        if (!win) {
                          setStatusMsg({
                            type: "err",
                            text: "Pop-up blocked. Please allow pop-ups to open the print sheet.",
                          });
                          return;
                        }
                        const sheetW = 330.2;
                        const sheetH = 482.6;
                        const MAX_W = 314;
                        const GAP = 2;
                        const topMargin = 8.0;
                        const colsPerRow = Math.max(
                          1,
                          Math.floor((MAX_W + GAP) / (spec.wMm + GAP))
                        );
                        const pageRows: number[] = [];
                        let rem = perPage;
                        while (rem > 0) {
                          const take = Math.min(colsPerRow, rem);
                          pageRows.push(take);
                          rem -= take;
                        }
                        const artworkEls: string[] = [];
                        let curY = topMargin;
                        for (const countInRow of pageRows) {
                          const rowTotalW =
                            countInRow * spec.wMm +
                            Math.max(0, countInRow - 1) * GAP;
                          let curX = (sheetW - rowTotalW) / 2;
                          for (let i = 0; i < countInRow; i++) {
                            artworkEls.push(
                              buildPureVectorLogoStickerSvgGroup({
                                shape: selectedLogoShape,
                                xMm: curX,
                                yMm: curY,
                                wMm: spec.wMm,
                                hMm: spec.hMm,
                              })
                            );
                            curX += spec.wMm + GAP;
                          }
                          curY += spec.hMm + GAP;
                        }
                        const onePageHtml = `<div class="page"><svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}mm" height="${sheetH}mm" viewBox="0 0 ${sheetW} ${sheetH}">${artworkEls.join("")}</svg></div>`;
                        const allPagesHtml = Array.from(
                          { length: numPages },
                          () => onePageHtml
                        ).join("");

                        win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title></title>
  <style>
    @page { size: 13in 19in; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .page {
      width: 330.2mm;
      height: 482.6mm;
      margin: 0 auto;
      overflow: hidden;
      page-break-after: always;
    }
    .page:last-child { page-break-after: auto; }
    .page svg { display: block; width: 330.2mm; height: 482.6mm; }
  </style>
</head>
<body>
  ${allPagesHtml}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`);
                        win.document.close();
                      } finally {
                        setPrintingSheet(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print 13&times;19 Sheet</span>
                  </button>
                </div>
              </div>
            </div>
            )}

            {/* SUB-TAB: ONLINE ORDERS */}
            {tagsSubTab === "orders" && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Online Sticker &amp; Privacy Orders ({adminOrders.length})
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Paid Razorpay orders — update print/ship status and AWB tracking.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadAdminOrders}
                  disabled={ordersLoading}
                  className="rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:border-[#D4AF37] hover:text-white"
                >
                  {ordersLoading ? "Refreshing..." : "Refresh Orders"}
                </button>
              </div>
              {adminOrders.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {adminOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{o.label}</span>
                          {o.tagCode && (
                            <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                              QR: {o.tagCode}
                            </span>
                          )}
                          {o.stickerTemplate && (
                            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                              {o.stickerTemplate}
                            </span>
                          )}
                          <span className="rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                            ₹{Math.round(o.totalPaise / 100)}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            {o.userEmail}
                          </span>
                        </div>
                        {o.category === "sticker" && (
                          <p className="text-[11px] text-zinc-400">
                            {o.recipientName} ({o.recipientPhone}) &bull;{" "}
                            {o.addressLine}, {o.city}, {o.state} - {o.pincode}{" "}
                            {o.courierName ? `• ${o.courierName}` : ""}
                          </p>
                        )}
                      </div>
                      {o.category === "sticker" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            placeholder="AWB Tracking #"
                            value={awbDrafts[o.id] ?? ""}
                            onChange={(e) =>
                              setAwbDrafts((prev) => ({
                                ...prev,
                                [o.id]: e.target.value,
                              }))
                            }
                            className="w-36 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#D4AF37]"
                          />
                          <select
                            value={o.fulfillmentStatus}
                            disabled={savingOrderId === o.id}
                            onChange={(e) =>
                              handleUpdateOrderStatus(o.id, e.target.value)
                            }
                            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-white outline-none focus:border-[#D4AF37]"
                          >
                            <option value="pending">pending</option>
                            <option value="printed">printed</option>
                            <option value="shipped">shipped</option>
                            <option value="delivered">delivered</option>
                          </select>
                          <button
                            type="button"
                            disabled={savingOrderId === o.id}
                            onClick={() =>
                              handleUpdateOrderStatus(o.id, o.fulfillmentStatus)
                            }
                            className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                          >
                            {savingOrderId === o.id ? "..." : "Save"}
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 uppercase">
                          Activated
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* SUB-TAB: PRINT BATCHES (Generate + Print Settings) */}
            {tagsSubTab === "batches" && (
            <>
            {/* 1. Generate New QR Batch */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-[#D4AF37]">
                    1. Generate New QR Batch
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Enter any custom sticker count (1–1,000 max per batch).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[20, 50, 100, 250, 500, 1000].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setBatchCount(n)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        batchCount === n
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-semibold text-zinc-300">
                  Batch Name:
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  placeholder="e.g. Lucknow Car Launch"
                  className="w-52 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
                <label className="text-xs font-semibold text-zinc-300">
                  Sticker Count:
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={batchCount || ""}
                  onChange={(e) => {
                    const raw = Number(e.target.value);
                    if (!Number.isFinite(raw)) {
                      setBatchCount(0);
                    } else {
                      setBatchCount(Math.min(1000, Math.max(0, Math.floor(raw))));
                    }
                  }}
                  placeholder="e.g. 40"
                  className="w-28 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <span className="text-[11px] text-zinc-500">
                  Max 1,000
                </span>
                <button
                  type="button"
                  disabled={batchLoading || batchCount < 1 || batchCount > 1000}
                  onClick={() => setConfirmGenerateOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                >
                  {batchLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>Generate {batchCount || 0} Stickers</span>
                </button>
              </div>
            </div>

            {/* 2. Print & Sheet Settings */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-white">
                    2. Print &amp; Sheet Settings
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Applies to batch Sheet / Corel SVG / Master PNG exports below.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadMasterTemplate()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-3.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-[#D4AF37]/60"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Master PNG ({stickerTheme})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openComposerForBatch()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-4 py-1.5 text-xs font-extrabold text-[#D4AF37] hover:bg-[#D4AF37]/25"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>
                      Mixed Print Composer
                      {composerQueue.length > 0 ? ` (${composerQueue.length})` : ""}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setStickerTheme("dark")}
                    className={`rounded-full px-3 py-1 transition ${
                      stickerTheme === "dark"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Dark Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerTheme("light")}
                    className={`rounded-full px-3 py-1 transition ${
                      stickerTheme === "light"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Light Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerTheme("shield")}
                    className={`rounded-full px-3 py-1 transition ${
                      stickerTheme === "shield"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Shield Badge
                  </button>
                </div>

                <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setBatchPrintSize("car")}
                    className={`rounded-full px-3 py-1 transition ${
                      batchPrintSize === "car"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Car ({carWidthIn.toFixed(1)}&times;
                    {(carWidthIn * (1100 / 900)).toFixed(1)}&quot;)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchPrintSize("bike")}
                    className={`rounded-full px-3 py-1 transition ${
                      batchPrintSize === "bike"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Bike ({bikeWidthIn.toFixed(1)}&times;
                    {(bikeWidthIn * (1100 / 900)).toFixed(1)}&quot;)
                  </button>
                </div>

                <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                  {batchPrintSize === "car"
                    ? ([2.6, 2.7, 2.8] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setCarWidthIn(w)}
                          className={`rounded-full px-2.5 py-1 transition ${
                            carWidthIn === w
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {w.toFixed(1)}&quot;
                        </button>
                      ))
                    : ([2.0, 2.1, 2.2] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setBikeWidthIn(w)}
                          className={`rounded-full px-2.5 py-1 transition ${
                            bikeWidthIn === w
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {w.toFixed(1)}&quot;
                        </button>
                      ))}
                </div>

                <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                  {(
                    [
                      { id: "13x19", label: "13×19" },
                      { id: "a4", label: "A4" },
                      { id: "a3", label: "A3" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setComposerSheetSize(s.id)}
                      className={`rounded-full px-3 py-1 transition ${
                        composerSheetSize === s.id
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-400">
                    <span>H-Gap (mm)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={printGapX}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setPrintGapX(
                          Number.isNaN(v) ? 0 : Math.min(30, Math.max(0, v))
                        );
                      }}
                      className="w-16 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-center text-xs font-extrabold text-white outline-none focus:border-[#D4AF37]"
                    />
                  </label>

                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-400">
                    <span>V-Gap (mm)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={printGapY}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setPrintGapY(
                          Number.isNaN(v) ? 0 : Math.min(30, Math.max(0, v))
                        );
                      }}
                      className="w-16 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-center text-xs font-extrabold text-white outline-none focus:border-[#D4AF37]"
                    />
                  </label>

                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-400">
                    <span>Margin (mm)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={printMargin}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setPrintMargin(
                          Number.isNaN(v) ? 0 : Math.min(30, Math.max(0, v))
                        );
                      }}
                      className="w-16 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-center text-xs font-extrabold text-white outline-none focus:border-[#D4AF37]"
                    />
                  </label>

                  <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                    {(
                      [
                        { id: "auto", label: "Auto (Max)" },
                        { id: "portrait", label: "0° Portrait" },
                        { id: "landscape", label: "90° Landscape" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPrintOrientation(opt.id)}
                        className={`rounded-full px-2.5 py-1 transition ${
                          printOrientation === opt.id
                            ? "bg-[#D4AF37] text-zinc-950"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-extrabold ${
                    sheetGridStats.perSheet > 0
                      ? "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#D4AF37]"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {sheetGridStats.perSheet > 0 ? (
                    <>
                      <span>{sheetGridStats.perSheet} / sheet</span>
                      <span className="text-[11px] font-semibold text-zinc-300">
                        ({sheetGridStats.cols} × {sheetGridStats.rows} ·{" "}
                        {sheetGridStats.rotated ? "Rotated 90°" : "Portrait"})
                      </span>
                      {printOrientation === "auto" &&
                        sheetGridStats.rotated &&
                        sheetGridStats.perSheet > sheetGridStats.portraitCount && (
                          <span className="text-[10px] font-bold text-emerald-300">
                            +{sheetGridStats.perSheet - sheetGridStats.portraitCount} vs 0°
                          </span>
                        )}
                    </>
                  ) : (
                    <span>0 / sheet — reduce margin or gap</span>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Summary Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Total Stickers
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {batchStats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Claimed by Drivers
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-300">
                  {batchStats.claimed}
                </p>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  Unclaimed (Print Ready)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#D4AF37]">
                  {batchStats.unclaimed}
                </p>
              </div>
            </div>

            {/* Print Workflow Hint */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-xs text-zinc-300">
              <p className="font-bold text-white">
                How to print 1,000+ stickers cleanly (Batch-wise):
              </p>
              <p className="mt-1 text-zinc-400">
                1. Generate a batch (up to 1,000) &bull; 2. Each batch gets its
                own <strong className="text-zinc-200">Batch ID</strong> and{" "}
                <strong className="text-zinc-200">Print Status</strong>{" "}
                (Pending Print / Sent to Print / Printed) &bull; 3. Download{" "}
                <strong className="text-zinc-200">Master Template PNG</strong> +{" "}
                that batch&apos;s <strong className="text-zinc-200">CSV</strong>{" "}
                for your print vendor, or print directly on{" "}
                <strong className="text-zinc-200">13&times;19 Sheet</strong> (20
                Car at 2.7 &times; 3.3 in, or 30 Bike at 2.0 &times; 2.44 in) or{" "}
                <strong className="text-zinc-200">A4 Sheet</strong> (8 Car or 12
                Bike) with an 8 mm cutting gap.
              </p>
            </div>
            </>
            )}

            {/* SUB-TAB: PRIVACY USERS */}
            {tagsSubTab === "privacy" && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-[#D4AF37]">
                    Privacy Shield Users ({privacyAccounts.length})
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    List all users who have Privacy Shield accounts.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loadingPrivacyAccounts}
                  onClick={loadPrivacyAccounts}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20 disabled:opacity-50"
                >
                  {loadingPrivacyAccounts && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  <span>Load List</span>
                </button>
              </div>
              {privacyAccounts.length > 0 && (
                <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {privacyAccounts.map((acc) => (
                    <div
                      key={acc.userId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-[11px]"
                    >
                      <div>
                        <p className="font-bold text-white">
                          {acc.displayName || acc.email || acc.userId}
                        </p>
                        <p className="text-[10px] text-zinc-400">
                          {acc.email || "—"} &bull; {acc.phoneNumber || "No phone"}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                            acc.isActive
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {acc.isActive ? `${acc.planTier || "Active"}` : "Inactive"}
                        </span>
                        <p className="mt-0.5 text-[10px] text-zinc-400">
                          {acc.maxQrSlots} slots &bull; {acc.callsUsed}/{acc.callsLimit} calls
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* SUB-TAB: PRINT BATCHES (Batch List) */}
            {tagsSubTab === "batches" && (batches.length > 0 ? (
              <div className="space-y-4">
                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { key: "all", label: `All Batches (${batches.length})` },
                        {
                          key: "not_printed",
                          label: `Not Yet Printed (${
                            batches.filter(
                              (b) =>
                                b.printStatus === "not_printed" ||
                                b.printStatus === "pending_print"
                            ).length
                          })`,
                        },
                        {
                          key: "sent_to_print",
                          label: `Sent to Print (${
                            batches.filter(
                              (b) => b.printStatus === "sent_to_print"
                            ).length
                          })`,
                        },
                        {
                          key: "printed",
                          label: `Printed (${
                            batches.filter((b) => b.printStatus === "printed")
                              .length
                          })`,
                        },
                        {
                          key: "in_use",
                          label: `In Use (${
                            batches.filter((b) => b.printStatus === "in_use")
                              .length
                          })`,
                        },
                        {
                          key: "self",
                          label: `Self-Created (${
                            batches.filter((b) => b.isSelf).length
                          })`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setBatchFilter(f.key)}
                        className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                          batchFilter === f.key
                            ? "bg-[#D4AF37] text-zinc-950"
                            : "border border-zinc-800 bg-zinc-900/75 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={loadBatchTags}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] hover:border-[#D4AF37]/50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Refresh</span>
                  </button>
                </div>

                {/* Batch Cards */}
                <div className="space-y-3">
                  {batches
                    .filter((b) => {
                      if (batchFilter === "all") return true;
                      if (batchFilter === "self") return Boolean(b.isSelf);
                      if (batchFilter === "not_printed") {
                        return (
                          b.printStatus === "not_printed" ||
                          b.printStatus === "pending_print"
                        );
                      }
                      return b.printStatus === batchFilter;
                    })
                    .map((b) => {
                      const pct =
                        b.count > 0
                          ? Math.round((b.claimed / b.count) * 100)
                          : 0;
                      const isExpanded = expandedBatch === b.batchCode;
                      const currentStatus =
                        b.printStatus === "pending_print"
                          ? "not_printed"
                          : b.printStatus;
                      const statusMeta =
                        currentStatus === "in_use"
                          ? {
                              label: "In Use",
                              dot: "bg-violet-400",
                              accent: "border-l-violet-500/80",
                              pill: "border-violet-500/40 bg-violet-500/15 text-violet-300 hover:bg-violet-500/20",
                            }
                          : currentStatus === "printed"
                            ? {
                                label: "Printed",
                                dot: "bg-emerald-400",
                                accent: "border-l-emerald-500/80",
                                pill: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20",
                              }
                            : currentStatus === "sent_to_print"
                              ? {
                                  label: "Sent to Print",
                                  dot: "bg-sky-400",
                                  accent: "border-l-sky-500/80",
                                  pill: "border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/20",
                                }
                              : {
                                  label: "Not Yet Printed",
                                  dot: "bg-amber-400",
                                  accent: "border-l-amber-400/80",
                                  pill: "border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/20",
                                };
                      const cardMenuOpen = openCardTypeMenu === b.batchCode;
                      const cardLabel = b.printCardType || "Card Type";
                      const statusMenuOpen = openStatusMenu === b.batchCode;
                      const canPrintExports =
                        b.printStatus !== "printed" &&
                        b.printStatus !== "in_use";

                      return (
                        <div
                          key={b.batchCode}
                          className={`rounded-2xl border border-zinc-800/90 border-l-[3px] ${statusMeta.accent} bg-zinc-900/80 transition hover:border-zinc-700`}
                        >
                          <div className="space-y-3 p-4">
                            {/* Row 1: Identity + Status & Card Type Controls */}
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                {editingBatchNameCode === b.batchCode ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      const val = editingBatchNameDraft.trim();
                                      setEditingBatchNameCode(null);
                                      handleUpdateBatchMeta(b.batchCode, {
                                        batchName: val,
                                      });
                                    }}
                                    className="inline-flex flex-wrap items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      autoFocus
                                      maxLength={120}
                                      value={editingBatchNameDraft}
                                      onChange={(e) =>
                                        setEditingBatchNameDraft(e.target.value)
                                      }
                                      placeholder="Batch name..."
                                      className="w-48 rounded-lg border border-[#D4AF37]/60 bg-zinc-950 px-2.5 py-1 text-xs font-bold text-white focus:outline-none"
                                    />
                                    <button
                                      type="submit"
                                      className="rounded-lg bg-[#D4AF37] px-2.5 py-1 text-[10px] font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingBatchNameCode(null)
                                      }
                                      className="rounded-lg border border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-400 hover:text-white"
                                    >
                                      Cancel
                                    </button>
                                  </form>
                                ) : (
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={
                                          b.batchName
                                            ? "text-base font-extrabold tracking-tight text-white"
                                            : "font-mono text-base font-extrabold text-[#F2D779]"
                                        }
                                      >
                                        {b.batchName || b.batchCode}
                                      </span>
                                      <button
                                        type="button"
                                        title={
                                          b.batchName
                                            ? "Rename batch"
                                            : "Add batch name"
                                        }
                                        onClick={() => {
                                          setEditingBatchNameCode(b.batchCode);
                                          setEditingBatchNameDraft(
                                            b.batchName || ""
                                          );
                                        }}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/90 text-zinc-500 transition hover:border-[#D4AF37]/50 hover:text-[#F2D779]"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                      {b.isSelf && (
                                        <span className="rounded-full border border-sky-500/30 bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                                          Self-Created
                                        </span>
                                      )}
                                    </div>
                                    {b.batchName && (
                                      <div className="font-mono text-[11px] font-bold text-[#D4AF37]/90">
                                        {b.batchCode}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Status & Card Type Selectors */}
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenCardTypeMenu(
                                        cardMenuOpen ? null : b.batchCode
                                      )
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-full border py-1.5 pr-2.5 pl-3 text-[11px] font-bold transition ${
                                      b.printCardType
                                        ? "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F2D779] hover:bg-[#D4AF37]/20"
                                        : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-white"
                                    }`}
                                  >
                                    <Car className="h-3 w-3" />
                                    <span>{cardLabel}</span>
                                    <ChevronDown
                                      className={`h-3 w-3 transition-transform ${
                                        cardMenuOpen ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>
                                  {cardMenuOpen && (
                                    <>
                                      <div
                                        className="fixed inset-0 z-20"
                                        onClick={() =>
                                          setOpenCardTypeMenu(null)
                                        }
                                      />
                                      <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5 shadow-2xl">
                                        {PRINT_CARD_TYPE_OPTIONS.map((opt) => {
                                          const selected =
                                            b.printCardType === opt;
                                          return (
                                            <button
                                              key={opt}
                                              type="button"
                                              onClick={() => {
                                                setOpenCardTypeMenu(null);
                                                handleUpdateBatchMeta(
                                                  b.batchCode,
                                                  { printCardType: opt }
                                                );
                                              }}
                                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11px] font-bold transition ${
                                                selected
                                                  ? "bg-zinc-800/90 text-[#F2D779]"
                                                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                                              }`}
                                            >
                                              <span>{opt}</span>
                                              {selected && (
                                                <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </>
                                  )}
                                </div>

                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenStatusMenu(
                                        statusMenuOpen ? null : b.batchCode
                                      )
                                    }
                                    className={`inline-flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-3.5 text-[11px] font-bold transition ${statusMeta.pill}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                                    />
                                    <span>{statusMeta.label}</span>
                                    <ChevronDown
                                      className={`h-3.5 w-3.5 transition-transform ${
                                        statusMenuOpen ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>

                                  {statusMenuOpen && (
                                    <>
                                      <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setOpenStatusMenu(null)}
                                      />
                                      <div className="absolute right-0 z-30 mt-1.5 w-44 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5 shadow-2xl">
                                        {(
                                          [
                                            {
                                              value: "not_printed",
                                              label: "Not Yet Printed",
                                              dot: "bg-amber-400",
                                            },
                                            {
                                              value: "sent_to_print",
                                              label: "Sent to Print",
                                              dot: "bg-sky-400",
                                            },
                                            {
                                              value: "printed",
                                              label: "Printed",
                                              dot: "bg-emerald-400",
                                            },
                                            {
                                              value: "in_use",
                                              label: "In Use",
                                              dot: "bg-violet-400",
                                            },
                                          ] as const
                                        ).map((opt) => {
                                          const selected =
                                            currentStatus === opt.value;
                                          return (
                                            <button
                                              key={opt.value}
                                              type="button"
                                              onClick={() => {
                                                setOpenStatusMenu(null);
                                                if (!selected) {
                                                  handleUpdateBatchStatus(
                                                    b.batchCode,
                                                    opt.value
                                                  );
                                                }
                                              }}
                                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11px] font-bold transition ${
                                                selected
                                                  ? "bg-zinc-800/90 text-white"
                                                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                                              }`}
                                            >
                                              <span className="flex items-center gap-2">
                                                <span
                                                  className={`h-1.5 w-1.5 rounded-full ${opt.dot}`}
                                                />
                                                <span>{opt.label}</span>
                                              </span>
                                              {selected && (
                                                <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Row 2: Clean Metrics & Claim Progress Strip */}
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5">
                              <div className="flex flex-wrap items-center gap-4 text-xs">
                                <div>
                                  <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                                    Total
                                  </span>
                                  <div className="font-mono text-sm font-extrabold text-white">
                                    {b.count}
                                  </div>
                                </div>
                                <div className="h-6 w-px bg-zinc-800" />
                                <div>
                                  <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                                    Claimed
                                  </span>
                                  <div className="font-mono text-sm font-extrabold text-emerald-400">
                                    {b.claimed}
                                  </div>
                                </div>
                                <div className="h-6 w-px bg-zinc-800" />
                                <div>
                                  <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                                    Unclaimed
                                  </span>
                                  <div className="font-mono text-sm font-extrabold text-[#F2D779]">
                                    {b.unclaimed}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5">
                                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800 sm:w-36">
                                  <div
                                    className="h-full rounded-full bg-emerald-400 transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="w-9 text-right font-mono text-[11px] font-bold text-zinc-400">
                                  {pct}%
                                </span>
                              </div>
                            </div>

                            {/* Row 3: Action Footer (Exports Left, Inspect & Delete Right) */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {canPrintExports && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={printingSheet}
                                      onClick={() =>
                                        handlePrintA3Sheet(b.batchCode)
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 shadow-sm shadow-[#D4AF37]/20 transition hover:bg-[#e8c755] disabled:opacity-50"
                                    >
                                      <Printer className="h-3.5 w-3.5" />
                                      <span>
                                        {SHEET_DIMENSIONS_MM[
                                          composerSheetSize
                                        ].label.replace(" in", "")}{" "}
                                        Sheet ({sheetGridStats.perSheet}/pg)
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={printingSheet}
                                      onClick={async () => {
                                        const list =
                                          await fetchBatchTagsForCode(
                                            b.batchCode
                                          );
                                        if (list.length === 0) return;
                                        await handleDownloadCorelSvg(
                                          list.map((t) => ({
                                            tagCode: t.tagCode,
                                            url: t.url,
                                            theme: stickerTheme,
                                            size: batchPrintSize,
                                          })),
                                          composerSheetSize,
                                          `healing-milestones-${b.batchCode}-${batchPrintSize}`
                                        );
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/12 px-3 py-1.5 text-[11px] font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/20 disabled:opacity-50"
                                    >
                                      <Download className="h-3 w-3" />
                                      <span>Corel SVG</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        openComposerForBatch(b.batchCode)
                                      }
                                      className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#D4AF37]/60 hover:text-[#F2D779]"
                                    >
                                      <Plus className="h-3 w-3 text-[#D4AF37]" />
                                      <span>Mixed Sheet</span>
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleExportBatchCsv(b.batchCode)
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-[11px] font-bold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                                >
                                  <Download className="h-3 w-3 text-[#D4AF37]" />
                                  <span>CSV</span>
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleExpandBatch(b.batchCode)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition ${
                                    isExpanded
                                      ? "border-[#D4AF37]/50 bg-[#D4AF37]/12 text-[#F2D779]"
                                      : "border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-zinc-500 hover:text-white"
                                  }`}
                                >
                                  <span>
                                    {isExpanded ? "Hide Codes" : "View Codes"}
                                  </span>
                                  <ChevronRight
                                    className={`h-3.5 w-3.5 transition-transform ${
                                      isExpanded ? "rotate-90" : ""
                                    }`}
                                  />
                                </button>

                                <button
                                  type="button"
                                  title={`Delete batch ${b.batchCode}`}
                                  onClick={() => {
                                    setDeleteBatchTarget(b);
                                    setDeleteBatchConfirmInput("");
                                    setDeleteBatchIncludeClaimed(false);
                                    setDeleteBatchError(null);
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-800 bg-zinc-950 text-zinc-500 transition hover:border-red-500/50 hover:bg-red-500/12 hover:text-red-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="border-t border-zinc-800 bg-zinc-950/70 p-4">
                              {loadingExpanded ? (
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />
                                  <span>Loading codes in {b.batchCode}...</span>
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedBatchCodes(
                                            expandedBatchTags.map(
                                              (t) => t.tagCode
                                            )
                                          )
                                        }
                                        className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-zinc-200 hover:border-[#D4AF37]/60"
                                      >
                                        Select All ({expandedBatchTags.length})
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedBatchCodes(
                                            expandedBatchTags
                                              .filter((t) => !t.claimed)
                                              .map((t) => t.tagCode)
                                          )
                                        }
                                        className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-zinc-200 hover:border-[#D4AF37]/60"
                                      >
                                        Select Unclaimed (
                                        {
                                          expandedBatchTags.filter(
                                            (t) => !t.claimed
                                          ).length
                                        }
                                        )
                                      </button>
                                      {selectedBatchCodes.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSelectedBatchCodes([])
                                          }
                                          className="rounded-full border border-zinc-800 px-2.5 py-1 text-[10px] font-semibold text-zinc-400 hover:text-white"
                                        >
                                          Clear ({selectedBatchCodes.length})
                                        </button>
                                      )}
                                    </div>

                                    {selectedBatchCodes.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={printingSheet}
                                          onClick={() => {
                                            const picked =
                                              expandedBatchTags.filter((t) =>
                                                selectedBatchCodes.includes(
                                                  t.tagCode
                                                )
                                              );
                                            void openA3PrintWindow(
                                              picked.map((t) => ({
                                                tagCode: t.tagCode,
                                                url: t.url,
                                                theme: stickerTheme,
                                                size: batchPrintSize,
                                              })),
                                              composerSheetSize
                                            );
                                          }}
                                          className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                                        >
                                          <Printer className="h-3 w-3" />
                                          <span>
                                            Print Selected (
                                            {selectedBatchCodes.length})
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={printingSheet}
                                          onClick={() => {
                                            const picked =
                                              expandedBatchTags.filter((t) =>
                                                selectedBatchCodes.includes(
                                                  t.tagCode
                                                )
                                              );
                                            void handleDownloadCorelSvg(
                                              picked.map((t) => ({
                                                tagCode: t.tagCode,
                                                url: t.url,
                                                theme: stickerTheme,
                                                size: batchPrintSize,
                                              })),
                                              composerSheetSize,
                                              `healing-milestones-${b.batchCode}-selected`
                                            );
                                          }}
                                          className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-3 py-1 text-[11px] font-bold text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-50"
                                        >
                                          <Download className="h-3 w-3" />
                                          <span>
                                            Corel SVG (
                                            {selectedBatchCodes.length})
                                          </span>
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                                    {expandedBatchTags.map((t) => {
                                      const isSelected =
                                        selectedBatchCodes.includes(t.tagCode);
                                      return (
                                        <button
                                          key={t.tagCode}
                                          type="button"
                                          onClick={() =>
                                            setSelectedBatchCodes((prev) =>
                                              prev.includes(t.tagCode)
                                                ? prev.filter(
                                                    (c) => c !== t.tagCode
                                                  )
                                                : [...prev, t.tagCode]
                                            )
                                          }
                                          className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-[11px] transition ${
                                            isSelected
                                              ? "border-[#D4AF37] bg-[#D4AF37]/15"
                                              : "border-zinc-800 bg-zinc-900/80 hover:border-zinc-600"
                                          }`}
                                        >
                                          <span className="font-mono font-bold text-[#D4AF37]">
                                            {t.tagCode}
                                          </span>
                                          <span
                                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                              t.claimed
                                                ? "bg-emerald-500/15 text-emerald-300"
                                                : "bg-zinc-800 text-zinc-400"
                                            }`}
                                          >
                                            {t.claimed ? "Claimed" : "Free"}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-xs text-zinc-400">
                No sticker print batches yet. Choose a batch size above and
                click <strong className="text-[#D4AF37]">Generate Unclaimed Batch</strong>{" "}
                to start.
              </div>
            ))}

            {/* SUB-TAB: RESTORE / DANGER */}
            {tagsSubTab === "danger" && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-red-500/25 bg-zinc-950/90 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-extrabold text-red-300">
                        Reset Unclaimed QRs &amp; Restore Printed Codes
                      </h3>
                      <p className="text-[11px] text-zinc-400">
                        Always keeps driver-claimed &amp; ordered QRs. Printed / Sent-to-Print batches are also protected by default.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cleaningUnclaimed}
                      onClick={() => handleCleanupUnclaimed(true)}
                      className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      Preview Cleanup
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-zinc-300">
                    <input
                      type="checkbox"
                      checked={keepPrintedOnCleanup}
                      onChange={(e) => {
                        setKeepPrintedOnCleanup(e.target.checked);
                        setCleanupPreview(null);
                      }}
                    />
                    <span>
                      Protect all <strong>Printed</strong> &amp;{" "}
                      <strong>Sent to Print</strong> unclaimed stickers (Recommended)
                    </span>
                  </label>

                  {cleanupPreview && (
                    <div className="space-y-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-[11px]">
                      <p className="text-zinc-200">
                        Keep: <strong>{cleanupPreview.keptOwnedCount}</strong> owned +{" "}
                        <strong>{cleanupPreview.keptOrderedCount}</strong> ordered +{" "}
                        <strong>{cleanupPreview.keptPrintedCount}</strong> printed &bull;{" "}
                        Delete: <strong className="text-red-300">{cleanupPreview.deleteCount}</strong> unclaimed
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={cleanupConfirmPhrase}
                          onChange={(e) => setCleanupConfirmPhrase(e.target.value)}
                          placeholder='Type "DELETE UNCLAIMED" to confirm'
                          className="flex-1 rounded-lg border border-red-500/35 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] text-white placeholder-zinc-500 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCleanupPreview(null);
                            setCleanupConfirmPhrase("");
                          }}
                          className="rounded-full border border-zinc-700 px-3 py-1.5 text-[10px] font-bold text-zinc-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={
                            cleaningUnclaimed ||
                            cleanupPreview.deleteCount === 0 ||
                            cleanupConfirmPhrase.trim() !== "DELETE UNCLAIMED"
                          }
                          onClick={() => handleCleanupUnclaimed(false)}
                          className="rounded-full bg-red-500 px-3.5 py-1.5 text-[10px] font-extrabold text-white hover:bg-red-400 disabled:opacity-40"
                        >
                          Confirm Delete ({cleanupPreview.deleteCount})
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      value={restoreCodesInput}
                      onChange={(e) => setRestoreCodesInput(e.target.value)}
                      placeholder="Paste printed codes to re-add (e.g. HMLYV91P, HMAC6XMG...)"
                      className="min-w-[200px] flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-[11px] text-white placeholder-zinc-500 outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() => setRestoreScannerOpen(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-1.5 text-[11px] font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/25"
                    >
                      <Search className="h-3 w-3" />
                      <span>Scan QRs</span>
                    </button>
                    <button
                      type="button"
                      disabled={restoringCodes || !restoreCodesInput.trim()}
                      onClick={() => void handleRestorePrintedCodes()}
                      className="rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      {restoringCodes ? "Restoring..." : "Restore"}
                    </button>
                  </div>
                </div>
            </div>
            )}

            {/* Confirm Batch Generation Modal */}
            {confirmGenerateOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                onClick={() => !batchLoading && setConfirmGenerateOpen(false)}
              >
                <div
                  className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/30 bg-zinc-950 p-6 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <h2 className="text-lg font-extrabold text-white">
                    Confirm Batch Generation
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    You are about to generate{" "}
                    <strong className="text-[#D4AF37]">
                      {batchCount} unclaimed QR stickers
                    </strong>{" "}
                    in a new print batch. Continue?
                  </p>
                  <div className="mt-6 flex justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={batchLoading}
                      onClick={() => setConfirmGenerateOpen(false)}
                      className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={batchLoading}
                      onClick={async () => {
                        setConfirmGenerateOpen(false);
                        await handleGenerateBatch();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      {batchLoading && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Yes, Generate {batchCount}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

            {/* Mixed A3 Print Composer Modal */}
            {composerOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4"
                onClick={() => !printingSheet && setComposerOpen(false)}
              >
                <div
                  className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-zinc-950 p-5 shadow-2xl sm:p-6"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">
                        Mixed 13&times;19 / A3 Sheet Composer
                      </h2>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Combine pending delivery orders, batch template mixes, or
                        selected QR codes onto one true-scale 13&times;19 or A3
                        print sheet (Car 2.7&times;3.3&quot; &amp; Bike
                        2.0&times;2.4&quot;).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Quick Actions: Master Templates + Load Pending Orders */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-bold text-zinc-400">
                        Master PNGs:
                      </span>
                      {(
                        [
                          { id: "dark", label: "Dark Gold" },
                          { id: "light", label: "Light Pearl" },
                          { id: "shield", label: "Shield Badge" },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleDownloadMasterTemplate(m.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]/60"
                        >
                          <Download className="h-3 w-3 text-[#D4AF37]" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleLoadPendingOrdersToComposer}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-1.5 text-[11px] font-extrabold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        Load Pending Orders (
                        {
                          adminOrders.filter(
                            (o) =>
                              o.category === "sticker" &&
                              o.fulfillmentStatus === "pending" &&
                              Boolean(o.tagCode)
                          ).length
                        }
                        )
                      </span>
                    </button>
                  </div>

                  {/* Batch Selector & Sizing */}
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-zinc-300">
                        Source Batch
                      </label>
                      <select
                        value={composerBatchCode}
                        onChange={(e) => loadComposerBatch(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#D4AF37]"
                      >
                        <option value="">-- Select a Batch --</option>
                        {batches.map((b) => (
                          <option key={b.batchCode} value={b.batchCode}>
                            {b.batchCode} ({b.count} codes, {b.count - b.claimed}{" "}
                            unclaimed)
                          </option>
                        ))}
                      </select>
                      {composerLoadingBatch && (
                        <p className="mt-1 text-[10px] text-[#D4AF37]">
                          Loading batch codes...
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-zinc-300">
                        Sticker Sizing for Batch / Manual Add
                      </label>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setComposerBatchSize("car")}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            composerBatchSize === "car"
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                              : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                          }`}
                        >
                          Car (2.7 &times; 3.3&quot;)
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposerBatchSize("bike")}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            composerBatchSize === "bike"
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                              : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                          }`}
                        >
                          Bike (2.0 &times; 2.4&quot;)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mode Switch: Template Mix vs Specific Codes */}
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setComposerMode("counts")}
                          className={`rounded-full px-3.5 py-1.5 transition ${
                            composerMode === "counts"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          Template Mix (Counts / Random)
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposerMode("codes")}
                          className={`rounded-full px-3.5 py-1.5 transition ${
                            composerMode === "codes"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          Specific Selected Codes
                        </button>
                      </div>

                      {composerMode === "counts" && (
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
                          <input
                            type="checkbox"
                            checked={composerRandomizeCodes}
                            onChange={(e) =>
                              setComposerRandomizeCodes(e.target.checked)
                            }
                            className="accent-[#D4AF37]"
                          />
                          <span>Randomize code selection</span>
                        </label>
                      )}
                    </div>

                    {composerMode === "counts" ? (
                      <div className="mt-3 space-y-3">
                        <div className="grid grid-cols-3 gap-2.5">
                          {(
                            [
                              { key: "dark", label: "Dark Gold" },
                              { key: "light", label: "Light Pearl" },
                              { key: "shield", label: "Shield Badge" },
                            ] as const
                          ).map((t) => (
                            <div
                              key={t.key}
                              className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                            >
                              <label className="block text-[11px] font-bold text-zinc-300">
                                {t.label}
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={120}
                                value={composerCounts[t.key]}
                                onChange={(e) =>
                                  setComposerCounts((prev) => ({
                                    ...prev,
                                    [t.key]: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  }))
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm font-extrabold text-[#D4AF37] outline-none focus:border-[#D4AF37]"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const r = () => Math.floor(Math.random() * 6) + 2;
                              setComposerCounts({
                                dark: r(),
                                light: r(),
                                shield: r(),
                              });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:border-[#D4AF37] hover:text-white"
                          >
                            <RefreshCw className="h-3 w-3 text-[#D4AF37]" />
                            <span>Randomize Counts</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleAddBatchMixToComposer}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>
                              Add{" "}
                              {composerCounts.dark +
                                composerCounts.light +
                                composerCounts.shield}{" "}
                              ({composerBatchSize.toUpperCase()}) to Sheet
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: "dark", label: "Dark Gold" },
                              { id: "light", label: "Light Pearl" },
                              { id: "shield", label: "Shield Badge" },
                            ] as const
                          ).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setComposerSelectedTheme(t.id)}
                              className={`rounded-xl border py-2 text-xs font-bold transition ${
                                composerSelectedTheme === t.id
                                  ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={composerCodesInput}
                          onChange={(e) =>
                            setComposerCodesInput(e.target.value)
                          }
                          placeholder="Paste or click codes below (e.g. HM9RAPJJ, HM4K2P9Q)..."
                          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#D4AF37]"
                        />
                        {composerBatchTags.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-zinc-400">
                                Click codes to toggle selection ({composerBatchTags.length} in batch)
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setComposerCodesInput(
                                      composerBatchTags
                                        .map((t) => t.tagCode)
                                        .join(", ")
                                    )
                                  }
                                  className="font-bold text-[#D4AF37] hover:underline"
                                >
                                  Select All
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setComposerCodesInput("")}
                                  className="font-semibold text-zinc-400 hover:text-white"
                                >
                                  Clear
                                </button>
                              </div>
                            </div>
                            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/70 p-2">
                              {composerBatchTags.map((t) => {
                                const isPicked = composerCodesInput
                                  .toUpperCase()
                                  .split(/[\s,]+/)
                                  .includes(t.tagCode.toUpperCase());
                                return (
                                  <button
                                    key={t.tagCode}
                                    type="button"
                                    onClick={() =>
                                      setComposerCodesInput((prev) => {
                                        const list = prev
                                          .split(/[\s,]+/)
                                          .map((s) => s.trim().toUpperCase())
                                          .filter(Boolean);
                                        const code = t.tagCode.toUpperCase();
                                        const next = list.includes(code)
                                          ? list.filter((c) => c !== code)
                                          : [...list, code];
                                        return next.join(", ");
                                      })
                                    }
                                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                                      isPicked
                                        ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]"
                                        : t.claimed
                                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                          : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-[#D4AF37]"
                                    }`}
                                  >
                                    {isPicked ? "✓ " : "+ "}
                                    {t.tagCode}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleAddSpecificCodesToComposer}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>
                              Add Selected Codes ({composerSelectedTheme},{" "}
                              {composerBatchSize})
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Queued Stickers Preview List */}
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-white">
                          Print Queue ({composerQueue.length} stickers)
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Dark:{" "}
                          {
                            composerQueue.filter((q) => q.theme === "dark")
                              .length
                          }{" "}
                          &bull; Light:{" "}
                          {
                            composerQueue.filter((q) => q.theme === "light")
                              .length
                          }{" "}
                          &bull; Shield:{" "}
                          {
                            composerQueue.filter((q) => q.theme === "shield")
                              .length
                          }{" "}
                          &bull; Car:{" "}
                          {
                            composerQueue.filter((q) => q.size === "car")
                              .length
                          }{" "}
                          &bull; Bike:{" "}
                          {
                            composerQueue.filter((q) => q.size === "bike")
                              .length
                          }
                        </p>
                      </div>
                      {composerQueue.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setComposerQueue([])}
                          className="text-[11px] font-bold text-red-400 hover:text-red-300"
                        >
                          Clear Queue
                        </button>
                      )}
                    </div>

                    {composerQueue.length > 0 ? (
                      <div className="mt-2.5 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                        {composerQueue.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[10px] font-bold text-zinc-200"
                          >
                            <span className="font-mono text-[#D4AF37]">
                              {item.tagCode}
                            </span>
                            <span className="text-zinc-400">
                              {item.theme} &bull; {item.size}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setComposerQueue((prev) =>
                                  prev.filter((x) => x.id !== item.id)
                                )
                              }
                              className="text-zinc-500 hover:text-red-400"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-zinc-500">
                        Queue is empty. Load pending orders or add batch
                        stickers above.
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setComposerSheetSize("13x19")}
                          className={`rounded-full px-3 py-1 transition ${
                            composerSheetSize === "13x19"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          13&times;19 in (20 Car / 30 Bike)
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposerSheetSize("a4")}
                          className={`rounded-full px-3 py-1 transition ${
                            composerSheetSize === "a4"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          A4 (8 Car / 12 Bike)
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposerSheetSize("a3")}
                          className={`rounded-full px-3 py-1 transition ${
                            composerSheetSize === "a3"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          A3 (12 Car / 24 Bike)
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setComposerOpen(false)}
                        className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={printingSheet || composerQueue.length === 0}
                        onClick={() =>
                          handleDownloadCorelSvg(
                            composerQueue,
                            composerSheetSize,
                            "healing-milestones-mixed"
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-4 py-2.5 text-xs font-extrabold text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>CorelDRAW SVG ({composerQueue.length})</span>
                      </button>
                      <button
                        type="button"
                        disabled={printingSheet || composerQueue.length === 0}
                        onClick={() =>
                          openA3PrintWindow(composerQueue, composerSheetSize)
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                      >
                        {printingSheet ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Printer className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Print{" "}
                          {composerSheetSize === "13x19"
                            ? "13×19"
                            : composerSheetSize === "a4"
                              ? "A4"
                              : "A3"}{" "}
                          Sheet ({composerQueue.length})
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Confirm Publish Awareness Modal */}
            {confirmPublishOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                onClick={() => !publishing && setConfirmPublishOpen(false)}
              >
                <div
                  className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/30 bg-zinc-950 p-6 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <h2 className="text-lg font-extrabold text-white">
                    Publish Awareness v
                    {Math.max(remoteVersion, bundle.version) + 1}?
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    This will push your{" "}
                    <strong className="text-[#D4AF37]">
                      {language === "hi" ? "Hindi" : "English"}
                    </strong>{" "}
                    emergency guides live to all web and mobile app users.
                  </p>
                  <div className="mt-6 flex justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={() => setConfirmPublishOpen(false)}
                      className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={async () => {
                        setConfirmPublishOpen(false);
                        await handlePublish();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      {publishing && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Yes, Publish Live</span>
                    </button>
                  </div>
                </div>
              </div>
            )}


        {/* VIEW 1: GUIDES GRID */}
        {!activeGuide &&
          adminSection === "awareness" &&
          allowedSections.includes("awareness") && (
          <div className="mt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search guides by title or ID..."
                  className="w-full rounded-[28px] border border-[rgba(212,175,55,0.22)] bg-zinc-900/85 py-2.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleCreateGuide}
                className="inline-flex items-center justify-center gap-2 rounded-[28px] border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-5 py-2.5 text-sm font-bold text-[#D4AF37] transition hover:bg-[#D4AF37]/25"
              >
                <Plus className="h-4 w-4" />
                <span>New Guide</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredGuides.map((g) => {
                const catColor = getCategoryColor(g.category);
                const confirming = confirmDeleteId === g.id;
                return (
                  <div
                    key={g.id}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 transition hover:border-[#D4AF37]/50 hover:bg-zinc-900"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(g.id);
                        setTab("basic");
                        setConfirmDeleteId(null);
                      }}
                      className="block w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className="flex h-8 w-8 items-center justify-center rounded-lg"
                            style={{ backgroundColor: `${catColor}18` }}
                          >
                            <CategoryIcon
                              category={g.category}
                              className="h-4 w-4"
                            />
                          </div>
                          <span className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                            {g.category}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 text-zinc-500" />
                      </div>

                      <h3 className="mt-3 line-clamp-1 text-base font-bold text-white">
                        {g.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                        {g.subtitle}
                      </p>
                    </button>

                    <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                      <span className="text-zinc-500">
                        {g.steps.length} steps • {g.quizzes.length} quizzes
                      </span>

                      {confirming ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteGuide(g.id)}
                            className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] font-semibold text-zinc-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(g.id)}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                          title="Delete guide"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: FOCUSED GUIDE EDITOR */}
        {activeGuide && (
          <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5 sm:p-6">
            {/* Sub-Tabs + Delete */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["basic", "Basic & Do-Nots"],
                    ["steps", `Steps (${activeGuide.steps.length})`],
                    ["science", "Why It Works"],
                    [
                      "quizzes",
                      `Quizzes (${activeGuide.quizzes.length + activeScienceQuizzes.length})`,
                    ],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      tab === k
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "bg-zinc-950 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {confirmDeleteId === activeGuide.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-300">Delete guide?</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteGuide(activeGuide.id)}
                    className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-500"
                  >
                    Yes, Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeGuide.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Guide</span>
                </button>
              )}
            </div>

            {/* TAB 1: BASIC & DO-NOTS */}
            {tab === "basic" && (
              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold text-zinc-400">
                      Title
                    </span>
                    <input
                      type="text"
                      value={activeGuide.title}
                      onChange={(e) =>
                        updateGuide((g) => ({ ...g, title: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-zinc-400">
                      Category
                    </span>
                    <select
                      value={activeGuide.category}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          category: e.target.value as EmergencyCategory,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold text-zinc-400">
                      Subtitle
                    </span>
                    <input
                      type="text"
                      value={activeGuide.subtitle}
                      onChange={(e) =>
                        updateGuide((g) => ({ ...g, subtitle: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-zinc-400">
                      Guide ID (slug)
                    </span>
                    <input
                      type="text"
                      defaultValue={activeGuide.id}
                      onBlur={(e) =>
                        handleRenameGuideId(activeGuide.id, e.target.value)
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-zinc-300 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    When to Call Emergency
                  </span>
                  <textarea
                    rows={3}
                    value={activeGuide.whenToCallEmergency}
                    onChange={(e) =>
                      updateGuide((g) => ({
                        ...g,
                        whenToCallEmergency: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-6 pt-1 text-xs font-semibold text-zinc-300">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(activeGuide.isCritical)}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          isCritical: e.target.checked,
                        }))
                      }
                    />
                    <span>Critical Emergency</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(activeGuide.hasMetronome)}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          hasMetronome: e.target.checked,
                        }))
                      }
                    />
                    <span>Show CPR Coach Button</span>
                  </label>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-400">
                      Avoid These Mistakes (Do-Nots)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateGuide((g) => ({
                          ...g,
                          doNots: [...g.doNots, ""],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  <div className="mt-2 space-y-2">
                    {activeGuide.doNots.map((item, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) =>
                            updateGuide((g) => ({
                              ...g,
                              doNots: g.doNots.map((x, i) =>
                                i === idx ? e.target.value : x
                              ),
                            }))
                          }
                          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateGuide((g) => ({
                              ...g,
                              doNots: g.doNots.filter((_, i) => i !== idx),
                            }))
                          }
                          className="rounded-xl border border-zinc-800 p-2 text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: STEPS */}
            {tab === "steps" && (
              <div className="mt-5 space-y-4">
                {activeGuide.steps.map((st, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#D4AF37]">
                        STEP {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateGuide((g) => ({
                            ...g,
                            steps: g.steps
                              .filter((_, i) => i !== idx)
                              .map((s, i) => ({ ...s, stepNumber: i + 1 })),
                          }))
                        }
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Step title"
                      value={st.title}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          steps: g.steps.map((x, i) =>
                            i === idx ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="Instruction"
                      value={st.instruction}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          steps: g.steps.map((x, i) =>
                            i === idx
                              ? { ...x, instruction: e.target.value }
                              : x
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200"
                    />
                    <textarea
                      rows={2}
                      placeholder="Voice prompt"
                      value={st.voicePrompt}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          steps: g.steps.map((x, i) =>
                            i === idx
                              ? { ...x, voicePrompt: e.target.value }
                              : x
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300"
                    />
                    <input
                      type="text"
                      placeholder="Critical note (optional)"
                      value={st.criticalNote ?? ""}
                      onChange={(e) =>
                        updateGuide((g) => ({
                          ...g,
                          steps: g.steps.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  criticalNote: e.target.value || undefined,
                                }
                              : x
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-amber-200"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateGuide((g) => ({
                      ...g,
                      steps: [
                        ...g.steps,
                        {
                          stepNumber: g.steps.length + 1,
                          title: "",
                          instruction: "",
                          voicePrompt: "",
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 px-4 py-2 text-xs font-bold text-[#D4AF37]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Step
                </button>
              </div>
            )}

            {/* TAB 3: SCIENCE */}
            {tab === "science" && (
              <div className="mt-5 space-y-4">
                <div className="inline-flex rounded-full border border-zinc-800 bg-zinc-950 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setScienceDepth("simple")}
                    className={`rounded-full px-3.5 py-1 ${
                      scienceDepth === "simple"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    Simple
                  </button>
                  <button
                    type="button"
                    onClick={() => setScienceDepth("clinical")}
                    className={`rounded-full px-3.5 py-1 ${
                      scienceDepth === "clinical"
                        ? "bg-[#D4AF37] text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    Clinical
                  </button>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    What&apos;s Happening in the Body
                  </span>
                  <textarea
                    rows={3}
                    value={activeScience.bodyMechanism}
                    onChange={(e) =>
                      updateScience((sc) => ({
                        ...sc,
                        bodyMechanism: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-400">
                      Why Each Action Works ({activeScience.facts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateScience((sc) => ({
                          ...sc,
                          facts: [...sc.facts, { action: "", reason: "" }],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Fact
                    </button>
                  </div>
                  {activeScience.facts.map((f, idx) => (
                    <div
                      key={idx}
                      className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          placeholder="Action"
                          value={f.action}
                          onChange={(e) =>
                            updateScience((sc) => ({
                              ...sc,
                              facts: sc.facts.map((x, i) =>
                                i === idx ? { ...x, action: e.target.value } : x
                              ),
                            }))
                          }
                          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateScience((sc) => ({
                              ...sc,
                              facts: sc.facts.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Why it works"
                        value={f.reason}
                        onChange={(e) =>
                          updateScience((sc) => ({
                            ...sc,
                            facts: sc.facts.map((x, i) =>
                              i === idx ? { ...x, reason: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300"
                      />
                    </div>
                  ))}
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    Myth Buster
                  </span>
                  <textarea
                    rows={2}
                    value={activeScience.mythBuster}
                    onChange={(e) =>
                      updateScience((sc) => ({
                        ...sc,
                        mythBuster: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    References
                  </span>
                  <input
                    type="text"
                    value={activeScience.reference}
                    onChange={(e) =>
                      updateScience((sc) => ({
                        ...sc,
                        reference: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white"
                  />
                </label>
              </div>
            )}

            {/* TAB 4: QUIZZES */}
            {tab === "quizzes" && (
              <div className="mt-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-zinc-400 uppercase">
                    Step Quizzes ({activeGuide.quizzes.length})
                  </p>
                  {activeGuide.quizzes.map((q, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#D4AF37]">
                          Step Q{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateGuide((g) => ({
                              ...g,
                              quizzes: g.quizzes.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Question"
                        value={q.question}
                        onChange={(e) =>
                          updateGuide((g) => ({
                            ...g,
                            quizzes: g.quizzes.map((x, i) =>
                              i === idx ? { ...x, question: e.target.value } : x
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
                      />
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`sq-${idx}`}
                            checked={q.correctIndex === oIdx}
                            onChange={() =>
                              updateGuide((g) => ({
                                ...g,
                                quizzes: g.quizzes.map((x, i) =>
                                  i === idx ? { ...x, correctIndex: oIdx } : x
                                ),
                              }))
                            }
                          />
                          <input
                            type="text"
                            placeholder={`Option ${oIdx + 1}`}
                            value={opt}
                            onChange={(e) =>
                              updateGuide((g) => ({
                                ...g,
                                quizzes: g.quizzes.map((x, i) =>
                                  i === idx
                                    ? {
                                        ...x,
                                        options: x.options.map((o, j) =>
                                          j === oIdx ? e.target.value : o
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200"
                          />
                        </div>
                      ))}
                      <input
                        type="text"
                        placeholder="Explanation"
                        value={q.explanation}
                        onChange={(e) =>
                          updateGuide((g) => ({
                            ...g,
                            quizzes: g.quizzes.map((x, i) =>
                              i === idx
                                ? { ...x, explanation: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateGuide((g) => ({
                        ...g,
                        quizzes: [
                          ...g.quizzes,
                          {
                            question: "",
                            options: ["", "", ""],
                            correctIndex: 0,
                            explanation: "",
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 px-4 py-2 text-xs font-bold text-[#D4AF37]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Step Question
                  </button>
                </div>

                <div className="space-y-3 border-t border-zinc-800 pt-5">
                  <p className="text-xs font-bold text-zinc-400 uppercase">
                    Science Quizzes ({activeScienceQuizzes.length})
                  </p>
                  {activeScienceQuizzes.map((q, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-400">
                          Science Q{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateScienceQuizzes((list) =>
                              list.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Question"
                        value={q.question}
                        onChange={(e) =>
                          updateScienceQuizzes((list) =>
                            list.map((x, i) =>
                              i === idx ? { ...x, question: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
                      />
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`scq-${idx}`}
                            checked={q.correctIndex === oIdx}
                            onChange={() =>
                              updateScienceQuizzes((list) =>
                                list.map((x, i) =>
                                  i === idx ? { ...x, correctIndex: oIdx } : x
                                )
                              )
                            }
                          />
                          <input
                            type="text"
                            placeholder={`Option ${oIdx + 1}`}
                            value={opt}
                            onChange={(e) =>
                              updateScienceQuizzes((list) =>
                                list.map((x, i) =>
                                  i === idx
                                    ? {
                                        ...x,
                                        options: x.options.map((o, j) =>
                                          j === oIdx ? e.target.value : o
                                        ),
                                      }
                                    : x
                                )
                              )
                            }
                            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200"
                          />
                        </div>
                      ))}
                      <input
                        type="text"
                        placeholder="Explanation"
                        value={q.explanation}
                        onChange={(e) =>
                          updateScienceQuizzes((list) =>
                            list.map((x, i) =>
                              i === idx
                                ? { ...x, explanation: e.target.value }
                                : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateScienceQuizzes((list) => [
                        ...list,
                        {
                          question: "",
                          options: ["", "", ""],
                          correctIndex: 0,
                          explanation: "",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 px-4 py-2 text-xs font-bold text-sky-400"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Science Question
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Authenticated Delete Batch Modal */}
      {deleteBatchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-red-500/35 bg-zinc-950 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Delete Batch
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {deleteBatchTarget.batchName ? (
                      <>
                        <span className="font-semibold text-zinc-200">
                          {deleteBatchTarget.batchName}
                        </span>{" "}
                        &bull;{" "}
                      </>
                    ) : null}
                    <span className="font-mono font-bold text-[#D4AF37]">
                      {deleteBatchTarget.batchCode}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingBatch}
                onClick={() => setDeleteBatchTarget(null)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
              <div>
                <div className="text-sm font-extrabold text-white">
                  {deleteBatchTarget.count}
                </div>
                <div className="text-[10px] font-semibold text-zinc-400">
                  Total QRs
                </div>
              </div>
              <div>
                <div className="text-sm font-extrabold text-amber-300">
                  {deleteBatchTarget.unclaimed}
                </div>
                <div className="text-[10px] font-semibold text-zinc-400">
                  Unclaimed
                </div>
              </div>
              <div>
                <div className="text-sm font-extrabold text-emerald-400">
                  {deleteBatchTarget.claimed}
                </div>
                <div className="text-[10px] font-semibold text-zinc-400">
                  Claimed
                </div>
              </div>
            </div>

            {deleteBatchTarget.claimed > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <p className="font-semibold">
                  {deleteBatchTarget.claimed} tag(s) in this batch are currently
                  claimed by active vehicles.
                </p>
                <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-[11px] text-amber-100/90">
                  <input
                    type="checkbox"
                    checked={deleteBatchIncludeClaimed}
                    onChange={(e) =>
                      setDeleteBatchIncludeClaimed(e.target.checked)
                    }
                    className="mt-0.5 rounded border-amber-400 accent-red-500"
                  />
                  <span>
                    Also permanently delete claimed/active user tags (leave
                    unchecked to delete only unclaimed tags).
                  </span>
                </label>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <label className="block text-xs font-semibold text-zinc-300">
                Type{" "}
                <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono font-bold text-[#D4AF37]">
                  {deleteBatchTarget.batchCode}
                </span>{" "}
                to confirm:
              </label>
              <input
                type="text"
                autoFocus
                value={deleteBatchConfirmInput}
                onChange={(e) => {
                  setDeleteBatchConfirmInput(e.target.value);
                  setDeleteBatchError(null);
                }}
                placeholder={deleteBatchTarget.batchCode}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm font-bold text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
              />
              <p className="text-[11px] text-zinc-400">
                You will also be asked to verify with your admin Google account (
                <span className="text-zinc-300">{user?.email}</span>) before
                deletion executes.
              </p>
            </div>

            {deleteBatchError && (
              <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300">
                {deleteBatchError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingBatch}
                onClick={() => setDeleteBatchTarget(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 hover:text-white disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deletingBatch ||
                  deleteBatchConfirmInput.trim().toUpperCase() !==
                    deleteBatchTarget.batchCode.toUpperCase()
                }
                onClick={handleDeleteBatch}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deletingBatch ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying &amp; Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Verify Google &amp; Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <RestoreQrScannerModal
        open={restoreScannerOpen}
        restoring={restoringCodes}
        onClose={() => setRestoreScannerOpen(false)}
        onRestoreCodes={async (codes) => {
          await handleRestorePrintedCodes(codes);
        }}
      />

      <GlobalQrLookupModal
        open={topGlobalScanOpen}
        user={user}
        onClose={() => setTopGlobalScanOpen(false)}
      />
    </AdminShell>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";
import { renderStickerCardDataUrl } from "@/lib/stickerRenderer";
import { SafeCallerContactCard } from "@/components/tag/SafeCallerContactCard";
import { DigitalPackInvoice } from "@/components/tag/DigitalPackInvoice";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  ExternalLink,
  HeartPulse,
  HelpCircle,
  History,
  Loader2,
  LogIn,
  Moon,
  Package,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Unlink,
  X,
  Zap,
} from "lucide-react";
import { PHONE_OTP_SIGN_IN_ENABLED, useAuth } from "@/contexts/AuthContext";
import { AwarenessShell } from "@/components/awareness/AwarenessShell";
import { TagHistoryModal } from "@/components/tag/TagHistoryModal";
import { TagCallHelpLine } from "@/components/tag/TagCallHelpLine";
import {
  IceContactEditor,
  isIceConfigValid,
} from "@/components/tag/IceContactEditor";
import {
  arePhoneNumbersSame,
  collectIceSuggestions,
} from "@/lib/vehicleIceHelper";

const API_BASE = "https://healing-milestones-api.onrender.com/api/tags-qr";
const FREE_SHIPPING_MIN_SUBTOTAL = 238;
const FREE_SHIPPING_MAX_DISCOUNT = 65;
const VEHICLE_NUMBER_RE =
  /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

function normalizeVehicleNumber(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function formatIndianPlate(raw?: string | null): string {
  if (!raw) return "";
  const clean = normalizeVehicleNumber(raw);
  const std = clean.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/);
  if (std) return [std[1], std[2], std[3], std[4]].filter(Boolean).join(" ");
  const bh = clean.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
  if (bh) return `${bh[1]} ${bh[2]} ${bh[3]} ${bh[4]}`;
  return raw.trim();
}

const VEHICLE_CARD_ACCENTS = [
  {
    leftBorder: "border-l-[#D4AF37]",
    headerBg: "from-[#D4AF37]/[0.11] via-[#D4AF37]/[0.04] to-zinc-950/80",
    iconWrap: "bg-[#D4AF37]/15 text-[#F5DC84] ring-[#D4AF37]/35",
  },
  {
    leftBorder: "border-l-emerald-400/90",
    headerBg: "from-emerald-500/[0.11] via-emerald-500/[0.03] to-zinc-950/80",
    iconWrap: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/35",
  },
  {
    leftBorder: "border-l-sky-400/90",
    headerBg: "from-sky-500/[0.11] via-sky-500/[0.03] to-zinc-950/80",
    iconWrap: "bg-sky-500/15 text-sky-300 ring-sky-400/35",
  },
  {
    leftBorder: "border-l-amber-400/90",
    headerBg: "from-amber-500/[0.11] via-amber-500/[0.03] to-zinc-950/80",
    iconWrap: "bg-amber-500/15 text-amber-300 ring-amber-400/35",
  },
] as const;

interface TagAlertItem {
  id: string;
  reason: string;
  reasonLabel: string;
  message?: string | null;
  createdAt?: string | null;
}

interface PrivacyPlanState {
  planType: string;
  isActive: boolean;
  planStartedAt?: string | null;
  planExpiresAt?: string | null;
  planCallsRemaining: number;
  bonusCallsRemaining: number;
  totalCallsRemaining: number;
  baseQrSlots?: number;
  bonusQrSlots?: number;
  maxQrSlots?: number;
  usedQrSlots?: number;
  billingEnforced: boolean;
  maskedCallerNumber?: string | null;
  callerVcardUrl?: string | null;
  orders: Array<{
    id: string;
    orderKind: string;
    label: string;
    category: string;
    amountPaise?: number;
    totalPaise: number;
    shippingPaise: number;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    paymentStatus?: string | null;
    fulfillmentStatus: string;
    tagCode?: string | null;
    stickerTemplate?: string | null;
    orderItems?: Array<{
      title: string;
      badge?: string | null;
      contents?: string | null;
      qty?: number;
      unitNote?: string | null;
      linePaise: number;
    }>;
    recipientName?: string | null;
    recipientPhone?: string | null;
    addressLine?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    courierName?: string | null;
    etaDays?: string | null;
    awbTracking?: string | null;
    createdAt?: string | null;
  }>;
}

interface OwnerTag {
  tagCode: string;
  vehicleNumber?: string | null;
  vehicleLabel: string;
  isAssigned?: boolean;
  isActive: boolean;
  dndActive?: boolean;
  dndUntil?: string | null;
  showPhone: boolean;
  showIce: boolean;
  iceContactName?: string | null;
  iceContactPhone?: string | null;
  whatsappNumber?: string | null;
  alerts: TagAlertItem[];
}

export default function MyVehicleTagsPage() {
  const { user, loading: authLoading, loginWithGoogle, openPhoneOtp } = useAuth();
  const [tags, setTags] = useState<OwnerTag[]>([]);
  const [loading, setLoading] = useState(false);
  const [tagsLoaded, setTagsLoaded] = useState(false);
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [pendingPrintTagCode, setPendingPrintTagCode] = useState<string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  // Per-vehicle DND Mode state
  const [dndModalVehicle, setDndModalVehicle] = useState<{
    vehicleNumber?: string | null;
    tagCode: string;
    label: string;
  } | null>(null);
  const [dndMinutes, setDndMinutes] = useState<number>(30);
  const [savingDnd, setSavingDnd] = useState(false);

  const DND_OPTIONS = [
    { minutes: 10, label: "10 min" },
    { minutes: 20, label: "20 min" },
    { minutes: 30, label: "30 min" },
    { minutes: 40, label: "40 min" },
    { minutes: 50, label: "50 min" },
    { minutes: 60, label: "1 hr" },
    { minutes: 120, label: "2 hrs" },
    { minutes: 180, label: "3 hrs" },
    { minutes: 360, label: "6 hrs" },
  ] as const;

  const formatDndUntil = (iso?: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  };

  const handleSetVehicleDnd = async (
    target: { vehicleNumber?: string | null; tagCode: string },
    durationMinutes: number
  ) => {
    if (!user || savingDnd) return;
    setSavingDnd(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/vehicle-dnd`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleNumber: target.vehicleNumber || undefined,
          tagCode: target.tagCode,
          durationMinutes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || "Could not update DND Mode.");
        return;
      }
      const nextActive = Boolean(data.dndActive);
      const nextUntil = (data.dndUntil as string | null) ?? null;
      const normVeh = target.vehicleNumber
        ? normalizeVehicleNumber(target.vehicleNumber)
        : null;
      setTags((prev) =>
        prev.map((t) => {
          const sameVeh =
            normVeh && t.vehicleNumber
              ? normalizeVehicleNumber(t.vehicleNumber) === normVeh
              : t.tagCode === target.tagCode;
          return sameVeh
            ? { ...t, dndActive: nextActive, dndUntil: nextUntil }
            : t;
        })
      );
      setDndModalVehicle(null);
    } catch {
      setError("Network error while updating DND Mode.");
    } finally {
      setSavingDnd(false);
    }
  };

  // 3-Step Create Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [creating, setCreating] = useState(false);
  const [newVehicleNumber, setNewVehicleNumber] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newWhatsapp, setNewWhatsapp] = useState("");
  const [newPrivacyMode, setNewPrivacyMode] = useState(false);
  const [newShowIce, setNewShowIce] = useState(true);
  const [newIceName, setNewIceName] = useState("");
  const [newIcePhone, setNewIcePhone] = useState("");

  // Edit Modal state
  const [editingTag, setEditingTag] = useState<OwnerTag | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editVehicleNumber, setEditVehicleNumber] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [editPrivacyMode, setEditPrivacyMode] = useState(true);
  const [editShowIce, setEditShowIce] = useState(false);
  const [editIceName, setEditIceName] = useState("");
  const [editIcePhone, setEditIcePhone] = useState("");

  // Release / Unlink & Delete Unassigned Confirmation Modal states
  const [confirmReleaseTag, setConfirmReleaseTag] = useState<OwnerTag | null>(
    null
  );
  const [releasingTag, setReleasingTag] = useState(false);
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<OwnerTag | null>(
    null
  );
  const [deletingTag, setDeletingTag] = useState(false);

  // Printable Card Preview Modal state
  const [cardTag, setCardTag] = useState<OwnerTag | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyInitialTab, setHistoryInitialTab] = useState<
    "purchases" | "activity"
  >("purchases");
  const [cardTheme, setCardTheme] = useState<"dark" | "light" | "shield">("dark");
  const [cardVehicleSize, setCardVehicleSize] = useState<"car" | "bike">("car");
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [orderPreviewUrl, setOrderPreviewUrl] = useState<string | null>(null);
  const [comboClassicPreviewUrl, setComboClassicPreviewUrl] = useState<
    string | null
  >(null);
  const [comboShieldPreviewUrl, setComboShieldPreviewUrl] = useState<
    string | null
  >(null);
  const [activeComboStyleHighlight, setActiveComboStyleHighlight] = useState<
    "dark" | "shield" | "mix"
  >("dark");

  // Regular User Tag Dashboard: Tabs + Privacy-Safe Search + QR Scanner
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "vehicles" | "alerts" | "unassigned"
  >("vehicles");
  const [expandedAlertsGroups, setExpandedAlertsGroups] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    found: boolean;
    tagCode?: string;
    vehicleLabel?: string;
    query?: string;
  } | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [scanOpen, setScanOpen] = useState(false);
  const [scanCodeInput, setScanCodeInput] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanVerifyingCode, setScanVerifyingCode] = useState<string | null>(
    null
  );
  const [scanNotFoundCode, setScanNotFoundCode] = useState<string | null>(null);
  const [scanTargetVehicle, setScanTargetVehicle] = useState<string | null>(
    null
  );
  const [addActionOpen, setAddActionOpen] = useState(false);
  const [dismissedOrderIds, setDismissedOrderIds] = useState<string[]>([]);
  const scanPausedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem("hm_dismissed_sticker_banners");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setDismissedOrderIds(parsed.filter((x) => typeof x === "string"));
        }
      }
    } catch {}
  }, []);

  const dismissOrderBanner = (orderId: string) => {
    setDismissedOrderIds((prev) => {
      const next = prev.includes(orderId) ? prev : [...prev, orderId];
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            "hm_dismissed_sticker_banners",
            JSON.stringify(next)
          );
        } catch {}
      }
      return next;
    });
  };

  const formatOrderBannerTitle = (raw?: string | null) => {
    if (!raw) return "QR Sticker Pack";
    return raw.replace(/\s*\([0-9A-Z,\s]+\)\s*$/i, "").trim() || raw.trim();
  };

  const [privacyPlan, setPrivacyPlan] = useState<PrivacyPlanState | null>(null);
  const [plansModalOpen, setPlansModalOpen] = useState(false);
  const [plansModalTab, setPlansModalTab] = useState<
    "plans" | "topups" | "slots"
  >("plans");
  const [reviewingPackKind, setReviewingPackKind] = useState<string | null>(null);
  const [activationSuccess, setActivationSuccess] = useState<{
    title: string;
    subtitle: string;
    showSaveCallerCard?: boolean;
    callerNumber?: string | null;
    callerVcardUrl?: string | null;
  } | null>(null);
  const [stickerModalOpen, setStickerModalOpen] = useState(false);
  const [stickerStep, setStickerStep] = useState<1 | 2 | 3 | 4>(1);
  const goToStickerStep = (step: 1 | 2 | 3 | 4) => {
    setCheckoutError(null);
    setStickerStep(step);
  };
  const formatEta = (eta?: string | null) =>
    (eta || "3-5 days").replace(/^1\s+days\b/i, "1 day");
  const [cartPrivacyAddon, setCartPrivacyAddon] = useState<
    "" | "privacy_starter" | "privacy_plus" | "privacy_pro"
  >("");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const modalHistoryPushedRef = useRef(false);
  const [checkoutLoadingKind, setCheckoutLoadingKind] = useState<string | null>(null);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [stickerPack, setStickerPack] = useState<"sticker_1" | "sticker_2">("sticker_1");
  const [selectedOrderTagCode, setSelectedOrderTagCode] = useState("");
  const [selectedOrderTemplate, setSelectedOrderTemplate] = useState<"dark" | "shield">("dark");
  const [selectedOrderVehicleSize, setSelectedOrderVehicleSize] = useState<"car" | "bike">("car");
  const [selectedOrderQty, setSelectedOrderQty] = useState(1);
  const [stickerOrderTab, setStickerOrderTab] = useState<"custom" | "combos">(
    "custom"
  );
  const [carBikeStyle, setCarBikeStyle] = useState<"dark" | "shield">("dark");
  const [family4Style, setFamily4Style] = useState<"dark" | "shield" | "mix">(
    "dark"
  );
  const [family4CarStyle, setFamily4CarStyle] = useState<
    "dark" | "shield" | "mix"
  >("dark");
  type ComboPackId = "car_bike" | "family_4" | "family_4_car";
  type StickerCartEntry =
    | {
        kind: "combo";
        comboId: ComboPackId;
        comboStyle: "dark" | "shield" | "mix";
        qty: number;
      }
    | {
        kind: "single";
        template: "dark" | "shield";
        size: "car" | "bike";
        qty: number;
      };
  const [stickerCart, setStickerCart] = useState<StickerCartEntry[]>([]);
  const [addedComboKey, setAddedComboKey] = useState<string | null>(null);

  const getComboDisplayMeta = (
    comboId: ComboPackId,
    style: "dark" | "shield" | "mix",
    qty = 1
  ) => {
    if (comboId === "car_bike") {
      if (style === "shield") {
        return {
          label: "All Shield",
          contents: `${qty}× Car (Shield) + ${qty}× Bike (Shield)`,
        };
      }
      return {
        label: "Classic Car",
        contents: `${qty}× Car (Classic) + ${qty}× Bike (Shield)`,
      };
    }
    if (comboId === "family_4_car") {
      if (style === "shield") {
        return {
          label: "4 Shield",
          contents: `${qty * 4}× Car (Shield)`,
        };
      }
      if (style === "mix") {
        return {
          label: "Mix",
          contents: `${qty * 2}× Car (Classic) + ${qty * 2}× Car (Shield)`,
        };
      }
      return {
        label: "4 Classic",
        contents: `${qty * 4}× Car (Classic)`,
      };
    }
    if (style === "shield") {
      return {
        label: "All Shield",
        contents: `${qty * 2}× Car (Shield) + ${qty * 2}× Bike (Shield)`,
      };
    }
    if (style === "mix") {
      return {
        label: "Mix Cars",
        contents: `${qty}× Car (Classic) + ${qty}× Car (Shield) + ${qty * 2}× Bike (Shield)`,
      };
    }
    return {
      label: "Classic Cars",
      contents: `${qty * 2}× Car (Classic) + ${qty * 2}× Bike (Shield)`,
    };
  };

  const getEntryStickerCount = (entry: StickerCartEntry): number => {
    if (entry.kind === "combo") {
      return entry.comboId === "car_bike" ? entry.qty * 2 : entry.qty * 4;
    }
    return entry.qty;
  };

  const expandEntriesToStickerItems = (
    entries: StickerCartEntry[]
  ): {
    template: "dark" | "shield";
    size: "car" | "bike";
    qty: number;
  }[] => {
    const map = new Map<
      string,
      { template: "dark" | "shield"; size: "car" | "bike"; qty: number }
    >();
    const pushItem = (
      template: "dark" | "shield",
      size: "car" | "bike",
      qty: number
    ) => {
      const k = `${template}_${size}`;
      const existing = map.get(k);
      if (existing) {
        existing.qty += qty;
      } else {
        map.set(k, { template, size, qty });
      }
    };
    for (const e of entries) {
      if (e.kind === "combo") {
        if (e.comboId === "car_bike") {
          pushItem(e.comboStyle === "shield" ? "shield" : "dark", "car", e.qty);
          pushItem("shield", "bike", e.qty);
        } else if (e.comboId === "family_4_car") {
          if (e.comboStyle === "shield") {
            pushItem("shield", "car", e.qty * 4);
          } else if (e.comboStyle === "mix") {
            pushItem("dark", "car", e.qty * 2);
            pushItem("shield", "car", e.qty * 2);
          } else {
            pushItem("dark", "car", e.qty * 4);
          }
        } else if (e.comboStyle === "shield") {
          pushItem("shield", "car", e.qty * 2);
          pushItem("shield", "bike", e.qty * 2);
        } else if (e.comboStyle === "mix") {
          pushItem("dark", "car", e.qty);
          pushItem("shield", "car", e.qty);
          pushItem("shield", "bike", e.qty * 2);
        } else {
          pushItem("dark", "car", e.qty * 2);
          pushItem("shield", "bike", e.qty * 2);
        }
      } else {
        pushItem(e.size === "bike" ? "shield" : e.template, e.size, e.qty);
      }
    }
    return Array.from(map.values());
  };

  const canApplyCartEntries = (entries: StickerCartEntry[]): boolean => {
    const total = entries.reduce((sum, e) => sum + getEntryStickerCount(e), 0);
    if (total > 50) return false;
    const expanded = expandEntriesToStickerItems(entries);
    return expanded.every((i) => i.qty <= 20);
  };

  const addComboToCart = (
    comboId: ComboPackId,
    style: "dark" | "shield" | "mix"
  ): boolean => {
    const idx = stickerCart.findIndex(
      (e) =>
        e.kind === "combo" && e.comboId === comboId && e.comboStyle === style
    );
    const next: StickerCartEntry[] =
      idx >= 0
        ? stickerCart.map((e, i) =>
            i === idx && e.kind === "combo" ? { ...e, qty: e.qty + 1 } : e
          )
        : [
            ...stickerCart,
            { kind: "combo", comboId, comboStyle: style, qty: 1 },
          ];
    if (!canApplyCartEntries(next)) {
      setCheckoutError(
        "Max 50 stickers per order (and 20 per sticker design/size)."
      );
      return false;
    }
    setCheckoutError(null);
    setStickerCart(next);
    return true;
  };

  const addSingleToCart = (
    template: "dark" | "shield",
    size: "car" | "bike",
    qty: number
  ): boolean => {
    const normalizedTpl = size === "bike" ? "shield" : template;
    const idx = stickerCart.findIndex(
      (e) =>
        e.kind === "single" &&
        e.template === normalizedTpl &&
        e.size === size
    );
    const next: StickerCartEntry[] =
      idx >= 0
        ? stickerCart.map((e, i) =>
            i === idx && e.kind === "single"
              ? { ...e, qty: Math.min(20, e.qty + qty) }
              : e
          )
        : [
            ...stickerCart,
            { kind: "single", template: normalizedTpl, size, qty },
          ];
    if (!canApplyCartEntries(next)) {
      setCheckoutError(
        "Max 50 stickers per order (and 20 per sticker design/size)."
      );
      return false;
    }
    setCheckoutError(null);
    setStickerCart(next);
    return true;
  };

  const getSelectedSingleSubtotal = (size: "car" | "bike", qty: number) =>
    size === "bike" ? 79 + Math.max(0, qty - 1) * 45 : 99 + Math.max(0, qty - 1) * 60;

  const getSelectedSingleExtraPrice = (size: "car" | "bike", qty: number) =>
    qty * (size === "bike" ? 45 : 60);

  const priceStickerCartEntries = (entries: StickerCartEntry[]) => {
    const indexed = entries.map((entry, idx) => ({ entry, idx }));
    const ordered = [
      ...indexed.filter((x) => x.entry.kind === "combo"),
      ...indexed.filter(
        (x) => x.entry.kind === "single" && x.entry.size === "car"
      ),
      ...indexed.filter(
        (x) => x.entry.kind === "single" && x.entry.size !== "car"
      ),
    ];
    let usedFirst = false;
    return ordered.map(({ entry: e, idx }) => {
      const isFirst = !usedFirst && e.qty > 0;
      if (isFirst) usedFirst = true;

      if (e.kind === "combo") {
        const meta = getComboDisplayMeta(e.comboId, e.comboStyle, e.qty);
        if (e.comboId === "car_bike") {
          const lineTotal = isFirst
            ? 139 + Math.max(0, e.qty - 1) * 100
            : e.qty * 100;
          return {
            key: `combo-${e.comboId}-${e.comboStyle}`,
            idx,
            entry: e,
            title: `Car + Bike Combo (${meta.label})`,
            badge: "COMBO",
            contents: meta.contents,
            invoiceMeta: `×${e.qty} • ${meta.contents}`,
            unitNote: isFirst
              ? e.qty > 1
                ? `₹139 + ${e.qty - 1}×₹100`
                : "₹139"
              : e.qty > 1
                ? `${e.qty}×₹100`
                : "₹100",
            lineTotal,
          };
        }
        if (e.comboId === "family_4_car") {
          const lineTotal = isFirst
            ? 269 + Math.max(0, e.qty - 1) * 230
            : e.qty * 230;
          return {
            key: `combo-${e.comboId}-${e.comboStyle}`,
            idx,
            entry: e,
            title: `Family 4-Car Pack (${meta.label})`,
            badge: "PACK",
            contents: meta.contents,
            invoiceMeta: `×${e.qty} • ${meta.contents}`,
            unitNote: isFirst
              ? e.qty > 1
                ? `₹269 + ${e.qty - 1}×₹230`
                : "₹269"
              : e.qty > 1
                ? `${e.qty}×₹230`
                : "₹230",
            lineTotal,
          };
        }
        const lineTotal = isFirst
          ? 249 + Math.max(0, e.qty - 1) * 200
          : e.qty * 200;
        return {
          key: `combo-${e.comboId}-${e.comboStyle}`,
          idx,
          entry: e,
          title: `Family Combo (${meta.label})`,
          badge: "PACK",
          contents: meta.contents,
          invoiceMeta: `×${e.qty} • ${meta.contents}`,
          unitNote: isFirst
            ? e.qty > 1
              ? `₹249 + ${e.qty - 1}×₹200`
              : "₹249"
            : e.qty > 1
              ? `${e.qty}×₹200`
              : "₹200",
          lineTotal,
        };
      }

      const isBike = e.size === "bike";
      const effectiveTpl = isBike ? "shield" : e.template;
      const tplShort =
        effectiveTpl === "shield" ? "Shield Badge" : "Classic Rectangle";
      const sizeShort = isBike ? 'Bike (2.0×2.4")' : 'Car (2.7×3.3")';
      const firstPrice = isBike ? 79 : 99;
      const extraPrice = isBike ? 45 : 60;
      const extraQty = Math.max(0, e.qty - 1);
      const lineTotal = isFirst
        ? firstPrice + extraQty * extraPrice
        : e.qty * extraPrice;
      return {
        key: `single-${effectiveTpl}-${e.size}`,
        idx,
        entry: e,
        title: `${tplShort} · ${sizeShort}`,
        badge: null as string | null,
        contents: null as string | null,
        invoiceMeta: isFirst
          ? extraQty > 0
            ? `×${e.qty} (₹${firstPrice} + ${extraQty}×₹${extraPrice})`
            : "×1"
          : e.qty > 1
            ? `×${e.qty} (₹${extraPrice} each)`
            : "×1",
        unitNote: isFirst
          ? extraQty > 0
            ? `₹${firstPrice} + ${extraQty}×₹${extraPrice}`
            : `₹${firstPrice}`
          : e.qty > 1
            ? `${e.qty}×₹${extraPrice}`
            : `₹${extraPrice}`,
        lineTotal,
      };
    });
  };

  const cartTotalStickers = stickerCart.reduce(
    (sum, e) => sum + getEntryStickerCount(e),
    0
  );
  const cartTotalPrice =
    stickerCart.length > 0
      ? priceStickerCartEntries(stickerCart).reduce(
          (sum, row) => sum + row.lineTotal,
          0
        )
      : 0;

  const getDiscountedShipping = (
    rawFee: number,
    stdRawFee: number,
    subtotal: number
  ) => {
    if (subtotal < FREE_SHIPPING_MIN_SUBTOTAL) {
      return { finalFee: rawFee, discount: 0 };
    }
    const discount = Math.min(stdRawFee, FREE_SHIPPING_MAX_DISCOUNT);
    return { finalFee: Math.max(0, rawFee - discount), discount };
  };
  const [shipName, setShipName] = useState("");
  const [shipPhone, setShipPhone] = useState("");
  const [shipAddress, setShipAddress] = useState("");
  const [shipCity, setShipCity] = useState("");
  const [shipState, setShipState] = useState("");
  const [shipPincode, setShipPincode] = useState("");
  const [shipQuote, setShipQuote] = useState<{
    deliverable: boolean;
    pincode?: string;
    selectedSpeed?: "standard" | "express";
    shippingFee: number;
    shippingPaise?: number;
    etaDays: string | null;
    courier: string | null;
    source?: string;
    options?: Array<{
      speed: "standard" | "express";
      label: string;
      courier: string;
      etaDays: string;
      shippingFee: number;
      shippingPaise: number;
    }>;
  } | null>(null);
  const [deliverySpeed, setDeliverySpeed] = useState<"standard" | "express">(
    "standard"
  );
  const [quotingShipping, setQuotingShipping] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const loadPrivacyPlan = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/privacy-plan`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPrivacyPlan(data);
        setNewPrivacyMode(Boolean(data?.isActive));
      }
    } catch {}
  };

  const openOrderStickerFlow = () => {
    setCheckoutError(null);
    setCheckoutMessage(null);
    if (!selectedOrderTagCode && tags.length > 0) {
      setSelectedOrderTagCode(tags[0].tagCode);
    }
    if (!shipPhone.trim()) {
      const existingWa = tags
        .find((t) => (t.whatsappNumber || "").trim().length >= 10)
        ?.whatsappNumber?.replace(/\D/g, "");
      if (existingWa && existingWa.length >= 10) {
        setShipPhone(existingWa.slice(-10));
      }
    }
    setStickerStep(1);
    setStickerOrderTab("custom");
    setCartPrivacyAddon(privacyPlan?.isActive ? "" : "privacy_starter");
    setStickerModalOpen(true);
  };

  const loadTags = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load your vehicle tags.");
      const data = await res.json();
      setTags(Array.isArray(data.tags) ? data.tags : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error loading tags.");
    } finally {
      setLoading(false);
      setTagsLoaded(true);
    }
  };

  useEffect(() => {
    if (user) {
      loadTags();
      loadPrivacyPlan();
    } else {
      setTagsLoaded(false);
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("upgrade") === "1") {
        setPlansModalTab("plans");
        setPlansModalOpen(true);
      } else if (params.get("addSlots") === "1") {
        setQrModalOpen(true);
      } else if (params.get("orderSticker") === "1" && user) {
        setStickerStep(1);
        setStickerOrderTab("custom");
        setStickerModalOpen(true);
      }
      const printCode = params.get("printTag");
      if (printCode) {
        setPendingPrintTagCode(printCode.trim().toUpperCase());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!pendingPrintTagCode || tags.length === 0) return;
    const match = tags.find(
      (t) => t.tagCode.toUpperCase() === pendingPrintTagCode
    );
    if (match) {
      setCardTag(match);
      setCardTheme("dark");
      setCardVehicleSize("car");
      setPendingPrintTagCode(null);
    }
  }, [pendingPrintTagCode, tags]);

  useEffect(() => {
    const anyModalOpen =
      plansModalOpen ||
      stickerModalOpen ||
      qrModalOpen ||
      Boolean(cardTag) ||
      Boolean(editingTag) ||
      wizardOpen ||
      scanOpen ||
      addActionOpen ||
      Boolean(confirmReleaseTag) ||
      Boolean(confirmDeleteTag) ||
      Boolean(activationSuccess);
    if (!anyModalOpen) {
      if (modalHistoryPushedRef.current) {
        modalHistoryPushedRef.current = false;
        if (typeof window !== "undefined" && window.history.state?.hmModal) {
          window.history.back();
        }
      }
      return;
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";

    if (typeof window !== "undefined" && !modalHistoryPushedRef.current) {
      window.history.pushState({ hmModal: true }, "");
      modalHistoryPushedRef.current = true;
    }

    const handlePopState = () => {
      modalHistoryPushedRef.current = false;
      if (activationSuccess) {
        setActivationSuccess(null);
      } else if (plansModalOpen) {
        if (reviewingPackKind) {
          setReviewingPackKind(null);
        } else {
          setPlansModalOpen(false);
        }
      } else if (stickerModalOpen) {
        setStickerModalOpen(false);
      } else if (qrModalOpen) {
        if (reviewingPackKind) {
          setReviewingPackKind(null);
        } else {
          setQrModalOpen(false);
        }
      } else if (cardTag) {
        setCardTag(null);
      } else if (editingTag) {
        setEditingTag(null);
      } else if (confirmReleaseTag) {
        setConfirmReleaseTag(null);
      } else if (confirmDeleteTag) {
        setConfirmDeleteTag(null);
      } else if (scanOpen) {
        setScanOpen(false);
      } else if (addActionOpen) {
        setAddActionOpen(false);
      } else if (wizardOpen) {
        setWizardOpen(false);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, [
    plansModalOpen,
    reviewingPackKind,
    stickerModalOpen,
    qrModalOpen,
    cardTag,
    editingTag,
    wizardOpen,
    scanOpen,
    addActionOpen,
    confirmReleaseTag,
    confirmDeleteTag,
    activationSuccess,
  ]);

  const fetchShippingQuote = async (rawPin: string, isCancelled?: () => boolean) => {
    const clean = rawPin.trim();
    if (!/^\d{6}$/.test(clean)) {
      setQuoteError("Enter a valid 6-digit Indian pincode.");
      return;
    }
    setQuotingShipping(true);
    setQuoteError(null);
    try {
      const res = await fetch(
        `${API_BASE}/shipping-quote?pincode=${encodeURIComponent(clean)}`
      );
      const data = await res.json().catch(() => ({}));
      if (isCancelled?.()) return;
      if (!res.ok) throw new Error(data.detail || "Could not check pincode.");
      setShipQuote(data);
      const opts = Array.isArray(data?.options) ? data.options : [];
      if (
        deliverySpeed === "express" &&
        !opts.some((o: { speed?: string }) => o.speed === "express")
      ) {
        setDeliverySpeed("standard");
      }
    } catch (e) {
      if (isCancelled?.()) return;
      setQuoteError(e instanceof Error ? e.message : "Shipping check failed.");
      setShipQuote(null);
    } finally {
      if (!isCancelled?.()) setQuotingShipping(false);
    }
  };

  const handleCheckShippingQuote = () => {
    void fetchShippingQuote(shipPincode);
  };

  useEffect(() => {
    if (!stickerModalOpen || stickerStep !== 3) return;
    const clean = shipPincode.trim();
    if (!/^\d{6}$/.test(clean)) return;
    if (shipQuote?.pincode === clean) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetchShippingQuote(clean, () => cancelled);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipPincode, stickerModalOpen, stickerStep]);

  const selectedShippingOption = (() => {
    if (!shipQuote?.deliverable) return null;
    const opts = Array.isArray(shipQuote.options) ? shipQuote.options : [];
    if (opts.length > 0) {
      return opts.find((o) => o.speed === deliverySpeed) || opts[0];
    }
    return {
      speed: "standard" as const,
      label: "Standard Delivery",
      courier: shipQuote.courier || "Standard Courier",
      etaDays: shipQuote.etaDays || "3-5 days",
      shippingFee: shipQuote.shippingFee,
      shippingPaise: shipQuote.shippingPaise ?? shipQuote.shippingFee * 100,
    };
  })();

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        return resolve(true);
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleRazorpayCheckout = async (orderKind: string) => {
    if (!user) return;
    const wasPrivacyActive = Boolean(privacyPlan?.isActive);
    setCheckoutLoadingKind(orderKind);
    setCheckoutError(null);
    setCheckoutMessage(null);
    try {
      const token = await user.getIdToken();
      const body: Record<string, unknown> = { orderKind };
      if (orderKind.startsWith("sticker_")) {
        const phoneDigits = shipPhone.replace(/\D/g, "");
        const phoneTail =
          phoneDigits.length >= 10 ? phoneDigits.slice(-10) : phoneDigits;
        if (!shipName.trim()) {
          throw new Error("Please enter the recipient's full name.");
        }
        if (!/^[6-9]\d{9}$/.test(phoneTail)) {
          throw new Error(
            "Please enter a valid 10-digit Indian WhatsApp / mobile number for delivery updates."
          );
        }
        if (!shipAddress.trim() || !shipCity.trim() || !shipState.trim()) {
          throw new Error("Please enter your complete delivery address, city, and state.");
        }
        if (!/^\d{6}$/.test(shipPincode.trim())) {
          throw new Error("Please enter a valid 6-digit Indian pincode.");
        }
        if (!shipQuote || !shipQuote.deliverable || !selectedShippingOption) {
          throw new Error(
            "Please wait for a serviceable delivery rate for your pincode."
          );
        }
        body.deliverySpeed = selectedShippingOption.speed;
        const effectiveEntries: StickerCartEntry[] =
          stickerCart.length > 0
            ? stickerCart
            : [
                {
                  kind: "single",
                  template:
                    selectedOrderVehicleSize === "bike"
                      ? "shield"
                      : selectedOrderTemplate,
                  size: selectedOrderVehicleSize,
                  qty: selectedOrderQty,
                },
              ];
        if (orderKind === "sticker_custom") {
          body.stickerItems = expandEntriesToStickerItems(effectiveEntries);
          body.cartBreakdown = effectiveEntries;
          if (!privacyPlan?.isActive && cartPrivacyAddon) {
            body.privacyAddonKind = cartPrivacyAddon;
          }
        } else if (selectedOrderTagCode) {
          body.tagCode = selectedOrderTagCode;
        }
        body.stickerTemplate = `${selectedOrderTemplate}_${selectedOrderVehicleSize}`;
        body.recipientName = shipName.trim();
        body.recipientPhone = shipPhone.trim();
        body.addressLine = shipAddress.trim();
        body.city = shipCity.trim();
        body.state = shipState.trim();
        body.pincode = shipPincode.trim();
      }
      const createRes = await fetch(`${API_BASE}/orders/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        throw new Error(createData.detail || "Could not initiate payment.");
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error("Could not load Razorpay checkout SDK.");
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            open: () => void;
            on?: (
              event: string,
              cb: (resp: { error?: { description?: string } }) => void
            ) => void;
          };
        }
      ).Razorpay;

      let paymentSucceeded = false;
      const rzp = new RazorpayCtor({
        key: createData.razorpayKeyId,
        amount: createData.amountPaise,
        currency: createData.currency || "INR",
        name: "Healing Milestones",
        description: createData.label || "Vehicle Safety QR",
        order_id: createData.razorpayOrderId,
        prefill: {
          email: user.email || undefined,
          name: shipName.trim() || user.displayName || undefined,
          contact: shipPhone.trim() || undefined,
        },
        theme: { color: "#D4AF37" },
        modal: {
          ondismiss: () => {
            if (!paymentSucceeded) {
              setCheckoutLoadingKind(null);
            }
          },
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          paymentSucceeded = true;
          try {
            const verifyRes = await fetch(`${API_BASE}/orders/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              setCheckoutError(
                `${verifyData.detail || "Payment verification failed."} Payment Ref: ${resp.razorpay_payment_id} — if money was debited, it will auto-confirm shortly or share this Ref on WhatsApp Support.`
              );
              return;
            }
            setCheckoutMessage(`Payment successful: ${createData.label}`);
            const updatedCalls =
              verifyData?.privacyPlan?.totalCallsRemaining ??
              privacyPlan?.totalCallsRemaining ??
              0;
            const resolvedCallerNum =
              verifyData?.privacyPlan?.maskedCallerNumber ||
              privacyPlan?.maskedCallerNumber ||
              null;
            const resolvedVcardUrl =
              verifyData?.privacyPlan?.callerVcardUrl ||
              privacyPlan?.callerVcardUrl ||
              null;
            if (orderKind.startsWith("sticker_")) {
              const hadAddon = Boolean(
                !wasPrivacyActive && cartPrivacyAddon
              );
              setStickerModalOpen(false);
              setCartPrivacyAddon("");
              setDeliverySpeed("standard");
              setActivationSuccess({
                title: `${createData.label} Ordered!`,
                subtitle: hadAddon
                  ? `Order confirmed & Privacy Shield is active with ${updatedCalls} masked calls! When your waterproof sticker arrives, just scan it with your camera to activate or replace any temporary digital QR in 1 tap.`
                  : "Order confirmed & queued for dispatch! When your waterproof sticker arrives, just scan it with your camera to link it to your vehicle (or replace any temporary digital QR in 1 tap — doesn't use an extra vehicle).",
                showSaveCallerCard: hadAddon && Boolean(resolvedCallerNum),
                callerNumber: resolvedCallerNum,
                callerVcardUrl: resolvedVcardUrl,
              });
            } else if (orderKind.startsWith("qr_topup_")) {
              setQrModalOpen(false);
              setPlansModalOpen(false);
              setReviewingPackKind(null);
              const updatedSlots =
                verifyData?.privacyPlan?.maxQrSlots ??
                privacyPlan?.maxQrSlots ??
                2;
              setActivationSuccess({
                title: `${createData.label} Added!`,
                subtitle: `You now have ${updatedSlots} Vehicle Slots (2 QRs per vehicle, never expires).`,
                showSaveCallerCard: false,
              });
            } else if (orderKind.startsWith("topup_")) {
              setPlansModalOpen(false);
              setReviewingPackKind(null);
              setActivationSuccess({
                title: `${createData.label} Added!`,
                subtitle: `Your Call Wallet now has ${updatedCalls} masked calls remaining (never expires).`,
                showSaveCallerCard: false,
              });
            } else {
              setPlansModalOpen(false);
              setReviewingPackKind(null);
              setActivationSuccess({
                title: `${createData.label} Activated!`,
                subtitle: `Privacy Shield is now automatically active across your vehicles with ${updatedCalls} masked calls in your Call Wallet.`,
                showSaveCallerCard:
                  !wasPrivacyActive && Boolean(resolvedCallerNum),
                callerNumber: resolvedCallerNum,
                callerVcardUrl: resolvedVcardUrl,
              });
            }
            await Promise.all([loadPrivacyPlan(), loadTags()]);
          } catch {
            setCheckoutError(
              `Network error while verifying payment (Ref: ${resp.razorpay_payment_id}). Your order will auto-confirm shortly via Razorpay webhook — refresh in 30 seconds or share this Ref on WhatsApp Support.`
            );
          } finally {
            setCheckoutLoadingKind(null);
          }
        },
      });
      rzp.on?.("payment.failed", (resp) => {
        setCheckoutError(
          resp?.error?.description ||
            "Payment failed or was declined. No order was confirmed — please try again."
        );
        setCheckoutLoadingKind(null);
      });
      rzp.open();
    } catch (e) {
      setCheckoutError(e instanceof Error ? e.message : "Payment failed.");
      setCheckoutLoadingKind(null);
    }
  };

  const verifyAndOpenScannedTag = async (rawInput: string) => {
    const match = rawInput.match(/\/tag\/([A-Za-z0-9_-]+)/i);
    const extracted = (match?.[1] || rawInput.trim())
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase();
    if (!extracted || !extracted.startsWith("HM")) {
      setScanNotFoundCode(null);
      setScanError(
        "Not a valid Healing Milestones sticker code (codes start with HM)."
      );
      return;
    }

    scanPausedRef.current = true;
    setScanError(null);
    setScanNotFoundCode(null);
    setScanVerifyingCode(extracted);

    try {
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(extracted)}`,
        { cache: "no-store" }
      );
      if (res.status === 404) {
        setScanVerifyingCode(null);
        setScanNotFoundCode(extracted);
        setScanCodeInput(extracted);
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        setScanVerifyingCode(null);
        setScanError(
          d?.detail || `Could not verify sticker ${extracted}. Please try again.`
        );
        scanPausedRef.current = false;
        return;
      }

      // Prevent the modal-close history.back() effect from cancelling router.push!
      modalHistoryPushedRef.current = false;
      if (typeof window !== "undefined" && window.history.state?.hmModal) {
        window.history.replaceState(null, "");
      }
      const targetVeh = scanTargetVehicle;
      setScanVerifyingCode(null);
      setScanTargetVehicle(null);
      setScanOpen(false);
      router.push(
        targetVeh
          ? `/tag/${encodeURIComponent(extracted)}?forVehicle=${encodeURIComponent(targetVeh)}`
          : `/tag/${encodeURIComponent(extracted)}`
      );
    } catch {
      setScanVerifyingCode(null);
      setScanError("Network error while checking sticker. Please try again.");
      scanPausedRef.current = false;
    }
  };

  useEffect(() => {
    if (!scanOpen) {
      scanPausedRef.current = false;
      setScanVerifyingCode(null);
      setScanNotFoundCode(null);
      setScanTargetVehicle(null);
      return;
    }
    scanPausedRef.current = false;
    setScanVerifyingCode(null);
    setScanNotFoundCode(null);
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;
    let lastInvalidNoticeAt = 0;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setScanError("Camera not available — enter the sticker code below.");
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (
                src: HTMLVideoElement
              ) => Promise<Array<{ rawValue?: string }>>;
            };
          }
        ).BarcodeDetector;
        if (!BarcodeDetectorCtor) {
          setScanError(
            "Auto-scan isn't supported in this browser — enter the HM code below, or scan directly with your phone's built-in camera app."
          );
          return;
        }
        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          if (!scanPausedRef.current) {
            try {
              const codes = await detector.detect(videoRef.current);
              const raw = codes?.[0]?.rawValue || "";
              if (raw) {
                const match = raw.match(/\/tag\/([A-Za-z0-9_-]+)/i);
                const extracted = (match?.[1] || raw.trim())
                  .replace(/[^A-Za-z0-9]/g, "")
                  .toUpperCase();
                if (extracted.startsWith("HM")) {
                  void verifyAndOpenScannedTag(extracted);
                } else if (Date.now() - lastInvalidNoticeAt > 2500) {
                  lastInvalidNoticeAt = Date.now();
                  setScanError(
                    "That QR is not a Healing Milestones vehicle sticker — scan the QR printed on your sticker."
                  );
                }
              }
            } catch {}
          }
          if (!cancelled) {
            rafId = requestAnimationFrame(tick);
          }
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setScanError(
          "Camera permission denied — enter the sticker code manually below."
        );
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanOpen]);

  const handleSearchVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (cleaned.length < 4) {
      setSearchError("Enter at least 4 characters (e.g. KA01AB1234 or HM...).");
      return;
    }
    setSearching(true);
    setSearchError(null);
    setSearchResult(null);
    try {
      const res = await fetch(
        `${API_BASE}/search?q=${encodeURIComponent(cleaned)}`
      );
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.detail || "Could not search right now.");
      }
      const data = await res.json();
      setSearchResult({ ...data, query: cleaned.toUpperCase() });
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Vehicle search failed."
      );
    } finally {
      setSearching(false);
    }
  };

  const openWizard = () => {
    setNewLabel("");
    setNewWhatsapp("");
    setNewPrivacyMode(true);
    setNewShowIce(true);
    setNewIceName("");
    setNewIcePhone("");
    setWizardStep(1);
    setWizardOpen(true);
  };

  const handleCreate = async () => {
    const normalizedVehicle = normalizeVehicleNumber(newVehicleNumber);
    const phoneDigits = newWhatsapp.replace(/\D/g, "");
    if (!user || !VEHICLE_NUMBER_RE.test(normalizedVehicle) || phoneDigits.length < 10)
      return;
    setCreating(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleNumber: normalizedVehicle,
          vehicleLabel: newLabel.trim() || undefined,
          whatsappNumber: newWhatsapp.trim(),
          showPhone: !newPrivacyMode,
          showIce: newShowIce,
          iceContactName: newIceName.trim() || undefined,
          iceContactPhone: newIcePhone.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Could not create tag.");
      setWizardOpen(false);
      await loadTags();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create tag.");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (tag: OwnerTag, focusIce = false) => {
    setEditingTag(tag);
    setEditError(null);
    setEditVehicleNumber(tag.vehicleNumber || "");
    setEditLabel(tag.vehicleLabel || "");
    setEditWhatsapp(tag.whatsappNumber || "");
    setEditPrivacyMode(!tag.showPhone);
    setEditShowIce(focusIce ? true : Boolean(tag.showIce));
    setEditIceName(tag.iceContactName || "");
    setEditIcePhone(tag.iceContactPhone || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingTag) return;
    const normalizedVehicle = normalizeVehicleNumber(editVehicleNumber);
    if (!VEHICLE_NUMBER_RE.test(normalizedVehicle)) {
      setEditError(
        "Enter a valid vehicle number (e.g. KA01AB1234 or 22BH1234AA)."
      );
      return;
    }
    const phoneDigits = editWhatsapp.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      setEditError("Enter a valid 10-digit WhatsApp / phone number.");
      return;
    }
    if (editShowIce && !editIceName.trim()) {
      setEditError(
        "Please enter an emergency contact name (or turn off Emergency Contact)."
      );
      return;
    }
    if (editShowIce && editIcePhone.replace(/\D/g, "").length < 10) {
      setEditError(
        "Please enter a valid 10-digit emergency phone number (or turn off Emergency Contact)."
      );
      return;
    }
    if (editShowIce && arePhoneNumbersSame(editWhatsapp, editIcePhone)) {
      setEditError(
        "Emergency (ICE) contact number cannot be the same as your vehicle contact number. Please use a family member or friend's number."
      );
      return;
    }
    const existingForVehicleCount = tags.filter(
      (t) =>
        t.tagCode !== editingTag.tagCode &&
        (t.vehicleNumber || "").toUpperCase() === normalizedVehicle
    ).length;
    if (existingForVehicleCount >= 2) {
      setEditError(
        `${normalizedVehicle} already has 2 QR tags (max 2 per vehicle). Unlink 1 tag first.`
      );
      return;
    }
    const isReassign = !editingTag.vehicleNumber;
    setSavingEdit(true);
    setEditError(null);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(editingTag.tagCode)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            vehicleNumber: normalizedVehicle,
            vehicleLabel: editLabel.trim(),
            whatsappNumber: editWhatsapp.trim(),
            showPhone: !editPrivacyMode,
            showIce: editShowIce,
            iceContactName: editIceName.trim(),
            iceContactPhone: editIcePhone.trim(),
            ...(isReassign ? { isActive: true } : {}),
          }),
        }
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.detail || "Failed to save changes.");
      }
      setEditingTag(null);
      await loadTags();
    } catch (e) {
      setEditError(e instanceof Error ? e.message : "Could not update tag.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggle = async (tagCode: string, patch: Partial<OwnerTag>) => {
    if (!user) return;
    if (patch.showPhone === false && !privacyPlan?.isActive) {
      setCheckoutError(null);
      setCheckoutMessage(null);
      setActivationSuccess(null);
      setPlansModalTab("plans");
      setPlansModalOpen(true);
      return;
    }
    const previousTags = tags;
    setTags((prev) =>
      prev.map((t) => (t.tagCode === tagCode ? { ...t, ...patch } : t))
    );
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/${encodeURIComponent(tagCode)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 402) {
        setTags(previousTags);
        setPlansModalTab("plans");
        setPlansModalOpen(true);
        return;
      }
      if (!res.ok) {
        setTags(previousTags);
        return;
      }
      const data = await res.json().catch(() => null);
      if (data?.tag) {
        setTags((prev) =>
          prev.map((t) => (t.tagCode === tagCode ? data.tag : t))
        );
      }
    } catch {
      setTags(previousTags);
    }
  };

  const handleRelease = async (tagCode: string) => {
    if (!user) return;
    setReleasingTag(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/release`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error("Failed to release sticker.");
      setConfirmReleaseTag(null);
      await loadTags();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not release sticker.");
    } finally {
      setReleasingTag(false);
    }
  };

  const handleDeleteUnassigned = async (tagCode: string) => {
    if (!user) return;
    setDeletingTag(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(tagCode)}/discard`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.detail || "Failed to delete sticker.");
      }
      setConfirmDeleteTag(null);
      await loadTags();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete sticker.");
    } finally {
      setDeletingTag(false);
    }
  };

  const renderPrintableCardDataUrl = async (
    tag: OwnerTag,
    theme: "dark" | "light" | "shield",
    vehicleSize: "car" | "bike" = "car"
  ): Promise<string> => {
    return renderStickerCardDataUrl({
      tagCode: tag.tagCode,
      qrUrl: `https://healingmilestones.in/tag/${tag.tagCode}`,
      theme,
      vehicleSize,
    });
  };

  useEffect(() => {
    if (!stickerModalOpen) return;
    let active = true;
    renderStickerCardDataUrl({
      tagCode: "HMXXXXXXXX",
      qrUrl: "https://healingmilestones.in/tag/HMXXXXXXXX",
      theme: selectedOrderTemplate,
      vehicleSize: selectedOrderVehicleSize,
    }).then((dataUrl) => {
      if (active) setOrderPreviewUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [
    stickerModalOpen,
    selectedOrderTemplate,
    selectedOrderVehicleSize,
  ]);

  useEffect(() => {
    if (!stickerModalOpen) return;
    let active = true;
    if (!comboClassicPreviewUrl) {
      renderStickerCardDataUrl({
        tagCode: "HMXXXXXXXX",
        qrUrl: "https://healingmilestones.in/tag/HMXXXXXXXX",
        theme: "dark",
        vehicleSize: "car",
      }).then((dataUrl) => {
        if (active) setComboClassicPreviewUrl(dataUrl);
      });
    }
    if (!comboShieldPreviewUrl) {
      renderStickerCardDataUrl({
        tagCode: "HMXXXXXXXX",
        qrUrl: "https://healingmilestones.in/tag/HMXXXXXXXX",
        theme: "shield",
        vehicleSize: "bike",
      }).then((dataUrl) => {
        if (active) setComboShieldPreviewUrl(dataUrl);
      });
    }
    return () => {
      active = false;
    };
  }, [stickerModalOpen, comboClassicPreviewUrl, comboShieldPreviewUrl]);

  useEffect(() => {
    if (!cardTag) {
      setCardPreviewUrl(null);
      return;
    }
    let active = true;
    renderPrintableCardDataUrl(cardTag, cardTheme, cardVehicleSize).then(
      (dataUrl) => {
        if (active) setCardPreviewUrl(dataUrl);
      }
    );
    return () => {
      active = false;
    };
  }, [cardTag, cardTheme, cardVehicleSize]);

  const handleOpenCardModal = (tag: OwnerTag) => {
    setCardTag(tag);
  };

  const handleDownloadCardFile = () => {
    if (!cardTag || !cardPreviewUrl) return;
    const link = document.createElement("a");
    link.download = `healing-milestones-${cardTag.tagCode}-${cardTheme}.png`;
    link.href = cardPreviewUrl;
    link.click();
  };

  const isFirstTimeUser = Boolean(user && tagsLoaded && tags.length === 0);
  const recentStickerOrder = (privacyPlan?.orders || []).find((o) => {
    const isSticker =
      o.orderKind?.startsWith("sticker_") ||
      (o.category || "").toLowerCase() === "physical" ||
      (o.category || "").toLowerCase() === "sticker";
    const pay = (o.paymentStatus || "").toLowerCase();
    const ful = (o.fulfillmentStatus || "").toLowerCase();
    return isSticker && pay !== "failed" && ful !== "cancelled";
  });

  return (
    <AwarenessShell>
      <div className="mx-auto max-w-4xl px-3.5 py-5 sm:px-8 sm:py-7">
        {/* Header (shown for returning users & pre-login; first-time users get a single centered card with zero duplicate header) */}
        {!isFirstTimeUser && (
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <p className="gold-gradient-text w-fit text-[11px] font-bold tracking-widest uppercase">
              Vehicle Safety &amp; Driver Alert
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              My Vehicle <span className="gold-gradient-text">QR Tags</span>
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Manage your vehicle tags, privacy &amp; windshield cards.
            </p>
          </div>

          {user && tagsLoaded && tags.length > 0 && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setSearchPanelOpen((prev) => !prev)}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-bold transition ${
                  searchPanelOpen
                    ? "border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F5DC84]"
                    : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                <Search className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Alert Car</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCheckoutError(null);
                  setCheckoutMessage(null);
                  setAddActionOpen(true);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] sm:flex-initial sm:px-5"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Add Vehicle / Sticker</span>
              </button>
            </div>
          )}
        </div>
        )}

        {/* COLLAPSIBLE QUICK-ACTION HUB: Alert Another Parked Vehicle (Hidden by default so new users don't search their own car!) */}
        {searchPanelOpen && (
          <div className="mt-5 rounded-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-900/85 p-4 sm:p-5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-zinc-300">
                Alert someone else&apos;s parked vehicle (by plate or QR)
              </p>
              <button
                type="button"
                onClick={() => setSearchPanelOpen(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Close vehicle search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form
                onSubmit={handleSearchVehicle}
                className="flex flex-1 items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchError(null);
                      setSearchQuery(e.target.value.toUpperCase());
                    }}
                    placeholder="Enter parked car plate (e.g. KA01AB1234) or HM code"
                    className="w-full rounded-full border border-zinc-800 bg-zinc-950 py-2.5 pr-4 pl-10 text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                >
                  {searching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  <span>Find</span>
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setScanError(null);
                  setScanCodeInput("");
                  setScanOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2.5 text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20"
              >
                <QrCode className="h-4 w-4" />
                <span>Scan QR</span>
              </button>
            </div>

            {searchError && (
              <p className="mt-2.5 text-xs text-amber-300">{searchError}</p>
            )}

            {searchResult && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 px-4 py-3 text-xs">
                {searchResult.found && searchResult.tagCode ? (
                  <>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">
                          {searchResult.vehicleLabel}
                        </span>
                        <span className="rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                          Privacy Protected
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Registered on Healing Milestones &bull; Owner contact stays private
                      </p>
                    </div>
                    <Link
                      href={`/tag/${searchResult.tagCode}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                    >
                      <span>Alert Driver</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                ) : (
                  <p className="text-zinc-400">
                    No active vehicle tag found for{" "}
                    <strong className="text-white">{searchResult.query}</strong>.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {authLoading || (user && !tagsLoaded) ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
          </div>
        ) : !user ? (
          <div className="mt-6 space-y-4">
            <div className="overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.28)] bg-gradient-to-b from-zinc-900/90 to-zinc-950 p-6 text-center sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D4AF37]/15 ring-1 ring-[#D4AF37]/35">
                <ShieldCheck className="h-8 w-8 text-[#D4AF37]" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-white sm:text-2xl">
                Smart <span className="gold-gradient-text">QR Sticker</span> for Your Car &amp; Bike
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
                Wrong parking? Lights left on? Emergency? Anyone scans your QR to
                alert you — without needing any app.
              </p>

              {/* 3-Step Mini Explainer before Sign-In */}
              <div className="mx-auto mt-5 grid max-w-2xl grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                {[
                  {
                    n: "1",
                    title: "Register Free (30s)",
                    desc: "Create your vehicle QR or scan a sticker you already hold.",
                  },
                  {
                    n: "2",
                    title: "Stick on Windshield",
                    desc: "Download & print free at home, or order a vinyl sticker from us.",
                  },
                  {
                    n: "3",
                    title: "Optional Privacy (₹99)",
                    desc: "Free shows your #. Add Privacy Shield once to hide # forever.",
                  },
                ].map((s) => (
                  <div
                    key={s.n}
                    className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[11px] font-black text-zinc-950">
                        {s.n}
                      </span>
                      <p className="text-xs font-extrabold text-white">
                        {s.title}
                      </p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-zinc-400">
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => loginWithGoogle()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3.5 text-sm font-extrabold text-zinc-950 shadow-[0_8px_24px_rgba(212,175,55,0.25)] transition hover:bg-[#e8c755] sm:w-auto"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign in with Google to Start</span>
                </button>
                {PHONE_OTP_SIGN_IN_ENABLED && (
                  <button
                    type="button"
                    onClick={() => openPhoneOtp()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-zinc-900/90 px-6 py-3.5 text-sm font-bold text-[#F5DC84] transition hover:border-[#D4AF37] hover:bg-zinc-800 sm:w-auto"
                  >
                    <Phone className="h-4 w-4" />
                    <span>Sign in with Phone OTP</span>
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-[11px] text-zinc-500">
                Free for up to 2 vehicles &bull; No subscription ever
              </p>
              <TagCallHelpLine className="mt-4 border-t border-white/[0.06] pt-3.5" />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-400">
              <button
                type="button"
                onClick={() => setSearchPanelOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 font-semibold text-zinc-300 transition hover:border-[#D4AF37]/40 hover:text-white"
              >
                <Search className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Need to alert someone else&apos;s parked car?</span>
              </button>
            </div>
          </div>
        ) : tags.length === 0 ? (
          /* =============================================================
             ULTRA-MINIMAL FIRST-TIME WELCOME CARD (0 Vehicles — Option B)
             Zero decision paralysis: 1 clean question, 2 unmistakable buttons!
             ============================================================= */
          <div className="mx-auto mt-6 max-w-lg space-y-4">
            {checkoutMessage && (
              <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                {checkoutMessage}
              </p>
            )}
            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            {/* If user already ordered physical stickers before registering a vehicle */}
            {recentStickerOrder &&
              !dismissedOrderIds.includes(recentStickerOrder.id) && (
              <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/12 via-emerald-500/5 to-zinc-950 p-4 pr-10 sm:pr-4">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <Truck className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-emerald-200">
                      Sticker Order Confirmed ({formatOrderBannerTitle(recentStickerOrder.label)})
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300">
                      Received your sticker? Scan its QR below to activate your
                      vehicle in 30 seconds.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setScanTargetVehicle(null);
                      setScanError(null);
                      setScanCodeInput("");
                      setScanOpen(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-emerald-300"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Scan Sticker</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss order banner"
                    onClick={() => dismissOrderBanner(recentStickerOrder.id)}
                    className="absolute top-3 right-3 rounded-full p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white sm:static"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Single Focused Welcome Card (2 Mutually Exclusive Choices) */}
            <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-b from-zinc-900/95 via-zinc-950 to-zinc-950 p-6 text-center shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D4AF37]/15 ring-1 ring-[#D4AF37]/35">
                <Car className="h-7 w-7 text-[#F5DC84]" />
              </div>

              <p className="gold-gradient-text mx-auto mt-4 w-fit text-[10.5px] font-bold tracking-widest uppercase">
                Vehicle Safety &amp; Driver Alert
              </p>
              <h1 className="mt-1.5 text-2xl font-black text-white sm:text-3xl">
                Let&apos;s protect your <span className="gold-gradient-text">first vehicle</span>
              </h1>
              <p className="mt-1.5 text-xs text-zinc-400 sm:text-sm">
                Takes 30 seconds &bull; Free to set up
              </p>

              <div className="mt-6 space-y-3">
                <Link
                  href="/tag/new"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] px-6 py-3.5 text-sm font-black text-zinc-950 shadow-[0_8px_28px_rgba(212,175,55,0.28)] transition hover:brightness-110"
                >
                  <Plus className="h-4.5 w-4.5" />
                  <span>Add My Car / Bike</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setScanError(null);
                    setScanCodeInput("");
                    setScanOpen(true);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/85 px-6 py-3.5 text-sm font-bold text-zinc-100 transition hover:border-[#D4AF37]/50 hover:bg-zinc-900"
                >
                  <QrCode className="h-4 w-4 text-emerald-400" />
                  <span>I Already Have a Sticker (Scan QR)</span>
                </button>
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">
                After setup, print free at home or order a waterproof vinyl
                sticker from us.
              </p>
              <TagCallHelpLine className="mt-4 border-t border-white/[0.06] pt-3.5" />
            </div>

            {/* Quiet 1-Line Secondary Links */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-[11.5px] font-semibold text-zinc-400">
              <button
                type="button"
                onClick={openOrderStickerFlow}
                className="text-[#F5DC84] underline-offset-4 hover:underline"
              >
                Order Car &amp; Bike QR Stickers
              </button>
              <span className="text-zinc-700">&bull;</span>
              <button
                type="button"
                onClick={() => setSearchPanelOpen(true)}
                className="hover:text-white"
              >
                Alert another car
              </button>
              <span className="text-zinc-700">&bull;</span>
              <button
                type="button"
                onClick={() => {
                  setHistoryInitialTab("purchases");
                  setHistoryModalOpen(true);
                }}
                className="hover:text-white"
              >
                Orders &amp; History
              </button>
              <span className="text-zinc-700">&bull;</span>
              <Link href="/help" className="hover:text-white">
                Help
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Active Physical Sticker Order Banner (Dismissible!) */}
            {recentStickerOrder &&
              !dismissedOrderIds.includes(recentStickerOrder.id) && (
              <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/12 via-emerald-500/5 to-zinc-950 px-4 py-3 pr-10 sm:pr-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-emerald-200">
                      Physical Sticker Ordered ({formatOrderBannerTitle(recentStickerOrder.label)})
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-300">
                      Received it? Scan the sticker to attach it to your vehicle
                      (keep both QRs or replace your temporary digital QR in 1
                      tap).
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setScanTargetVehicle(null);
                      setScanError(null);
                      setScanCodeInput("");
                      setScanOpen(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-emerald-300"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Scan to Link Sticker</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss order banner"
                    onClick={() => dismissOrderBanner(recentStickerOrder.id)}
                    className="absolute top-2.5 right-2.5 rounded-full p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white sm:static"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Privacy Shield & Vehicles Summary Bar */}
            <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-gradient-to-b from-zinc-900/95 via-zinc-950/95 to-zinc-950 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
              {/* Row 1: Plan Identity + Clear Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-gradient-to-r from-[#D4AF37]/[0.12] via-[#D4AF37]/[0.04] to-transparent px-4 py-3.5 sm:px-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                      privacyPlan?.isActive
                        ? "bg-gradient-to-r from-[#D4AF37] via-[#F3D878] to-[#C89B2B] text-zinc-950 shadow-[0_0_14px_rgba(212,175,55,0.28)]"
                        : "border border-zinc-700 bg-zinc-900 text-zinc-200"
                    }`}
                  >
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        privacyPlan?.isActive
                          ? "text-zinc-950"
                          : "text-[#D4AF37]"
                      }`}
                    />
                    {privacyPlan?.isActive
                      ? privacyPlan.planType === "privacy_pro"
                        ? "Shield Ultra"
                        : privacyPlan.planType === "privacy_plus"
                          ? "Shield Pro"
                          : privacyPlan.planType === "privacy_starter"
                            ? "Shield Plus"
                            : "Privacy Shield"
                      : "Free Mode"}
                  </span>
                  {privacyPlan?.isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300/90">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                      Phone Hidden &bull; Lifetime Privacy
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-400">
                      Real phone # visible on scan
                    </span>
                  )}
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setCheckoutMessage(null);
                      setActivationSuccess(null);
                      setPlansModalTab(
                        privacyPlan?.isActive &&
                          privacyPlan.planType === "privacy_pro"
                          ? "topups"
                          : "plans"
                      );
                      setPlansModalOpen(true);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition sm:py-1.5 ${
                      privacyPlan?.isActive
                        ? "bg-[#D4AF37]/15 text-[#F5DC84] ring-1 ring-[#D4AF37]/40 hover:bg-[#D4AF37]/25"
                        : "bg-gradient-to-r from-[#D4AF37] via-[#ECC95E] to-[#C89B2B] text-zinc-950 shadow-sm hover:brightness-110"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {!privacyPlan?.isActive
                        ? "Hide Number (₹99)"
                        : privacyPlan.planType === "privacy_pro"
                          ? "Top-Up Calls"
                          : "Upgrade Shield"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openOrderStickerFlow}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-zinc-100 ring-1 ring-white/12 transition hover:bg-white/[0.10] hover:ring-[#D4AF37]/40 sm:py-1.5"
                  >
                    <Package className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Order Sticker</span>
                  </button>

                  <span
                    aria-hidden="true"
                    className="mx-0.5 hidden h-4 w-px bg-white/10 sm:inline-block"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setHistoryInitialTab("purchases");
                      setHistoryModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white sm:border-0 sm:bg-transparent sm:py-1.5"
                  >
                    <History className="h-3.5 w-3.5 text-[#D4AF37]/90" />
                    <span>History</span>
                    {(privacyPlan?.orders?.length ?? 0) > 0 && (
                      <span className="rounded-full bg-[#D4AF37]/20 px-1.5 py-0.2 text-[10px] font-extrabold text-[#F5DC84]">
                        {privacyPlan?.orders?.length}
                      </span>
                    )}
                  </button>
                  <Link
                    href="/help"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white sm:border-0 sm:bg-transparent sm:py-1.5"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-[#D4AF37]/90" />
                    <span>Help</span>
                  </Link>
                </div>
              </div>

              <div className="space-y-3 p-4 sm:p-5">
                {/* Row 2: Unified 2-Column Stat Strip (De-jargoned!) */}
                {(() => {
                  const usedVehicles =
                    privacyPlan?.usedQrSlots ??
                    new Set(tags.map((t) => t.vehicleNumber || t.tagCode)).size;
                  const maxVehicles = privacyPlan?.maxQrSlots ?? 2;
                  const freeLeft = maxVehicles - usedVehicles;
                  return (
                    <div className="grid grid-cols-1 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-white/[0.025] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                            Private Masked Calls
                          </p>
                          {privacyPlan?.isActive ? (
                            <>
                              <div className="mt-1 flex items-baseline gap-1.5">
                                <span className="text-2xl font-black leading-none tracking-tight text-[#F5DC84]">
                                  {privacyPlan.totalCallsRemaining}
                                </span>
                                <span className="text-xs font-medium text-zinc-400">
                                  left
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-zinc-500">
                                Unanswered = ₹0 &bull; Never expires
                              </p>
                            </>
                          ) : (
                            <>
                              <div className="mt-1 flex items-baseline gap-1.5">
                                <span className="text-base font-bold text-zinc-300">
                                  Off
                                </span>
                                <span className="text-xs text-zinc-500">
                                  Phone # shown on scan
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-zinc-500">
                                Hide # forever with Privacy Shield (₹99 once)
                              </p>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutError(null);
                            setCheckoutMessage(null);
                            setActivationSuccess(null);
                            setPlansModalTab(
                              privacyPlan?.isActive ? "topups" : "plans"
                            );
                            setPlansModalOpen(true);
                          }}
                          className="shrink-0 rounded-full bg-[#D4AF37]/12 px-3 py-1.5 text-[11px] font-bold text-[#F5DC84] ring-1 ring-[#D4AF37]/30 transition hover:bg-[#D4AF37]/22"
                        >
                          {privacyPlan?.isActive ? "+ Top Up" : "Hide #"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                            Vehicles Protected
                          </p>
                          <div className="mt-1 flex items-baseline gap-1.5">
                            <span className="text-2xl font-black leading-none tracking-tight text-white">
                              {usedVehicles}
                            </span>
                            <span className="text-sm font-bold text-zinc-400">
                              of {maxVehicles}
                            </span>
                            <span className="hidden text-[11px] text-zinc-500 sm:inline">
                              &bull; 2 stickers each
                            </span>
                          </div>
                          {freeLeft > 0 ? (
                            <Link
                              href="/tag/new"
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37] transition hover:text-[#F5DC84]"
                            >
                              <span>
                                Room for {freeLeft} more{" "}
                                {freeLeft === 1 ? "vehicle" : "vehicles"} &mdash;
                                Add now
                              </span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <p className="mt-1 text-[11px] text-zinc-500">
                              Limit reached &bull; Add more family vehicles anytime
                            </p>
                          )}
                        </div>
                        {freeLeft <= 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutError(null);
                              setCheckoutMessage(null);
                              setQrModalOpen(true);
                            }}
                            className="shrink-0 rounded-full bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold text-[#F5DC84] ring-1 ring-[#D4AF37]/35 transition hover:bg-[#D4AF37]/15"
                          >
                            + Add More
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Safe Caller ID Contact Card (only when Privacy Shield is active) */}
                {privacyPlan?.isActive && privacyPlan?.maskedCallerNumber && (
                  <SafeCallerContactCard
                    callerNumber={privacyPlan.maskedCallerNumber}
                    vcardUrl={privacyPlan.callerVcardUrl}
                  />
                )}

                {/* Low Masked Calls Warning Banner (< 2 calls or < 1 call per vehicle) */}
                {(() => {
                  if (!privacyPlan?.isActive) return null;
                  const vehicleCount = new Set(
                    tags
                      .filter((t) => t.vehicleNumber)
                      .map((t) => t.vehicleNumber)
                  ).size;
                  const callsLeft = privacyPlan.totalCallsRemaining ?? 0;
                  const threshold = Math.max(2, vehicleCount);
                  if (callsLeft >= threshold) return null;
                  const isZero = callsLeft === 0;
                  return (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-xs ${
                        isZero
                          ? "border-red-500/45 bg-red-500/12 text-red-200"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-200"
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <AlertTriangle
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isZero ? "text-red-400" : "text-amber-400"
                          }`}
                        />
                        <p className="leading-snug">
                          <strong className="font-extrabold">
                            {isZero
                              ? "0 masked calls left."
                              : `Low masked calls (${callsLeft} left${
                                  vehicleCount > 1
                                    ? ` across ${vehicleCount} vehicles`
                                    : ""
                                }).`}
                          </strong>{" "}
                          {isZero
                            ? "Masked driver & emergency (ICE) calls won't connect until you top up."
                            : "Keep at least 2 masked calls (or 1 per vehicle) so masked driver & ICE calls stay active."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutError(null);
                          setCheckoutMessage(null);
                          setActivationSuccess(null);
                          setPlansModalTab("topups");
                          setPlansModalOpen(true);
                        }}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition ${
                          isZero
                            ? "bg-red-500 text-white hover:bg-red-400"
                            : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                        }`}
                      >
                        Top Up Calls
                      </button>
                    </div>
                  );
                })()}
              </div>

            </div>

            {checkoutMessage && (
              <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                {checkoutMessage}
              </p>
            )}

            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#D4AF37]" />
              </div>
            ) : tags.length === 0 ? (
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-10 text-center">
                <Car className="mx-auto h-12 w-12 text-[#D4AF37]/80" />
                <h2 className="mt-4 text-lg font-extrabold text-white">
                  No Vehicle Tags Yet
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
                  Create your first QR tag in 3 quick steps. You can add
                  multiple cars or bikes anytime.
                </p>
                <Link
                  href="/tag/new"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Generate Your First Tag</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {(() => {
                  const assignedTags = tags.filter(
                    (t) => t.isAssigned !== false && Boolean(t.vehicleNumber)
                  );
                  const unassignedTags = tags.filter(
                    (t) => t.isAssigned === false || !t.vehicleNumber
                  );
                  const allAlerts = assignedTags
                    .flatMap((t) =>
                      (t.alerts || []).map((a) => ({
                        ...a,
                        tagCode: t.tagCode,
                        vehicleTitle: t.vehicleNumber || t.vehicleLabel,
                      }))
                    )
                    .sort((a, b) =>
                      (b.createdAt || "").localeCompare(a.createdAt || "")
                    );
                  return (
                    <>
                      {/* 3-Tab Switcher */}
                      <div className="flex flex-nowrap gap-2 overflow-x-auto border-b border-zinc-800 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                        <button
                          type="button"
                          onClick={() => setActiveTab("vehicles")}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition sm:px-4 ${
                            activeTab === "vehicles"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "border border-zinc-800 bg-zinc-900/75 text-zinc-400 hover:text-white"
                          }`}
                        >
                          My Vehicles (
                          {
                            new Set(
                              assignedTags.map((t) =>
                                (t.vehicleNumber || t.tagCode).toUpperCase()
                              )
                            ).size
                          }
                          )
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("alerts")}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition sm:px-4 ${
                            activeTab === "alerts"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "border border-zinc-800 bg-zinc-900/75 text-zinc-400 hover:text-white"
                          }`}
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Alerts Inbox ({allAlerts.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("unassigned")}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition sm:px-4 ${
                            activeTab === "unassigned"
                              ? "bg-[#D4AF37] text-zinc-950"
                              : "border border-zinc-800 bg-zinc-900/75 text-zinc-400 hover:text-white"
                          }`}
                        >
                          Unassigned Stickers ({unassignedTags.length})
                        </button>
                      </div>

                      {activeTab === "vehicles" && (
                        assignedTags.length > 0 ? (
                        <div className="space-y-6">
                          {assignedTags
                            .reduce<
                              {
                                key: string;
                                primary: OwnerTag;
                                qrs: OwnerTag[];
                              }[]
                            >((groups, t) => {
                              const k = (
                                t.vehicleNumber || t.tagCode
                              ).toUpperCase();
                              const found = groups.find((g) => g.key === k);
                              if (found) {
                                found.qrs.push(t);
                              } else {
                                groups.push({ key: k, primary: t, qrs: [t] });
                              }
                              return groups;
                            }, [])
                            .map((group, groupIdx) => {
                              const tag = group.primary;
                              const accent =
                                VEHICLE_CARD_ACCENTS[
                                  groupIdx % VEHICLE_CARD_ACCENTS.length
                                ];
                              const allAlerts = group.qrs
                                .flatMap((q) => q.alerts || [])
                                .sort(
                                  (a, b) =>
                                    new Date(b.createdAt || 0).getTime() -
                                    new Date(a.createdAt || 0).getTime()
                                );
                              return (
                                <div
                                  key={group.key}
                                  className={`overflow-hidden rounded-2xl border border-zinc-700/80 border-l-[3px] ${accent.leftBorder} bg-zinc-900/85 shadow-[0_10px_28px_rgba(0,0,0,0.45)]`}
                                >
                                  {/* Shaded Vehicle Header Band */}
                                  <div
                                    className={`flex flex-col gap-3 border-b border-zinc-800/90 bg-gradient-to-r ${accent.headerBg} px-4 py-3.5 sm:px-5 sm:py-4`}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div
                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${accent.iconWrap}`}
                                      >
                                        <Car className="h-4 w-4" />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <h3 className="text-base font-extrabold text-white sm:text-lg">
                                            {tag.vehicleLabel ||
                                              formatIndianPlate(
                                                tag.vehicleNumber
                                              ) ||
                                              tag.tagCode}
                                          </h3>
                                          <span
                                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                              group.qrs.length >= 2
                                                ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                                                : "bg-zinc-800/90 text-zinc-300"
                                            }`}
                                          >
                                            {group.qrs.length}/2 QRs
                                          </span>
                                        </div>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                          {tag.vehicleNumber && (
                                            <span className="inline-flex items-center overflow-hidden rounded-md border border-zinc-700/90 bg-zinc-950 shadow-inner">
                                              <span className="border-r border-zinc-700/80 bg-sky-500/20 px-1.5 py-0.5 text-[8px] font-black tracking-tight text-sky-300">
                                                IND
                                              </span>
                                              <span className="px-2 py-0.5 font-mono text-[11px] font-black tracking-wider text-white">
                                                {formatIndianPlate(
                                                  tag.vehicleNumber
                                                )}
                                              </span>
                                            </span>
                                          )}
                                          {tag.whatsappNumber && (
                                            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                                              <Phone className="h-3 w-3 text-zinc-500" />
                                              <span>{tag.whatsappNumber}</span>
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex w-full flex-wrap items-center justify-start gap-1.5 sm:justify-end sm:gap-2.5">
                                      <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1">
                                        <span
                                          className={`text-[11px] font-bold ${
                                            !tag.showPhone
                                              ? "text-[#D4AF37]"
                                              : "text-zinc-400"
                                          }`}
                                        >
                                          Privacy Shield{" "}
                                          {!tag.showPhone ? "ON" : "OFF"}
                                        </span>
                                        <button
                                          type="button"
                                          role="switch"
                                          aria-checked={!tag.showPhone}
                                          onClick={() => {
                                            const nextShow = !tag.showPhone;
                                            group.qrs.forEach((q) =>
                                              handleToggle(q.tagCode, {
                                                showPhone: nextShow,
                                              })
                                            );
                                          }}
                                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
                                            !tag.showPhone
                                              ? "bg-[#D4AF37]"
                                              : "bg-zinc-700"
                                          }`}
                                        >
                                          <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                                              !tag.showPhone
                                                ? "translate-x-[18px]"
                                                : "translate-x-[3px]"
                                            }`}
                                          />
                                        </button>
                                      </div>

                                      <div
                                        className={`flex items-center gap-2 rounded-full border px-3 py-1 ${
                                          tag.dndActive
                                            ? "border-indigo-400/50 bg-indigo-500/15"
                                            : "border-zinc-800 bg-zinc-950/70"
                                        }`}
                                      >
                                        <Moon
                                          className={`h-3 w-3 ${
                                            tag.dndActive
                                              ? "text-indigo-300"
                                              : "text-zinc-400"
                                          }`}
                                        />
                                        <span
                                          className={`text-[11px] font-bold ${
                                            tag.dndActive
                                              ? "text-indigo-200"
                                              : "text-zinc-400"
                                          }`}
                                        >
                                          {tag.dndActive
                                            ? `DND • until ${formatDndUntil(tag.dndUntil)}`
                                            : "DND"}
                                        </span>
                                        <button
                                          type="button"
                                          role="switch"
                                          aria-checked={Boolean(tag.dndActive)}
                                          disabled={savingDnd}
                                          onClick={() => {
                                            if (tag.dndActive) {
                                              handleSetVehicleDnd(
                                                {
                                                  vehicleNumber:
                                                    tag.vehicleNumber,
                                                  tagCode: tag.tagCode,
                                                },
                                                0
                                              );
                                            } else {
                                              setDndMinutes(30);
                                              setDndModalVehicle({
                                                vehicleNumber:
                                                  tag.vehicleNumber,
                                                tagCode: tag.tagCode,
                                                label:
                                                  tag.vehicleLabel ||
                                                  tag.vehicleNumber ||
                                                  tag.tagCode,
                                              });
                                            }
                                          }}
                                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 disabled:opacity-50 ${
                                            tag.dndActive
                                              ? "bg-indigo-400"
                                              : "bg-zinc-700"
                                          }`}
                                        >
                                          <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                                              tag.dndActive
                                                ? "translate-x-[18px]"
                                                : "translate-x-[3px]"
                                            }`}
                                          />
                                        </button>
                                      </div>

                                      <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1">
                                        <span
                                          className={`text-[11px] font-bold ${
                                            tag.isActive
                                              ? "text-emerald-400"
                                              : "text-zinc-400"
                                          }`}
                                        >
                                          {tag.isActive ? "Active" : "Paused"}
                                        </span>
                                        <button
                                          type="button"
                                          role="switch"
                                          aria-checked={Boolean(tag.isActive)}
                                          title={
                                            tag.isActive
                                              ? "Tag is active — click to pause all scans"
                                              : "Tag is paused — click to resume"
                                          }
                                          onClick={() => {
                                            const nextActive = !tag.isActive;
                                            group.qrs.forEach((q) =>
                                              handleToggle(q.tagCode, {
                                                isActive: nextActive,
                                              })
                                            );
                                          }}
                                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${
                                            tag.isActive
                                              ? "bg-emerald-500/85"
                                              : "bg-zinc-700"
                                          }`}
                                        >
                                          <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                                              tag.isActive
                                                ? "translate-x-[18px]"
                                                : "translate-x-[3px]"
                                            }`}
                                          />
                                        </button>
                                      </div>

                                      {(!tag.showIce || !tag.iceContactPhone) && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openEditModal(tag, true)
                                          }
                                          className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/20"
                                        >
                                          <HeartPulse className="h-3 w-3" />
                                          <span>+ Add ICE</span>
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => openEditModal(tag)}
                                        className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-white hover:border-[#D4AF37]/60"
                                      >
                                        <Pencil className="h-3 w-3 text-[#D4AF37]" />
                                        <span>Edit</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Card Body: Linked QR Stickers + Collapsible Alerts */}
                                  <div className="p-4 sm:p-5">
                                  {/* Linked QR Stickers (up to 2 per vehicle) */}
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {group.qrs.map((qrItem, idx) => {
                                      const scanUrl = `https://healingmilestones.in/tag/${qrItem.tagCode}`;
                                      return (
                                        <div
                                          key={qrItem.tagCode}
                                          className="flex items-center gap-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/75 p-2.5 sm:gap-3.5 sm:p-3"
                                        >
                                          <div className="flex shrink-0 flex-col items-center rounded-xl bg-white p-2">
                                            <QRCode value={scanUrl} size={64} />
                                          </div>
                                          <div className="min-w-0 flex-1 space-y-2">
                                            <span className="block font-mono text-xs font-extrabold text-[#D4AF37]">
                                              QR {idx + 1}: {qrItem.tagCode}
                                            </span>
                                            <div className="flex flex-wrap gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleOpenCardModal(qrItem)
                                                }
                                                className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/25 sm:px-2.5"
                                              >
                                                <Download className="h-3 w-3" />
                                                <span>Print</span>
                                              </button>
                                              <Link
                                                href={`/tag/${qrItem.tagCode}`}
                                                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:text-white sm:px-2.5"
                                              >
                                                <ExternalLink className="h-3 w-3" />
                                                <span>Preview</span>
                                              </Link>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setConfirmReleaseTag(qrItem)
                                                }
                                                className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-400 hover:border-amber-500/40 hover:text-amber-300 sm:px-2.5"
                                              >
                                                <Unlink className="h-3 w-3" />
                                                <span>Discard</span>
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}

                                    {/* Subtle Dashed 2nd Slot when Vehicle has 1/2 QRs */}
                                    {group.qrs.length === 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setScanTargetVehicle(
                                            tag.vehicleNumber || null
                                          );
                                          setScanError(null);
                                          setScanCodeInput("");
                                          setScanOpen(true);
                                        }}
                                        className="group flex items-center gap-3 rounded-2xl border border-dashed border-zinc-700/90 bg-zinc-950/40 p-3 text-left transition hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/[0.06]"
                                      >
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/10 text-[#F5DC84] transition group-hover:bg-[#D4AF37]/20">
                                          <QrCode className="h-6 w-6" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                          <p className="text-xs font-extrabold text-white group-hover:text-[#F5DC84]">
                                            Link / Replace Physical Sticker
                                          </p>
                                          <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                                            Got a physical sticker? Scan to add
                                            as 2nd QR (front/rear) or replace QR
                                            1.
                                          </p>
                                        </div>
                                      </button>
                                    )}
                                  </div>

                                  {/* Recent Alerts (Collapsible, collapsed by default) */}
                                  <div className="mt-4 border-t border-zinc-800/80 pt-3">
                                    {(() => {
                                      const alertsOpen = Boolean(
                                        expandedAlertsGroups[group.key]
                                      );
                                      return (
                                        <>
                                          <button
                                            type="button"
                                            aria-expanded={alertsOpen}
                                            onClick={() =>
                                              setExpandedAlertsGroups(
                                                (prev) => ({
                                                  ...prev,
                                                  [group.key]: !prev[group.key],
                                                })
                                              )
                                            }
                                            className="flex w-full items-center justify-between gap-2 rounded-xl py-1 text-left transition hover:text-white"
                                          >
                                            <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
                                              <Bell className="h-3.5 w-3.5 text-[#D4AF37]" />
                                              <span>
                                                Recent Alerts (
                                                {allAlerts.length})
                                              </span>
                                            </span>
                                            <span className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
                                              <span>
                                                {alertsOpen ? "Hide" : "Show"}
                                              </span>
                                              <ChevronDown
                                                className={`h-3.5 w-3.5 transition-transform ${
                                                  alertsOpen ? "rotate-180" : ""
                                                }`}
                                              />
                                            </span>
                                          </button>
                                          {alertsOpen &&
                                            (allAlerts.length > 0 ? (
                                              <div className="mt-2 space-y-1.5">
                                                {allAlerts
                                                  .slice(0, 5)
                                                  .map((a) => (
                                                    <div
                                                      key={a.id}
                                                      className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs"
                                                    >
                                                      <span className="font-bold text-[#e8c755]">
                                                        {a.reasonLabel}
                                                      </span>
                                                      {a.message && (
                                                        <span className="text-zinc-300">
                                                          {" "}
                                                          — &ldquo;{a.message}
                                                          &rdquo;
                                                        </span>
                                                      )}
                                                    </div>
                                                  ))}
                                              </div>
                                            ) : (
                                              <p className="mt-1.5 text-xs text-zinc-500">
                                                No alerts yet.
                                              </p>
                                            ))}
                                        </>
                                      );
                                    })()}
                                  </div>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                        ) : (
                          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-xs text-zinc-400">
                            No active vehicles assigned. Check{" "}
                            <button
                              type="button"
                              onClick={() => setActiveTab("unassigned")}
                              className="font-bold text-[#D4AF37] underline"
                            >
                              Unassigned Stickers
                            </button>{" "}
                            or generate a new tag.
                          </div>
                        )
                      )}

                      {activeTab === "alerts" && (
                        allAlerts.length > 0 ? (
                          <div className="space-y-2.5">
                            {allAlerts.map((a) => (
                              <div
                                key={a.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 px-4 py-3.5 text-xs"
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#D4AF37]">
                                      {a.vehicleTitle}
                                    </span>
                                    <span className="font-bold text-white">
                                      {a.reasonLabel}
                                    </span>
                                  </div>
                                  {a.message && (
                                    <p className="text-zinc-300">
                                      &ldquo;{a.message}&rdquo;
                                    </p>
                                  )}
                                </div>
                                {a.createdAt && (
                                  <span className="text-[11px] text-zinc-500">
                                    {new Date(a.createdAt).toLocaleString()}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-xs text-zinc-400">
                            No alerts received yet. When someone scans your tag,
                            alerts appear here.
                          </div>
                        )
                      )}

                      {activeTab === "unassigned" && (
                        unassignedTags.length > 0 ? (
                        <div className="rounded-2xl border border-[#D4AF37]/25 bg-zinc-900/60 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h2 className="text-sm font-extrabold text-[#D4AF37]">
                                Unassigned / Released Stickers ({unassignedTags.length})
                              </h2>
                              <p className="mt-0.5 text-xs text-zinc-400">
                                These QR stickers are still owned by your account. Reassign one to any vehicle anytime.
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {unassignedTags.map((tag) => {
                              const scanUrl = `https://healingmilestones.in/tag/${tag.tagCode}`;
                              return (
                                <div
                                  key={tag.tagCode}
                                  className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5"
                                >
                                  <div className="flex flex-col items-center rounded-xl bg-white p-2">
                                    <QRCode value={scanUrl} size={64} />
                                  </div>
                                  <div className="flex-1 space-y-2">
                                    <div>
                                      <span className="font-mono text-sm font-bold text-[#D4AF37]">
                                        {tag.tagCode}
                                      </span>
                                      <p className="text-[11px] text-zinc-400">
                                        Unassigned &bull; Ready to reuse
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      {(!tag.showIce || !tag.iceContactPhone) && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openEditModal(tag, true)
                                          }
                                          className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/20"
                                        >
                                          <HeartPulse className="h-3 w-3" />
                                          <span>+ Add ICE</span>
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => openEditModal(tag)}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                                      >
                                        <Plus className="h-3 w-3" />
                                        <span>Reassign to Vehicle</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCardModal(tag)}
                                        className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-white"
                                      >
                                        <Download className="h-3 w-3" />
                                        <span>Card</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteTag(tag)}
                                        className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/20"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        ) : (
                          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-xs text-zinc-400">
                            No unassigned stickers. Released stickers appear
                            here so you can reassign them anytime.
                          </div>
                        )
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* + ADD VEHICLE / STICKER 2-CHOICE BOTTOMSHEET */}
      {addActionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setAddActionOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[#D4AF37]/30 bg-zinc-950 p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-white sm:text-lg">
                  Add Vehicle or Link Sticker
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Choose whether you already hold a physical sticker or want to
                  register a new vehicle.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddActionOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setAddActionOpen(false);
                  setScanTargetVehicle(null);
                  setScanError(null);
                  setScanCodeInput("");
                  setScanOpen(true);
                }}
                className="group flex w-full items-start gap-3.5 rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/12 via-zinc-900 to-zinc-950 p-4 text-left transition hover:border-emerald-400/70"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35">
                  <QrCode className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-white">
                    Scan Physical Sticker
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-zinc-400">
                    Got a sticker from us, a distributor, or a friend? Scan to
                    add a new vehicle or link/replace on an existing one.
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-emerald-300" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const usedSlots = privacyPlan?.usedQrSlots ?? tags.length;
                  const maxSlots = privacyPlan?.maxQrSlots ?? 2;
                  const hasReusable = tags.some(
                    (t) => t.isAssigned === false || !t.vehicleNumber
                  );
                  if (usedSlots >= maxSlots && !hasReusable) {
                    setAddActionOpen(false);
                    setCheckoutError(null);
                    setCheckoutMessage(null);
                    setQrModalOpen(true);
                    return;
                  }
                  modalHistoryPushedRef.current = false;
                  if (
                    typeof window !== "undefined" &&
                    window.history.state?.hmModal
                  ) {
                    window.history.replaceState(null, "");
                  }
                  setAddActionOpen(false);
                  router.push("/tag/new");
                }}
                className="group flex w-full items-start gap-3.5 rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-r from-[#D4AF37]/14 via-zinc-900 to-zinc-950 p-4 text-left transition hover:border-[#D4AF37]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-zinc-950">
                  <Car className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-white">
                    Add New Vehicle (Free QR)
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-zinc-400">
                    No sticker in hand yet? Register a car or bike now &mdash;
                    print free or order a vinyl sticker from us later.
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#F5DC84]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR SCANNER MODAL */}
      {scanOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setScanOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-950 p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#D4AF37]" />
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    Scan Vehicle QR Sticker
                  </h2>
                  {scanTargetVehicle && (
                    <p className="font-mono text-[10.5px] font-bold text-[#F5DC84]">
                      Linking to {formatIndianPlate(scanTargetVehicle)}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScanOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className="aspect-square w-full object-cover"
              />
              {scanVerifyingCode && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/80 backdrop-blur-xs">
                  <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
                  <p className="text-xs font-extrabold text-white">
                    Checking sticker{" "}
                    <span className="font-mono text-[#F5DC84]">
                      {scanVerifyingCode}
                    </span>
                    ...
                  </p>
                </div>
              )}
              {scanNotFoundCode && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/92 p-5 text-center backdrop-blur-xs">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-500/35">
                    <AlertTriangle className="h-6 w-6 text-red-400" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-white">
                    Sticker Not Found
                  </h3>
                  <p className="mt-1 font-mono text-xs font-bold text-[#F5DC84]">
                    {scanNotFoundCode}
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-300">
                    This QR code is not registered or has been removed from our
                    system. Please scan a valid Healing Milestones sticker or
                    check the code below.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setScanNotFoundCode(null);
                      setScanError(null);
                      scanPausedRef.current = false;
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Scan Another Sticker</span>
                  </button>
                </div>
              )}
            </div>

            {scanError && !scanNotFoundCode && (
              <p className="mt-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {scanError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = scanCodeInput.trim();
                if (!code || scanVerifyingCode) return;
                void verifyAndOpenScannedTag(code);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={scanCodeInput}
                onChange={(e) => {
                  setScanCodeInput(e.target.value.toUpperCase());
                  setScanError(null);
                  setScanNotFoundCode(null);
                }}
                placeholder="Or enter Sticker Code (e.g. HM8492A)"
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs uppercase text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={Boolean(scanVerifyingCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                {scanVerifyingCode ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>Open</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3-STEP GUIDED CREATE WIZARD MODAL */}
      {wizardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setWizardOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-950 p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold tracking-widest text-[#D4AF37] uppercase">
                Step {wizardStep} of 3
              </span>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Step Progress Bar */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={`h-1.5 rounded-full ${
                    step <= wizardStep ? "bg-[#D4AF37]" : "bg-zinc-800"
                  }`}
                />
              ))}
            </div>

            {wizardStep === 1 && (
              <div className="mt-6 space-y-4">
                <h2 className="text-xl font-extrabold text-white">
                  Which vehicle is this tag for?
                </h2>
                <p className="text-xs text-zinc-400">
                  Enter your vehicle registration number (mandatory) and an
                  optional nickname.
                </p>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    Vehicle Number *
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={newVehicleNumber}
                    onChange={(e) =>
                      setNewVehicleNumber(normalizeVehicleNumber(e.target.value))
                    }
                    placeholder="e.g. KA01AB1234 or 22BH1234AA"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 font-mono text-sm uppercase tracking-wider text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    Nickname / Vehicle Name (Optional)
                  </span>
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="e.g. White Swift"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={!VEHICLE_NUMBER_RE.test(normalizeVehicleNumber(newVehicleNumber))}
                    onClick={() => setWizardStep(2)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="mt-6 space-y-4">
                <h2 className="text-xl font-extrabold text-white">
                  Where should we send alerts?
                </h2>
                <p className="text-xs text-zinc-400">
                  Enter your WhatsApp / phone number (required) so Healing
                  Milestones can notify you when someone scans your tag.
                </p>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-300">
                    WhatsApp / Phone Number *
                  </span>
                  <input
                    type="tel"
                    autoFocus
                    required
                    value={newWhatsapp}
                    onChange={(e) => setNewWhatsapp(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
                  />
                </label>
                {newWhatsapp.trim().length > 0 &&
                  newWhatsapp.replace(/\D/g, "").length < 10 && (
                    <p className="text-[11px] text-amber-300">
                      Enter at least 10 digits for a valid phone number.
                    </p>
                  )}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={newWhatsapp.replace(/\D/g, "").length < 10}
                    onClick={() => setWizardStep(3)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="mt-6 space-y-4">
                <h2 className="text-xl font-extrabold text-white">
                  Choose Your Privacy Mode
                </h2>
                <p className="text-xs text-zinc-400">
                  You can toggle Privacy Shield ON or OFF anytime from your
                  dashboard.
                </p>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-white">
                        Privacy Shield (Hide Phone Number)
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {newPrivacyMode
                          ? "ON — Your phone number stays 100% hidden. Scanners reach you via masked calls & private alerts."
                          : "OFF (Direct Mode • ₹0 Free) — Scanners see a direct Call & WhatsApp button with your number."}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={newPrivacyMode}
                      onClick={() => {
                        if (!newPrivacyMode && !privacyPlan?.isActive) {
                          setWizardOpen(false);
                          setPlansModalTab("plans");
                          setPlansModalOpen(true);
                          return;
                        }
                        setNewPrivacyMode((prev) => !prev);
                      }}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                        newPrivacyMode ? "bg-[#D4AF37]" : "bg-zinc-700"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                          newPrivacyMode ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {!privacyPlan?.isActive && (
                    <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-[11px] text-zinc-200 space-y-1.5">
                      <p className="font-bold text-[#D4AF37]">
                        Want to hide your phone &amp; WhatsApp number? Unlock Privacy Shield (from ₹99 one-time)
                      </p>
                      <p className="text-zinc-300">
                        Hides your phone &amp; WhatsApp number on all your QRs,
                        enables 1 min masked browser calls, and sends private
                        WhatsApp &amp; App Push alerts.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setWizardOpen(false);
                          setPlansModalTab("plans");
                          setPlansModalOpen(true);
                        }}
                        className="font-bold text-[#D4AF37] underline"
                      >
                        Unlock Privacy Shield &rarr;
                      </button>
                    </div>
                  )}
                </div>

                {privacyPlan?.isActive &&
                  newPrivacyMode &&
                  privacyPlan?.maskedCallerNumber && (
                    <SafeCallerContactCard
                      compact
                      callerNumber={privacyPlan.maskedCallerNumber}
                      vcardUrl={privacyPlan.callerVcardUrl}
                    />
                  )}

                {/* Optional ICE toggle */}
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <input
                    type="checkbox"
                    checked={newShowIce}
                    onChange={(e) => setNewShowIce(e.target.checked)}
                  />
                  <span>Add In-Case-of-Emergency (ICE) info (optional)</span>
                </label>

                {newShowIce && (
                  <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newIceName}
                      onChange={(e) => setNewIceName(e.target.value)}
                      placeholder="ICE Name"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="tel"
                      value={newIcePhone}
                      onChange={(e) => setNewIcePhone(e.target.value)}
                      placeholder="ICE Phone"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      creating ||
                      !isIceConfigValid(
                        newShowIce,
                        newIceName,
                        newIcePhone,
                        newWhatsapp
                      )
                    }
                    onClick={handleCreate}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                  >
                    {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Generate Vehicle QR</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT TAG MODAL */}
      {editingTag && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setEditingTag(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg space-y-4 rounded-t-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-950 p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                {editingTag.vehicleNumber
                  ? `Edit Tag (${editingTag.tagCode})`
                  : `Reassign Sticker (${editingTag.tagCode})`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTag(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-zinc-400">
                Vehicle Number <span className="text-[#D4AF37]">*</span>
              </span>
              <input
                type="text"
                required
                value={editVehicleNumber}
                onChange={(e) => {
                  setEditError(null);
                  setEditVehicleNumber(normalizeVehicleNumber(e.target.value));
                }}
                placeholder="e.g. KA01AB1234 or 22BH1234AA"
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-zinc-400">
                Nickname / Vehicle Name (Optional)
              </span>
              <input
                type="text"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                placeholder="e.g. White Swift"
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            {editError && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {editError}
              </p>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-zinc-400">
                WhatsApp / Phone Number <span className="text-[#D4AF37]">*</span>
              </span>
              <input
                type="tel"
                required
                value={editWhatsapp}
                onChange={(e) => {
                  setEditError(null);
                  setEditWhatsapp(e.target.value);
                }}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            <IceContactEditor
              showIce={editShowIce}
              onToggleShowIce={setEditShowIce}
              contactName={editIceName}
              onChangeContactName={setEditIceName}
              contactPhone={editIcePhone}
              onChangeContactPhone={setEditIcePhone}
              driverPhone={editWhatsapp}
              suggestions={collectIceSuggestions(
                tags,
                editWhatsapp,
                editingTag?.tagCode
              )}
            />

            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-xs text-zinc-200">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <strong className="text-[#D4AF37]">
                    Privacy Shield (Hide Phone Number)
                  </strong>
                  <p className="mt-0.5 text-[11px] text-zinc-300">
                    {editPrivacyMode
                      ? "ON — Number hidden behind masked calls & private alerts."
                      : "OFF — Direct number visible for Call & WhatsApp."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={editPrivacyMode}
                  onClick={() => {
                    if (!editPrivacyMode && !privacyPlan?.isActive) {
                      setEditingTag(null);
                      setPlansModalTab("plans");
                      setPlansModalOpen(true);
                      return;
                    }
                    setEditPrivacyMode((prev) => !prev);
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    editPrivacyMode ? "bg-[#D4AF37]" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      editPrivacyMode ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTag(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  savingEdit ||
                  !isIceConfigValid(
                    editShowIce,
                    editIceName,
                    editIcePhone,
                    editWhatsapp
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RELEASE / UNLINK STICKER MODAL */}
      {confirmReleaseTag && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !releasingTag && setConfirmReleaseTag(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-t-3xl border border-[#D4AF37]/30 bg-zinc-950 p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
              <Unlink className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-white">
              Release / Unlink Sticker?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Releasing{" "}
              <strong className="text-white">
                {confirmReleaseTag.vehicleNumber ||
                  confirmReleaseTag.vehicleLabel}
              </strong>{" "}
              (<span className="font-mono">{confirmReleaseTag.tagCode}</span>)
              unlinks it from your vehicle and moves it to{" "}
              <strong className="text-[#D4AF37]">Unassigned Stickers</strong>.
              The QR code stays in your account so you can reassign it to another
              vehicle anytime.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={releasingTag}
                onClick={() => setConfirmReleaseTag(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={releasingTag}
                onClick={() => handleRelease(confirmReleaseTag.tagCode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                {releasingTag && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Yes, Release Sticker</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE UNASSIGNED STICKER CONFIRMATION MODAL */}
      {confirmDeleteTag && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !deletingTag && setConfirmDeleteTag(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-t-3xl border border-red-500/35 bg-zinc-950 p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
              <Trash2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-white">
              Delete Unassigned QR?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Removing{" "}
              <span className="font-mono font-bold text-white">
                {confirmDeleteTag.tagCode}
              </span>{" "}
              removes it from your account and{" "}
              <strong className="text-emerald-300">
                frees up 1 Vehicle QR Slot
              </strong>
              . You cannot undo this action.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingTag}
                onClick={() => setConfirmDeleteTag(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTag}
                onClick={() => handleDeleteUnassigned(confirmDeleteTag.tagCode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-5 py-2 text-xs font-extrabold text-white hover:bg-red-400 disabled:opacity-50"
              >
                {deletingTag && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Yes, Delete QR</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE CARD PREVIEW & THEME MODAL */}
      {cardTag && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setCardTag(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-[rgba(212,175,55,0.28)] bg-zinc-950 p-4 shadow-2xl sm:rounded-3xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white">
                Printable Windshield Card
              </h2>
              <button
                type="button"
                onClick={() => setCardTag(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Theme & Vehicle Size Selector */}
            <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
              {[
                { id: "dark" as const, label: "Dark Gold" },
                { id: "light" as const, label: "Light Pearl" },
                { id: "shield" as const, label: "Shield Badge" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCardTheme(t.id)}
                  className={`rounded-xl py-2 text-[11px] font-bold transition ${
                    cardTheme === t.id
                      ? "bg-[#D4AF37] text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setCardVehicleSize("car")}
                className={`rounded-xl py-1.5 text-[11px] font-bold transition ${
                  cardVehicleSize === "car"
                    ? "bg-zinc-800 text-[#D4AF37]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Car (2.7 &times; 3.3 in)
              </button>
              <button
                type="button"
                onClick={() => setCardVehicleSize("bike")}
                className={`rounded-xl py-1.5 text-[11px] font-bold transition ${
                  cardVehicleSize === "bike"
                    ? "bg-zinc-800 text-[#D4AF37]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Bike / Scooter (2.0 &times; 2.4 in)
              </button>
            </div>

            {/* Live Card Preview */}
            <div className="mt-3 flex justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
              {cardPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cardPreviewUrl}
                  alt={`Printable QR card for ${cardTag.tagCode}`}
                  className={`w-auto rounded-xl shadow-lg transition-all ${
                    cardVehicleSize === "bike" ? "max-h-[40vh]" : "max-h-[52vh]"
                  }`}
                />
              ) : (
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#D4AF37]" />
                </div>
              )}
            </div>

            {/* Recommended Print Size Note (outside card) */}
            <div className="mt-3 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-2 text-center text-[11px] text-zinc-200">
              Recommended print size:{" "}
              <strong className="text-[#D4AF37]">
                {cardVehicleSize === "bike"
                  ? "2.0 × 2.4 in (5.1 × 6.1 cm)"
                  : "2.7 × 3.3 in (6.8 × 8.4 cm)"}
              </strong>{" "}
              &bull; {cardVehicleSize === "bike" ? "Outdoor vinyl" : "Matte finish"}
            </div>

            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCardTag(null)}
                className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!cardPreviewUrl}
                onClick={handleDownloadCardFile}
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Privacy Plans & Top-Up Modal */}
      {plansModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border-t border-[#D4AF37]/30 bg-zinc-950 shadow-[0_24px_80px_-20px_rgba(212,175,55,0.22)] sm:max-h-[92vh] sm:rounded-3xl sm:border sm:border-[#D4AF37]/25">
            {/* Golden Gradient Header */}
            <div className="border-b border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/22 via-[#D4AF37]/10 to-zinc-950 px-4 pt-2.5 pb-3.5 sm:px-6 sm:py-4">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#D4AF37]/35 sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] ring-1 ring-[#D4AF37]/40 sm:h-10 sm:w-10 sm:rounded-2xl">
                    <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-black leading-tight tracking-tight text-white sm:text-lg sm:leading-normal">
                      Privacy Shield &amp; Call Wallet
                    </h3>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-300/85 sm:text-xs sm:leading-normal">
                      One Privacy Shield protects up to 8 family vehicles —
                      separate driver numbers &amp; ICE contacts.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewingPackKind(null);
                    setPlansModalOpen(false);
                  }}
                  className="shrink-0 rounded-full bg-zinc-900/70 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white sm:p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-3.5 pt-3.5 pb-6 sm:p-5">
            {checkoutError && (
              <p className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {checkoutError}
              </p>
            )}

            {reviewingPackKind ? (
              <DigitalPackInvoice
                packKind={reviewingPackKind}
                isUpgrade={Boolean(privacyPlan?.isActive)}
                loading={checkoutLoadingKind === reviewingPackKind}
                onBack={() => {
                  setCheckoutError(null);
                  setReviewingPackKind(null);
                }}
                onConfirmPay={() => handleRazorpayCheckout(reviewingPackKind)}
              />
            ) : (
              <>
            {/* Context-Aware Tab Switcher: Only show Call Top-Ups once Privacy Shield is active, and Extra Vehicles when relevant */}
            {(() => {
              const showTopupsTab = Boolean(privacyPlan?.isActive);
              const usedV = privacyPlan?.usedQrSlots ?? tags.length;
              const maxV = privacyPlan?.maxQrSlots ?? 2;
              const showExtraVehiclesTab =
                plansModalTab === "slots" ||
                usedV >= maxV - 1 ||
                Boolean(privacyPlan?.isActive);
              const tabCount =
                1 + (showTopupsTab ? 1 : 0) + (showExtraVehiclesTab ? 1 : 0);
              if (tabCount <= 1) return null;
              return (
                <div
                  className={`grid gap-1 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-1 sm:inline-flex sm:gap-1.5 sm:rounded-full sm:border-zinc-800 ${
                    tabCount === 3 ? "grid-cols-3" : "grid-cols-2"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPlansModalTab("plans")}
                    className={`whitespace-nowrap rounded-xl px-2 py-2 text-[11px] font-bold transition sm:rounded-full sm:px-4 sm:py-1.5 sm:text-xs ${
                      plansModalTab === "plans"
                        ? "bg-[#D4AF37] text-zinc-950 shadow-[0_2px_10px_-2px_rgba(212,175,55,0.45)] sm:shadow-none"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Privacy Shield
                  </button>
                  {showTopupsTab && (
                    <button
                      type="button"
                      onClick={() => setPlansModalTab("topups")}
                      className={`whitespace-nowrap rounded-xl px-2 py-2 text-[11px] font-bold transition sm:rounded-full sm:px-4 sm:py-1.5 sm:text-xs ${
                        plansModalTab === "topups"
                          ? "bg-[#D4AF37] text-zinc-950 shadow-[0_2px_10px_-2px_rgba(212,175,55,0.45)] sm:shadow-none"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Call Top-Ups
                    </button>
                  )}
                  {showExtraVehiclesTab && (
                    <button
                      type="button"
                      onClick={() => setPlansModalTab("slots")}
                      className={`whitespace-nowrap rounded-xl px-2 py-2 text-[11px] font-bold transition sm:rounded-full sm:px-4 sm:py-1.5 sm:text-xs ${
                        plansModalTab === "slots"
                          ? "bg-[#D4AF37] text-zinc-950 shadow-[0_2px_10px_-2px_rgba(212,175,55,0.45)] sm:shadow-none"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Extra Vehicles
                    </button>
                  )}
                </div>
              );
            })()}

            {plansModalTab === "plans" && (
              <div className="mt-3 space-y-3 sm:mt-4">
                {/* Crystal-clear Digital Privacy vs Physical Sticker clarity strip */}
                {!privacyPlan?.isActive && (
                  <div className="grid grid-cols-1 gap-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-3 text-[11px] sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[9.5px] font-extrabold text-zinc-300">
                        FREE
                      </span>
                      <p className="text-zinc-400">
                        Scanner sees your real phone &amp; WhatsApp number directly.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 rounded-md bg-[#D4AF37]/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#F5DC84]">
                        SHIELD
                      </span>
                      <p className="text-zinc-200">
                        Your # stays <strong className="text-emerald-300">100% hidden</strong> via private masked calls.
                      </p>
                    </div>
                  </div>
                )}

                {/* Shared benefits strip */}
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/45 px-2.5 py-2 text-[10.5px] text-zinc-300 sm:justify-start sm:gap-x-3.5 sm:gap-y-1 sm:rounded-2xl sm:px-3.5 sm:py-2.5 sm:text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                    Digital privacy (print free or order stickers separately)
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    Unanswered calls = ₹0 credits
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                    Credits never expire
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    kind: "privacy_starter",
                    rank: 1,
                    name: "Shield Plus",
                    shortName: "Plus",
                    mrp: "₹149",
                    price: "₹99",
                    sub: "one-time",
                    slotsCount: "3",
                    slotsLabel: "3 Vehicles",
                    callsCount: "20",
                    callsLabel: "20 Masked Calls",
                    qrCap: "Up to 6 QR tags (2/vehicle)",
                    badge: "Save ₹50",
                    badgeTone: "emerald",
                  },
                  {
                    kind: "privacy_plus",
                    rank: 2,
                    name: "Shield Pro",
                    shortName: "Pro",
                    mrp: "₹349",
                    price: "₹199",
                    sub: "one-time",
                    slotsCount: "5",
                    slotsLabel: "5 Vehicles",
                    callsCount: "75",
                    callsLabel: "75 Masked Calls",
                    qrCap: "Up to 10 QR tags (2/vehicle)",
                    badge: "Most Popular",
                    badgeTone: "gold",
                  },
                  {
                    kind: "privacy_pro",
                    rank: 3,
                    name: "Shield Ultra",
                    shortName: "Ultra",
                    mrp: "₹799",
                    price: "₹449",
                    sub: "one-time",
                    slotsCount: "8",
                    slotsLabel: "8 Vehicles",
                    callsCount: "200",
                    callsLabel: "200 Masked Calls",
                    qrCap: "Up to 16 QR tags (2/vehicle)",
                    badge: "44% OFF",
                    badgeTone: "emerald",
                  },
                ].map((plan) => {
                  const rankMap: Record<string, number> = {
                    privacy_starter: 1,
                    privacy_plus: 2,
                    privacy_pro: 3,
                    privacy_lifetime: 4,
                  };
                  const currentRank = privacyPlan?.isActive
                    ? rankMap[privacyPlan.planType || ""] ?? 0
                    : 0;
                  const isCurrent =
                    Boolean(privacyPlan?.isActive) && currentRank === plan.rank;
                  const isLower =
                    Boolean(privacyPlan?.isActive) && plan.rank < currentRank;
                  const isUpgrade =
                    Boolean(privacyPlan?.isActive) && plan.rank > currentRank;
                  const isFeatured =
                    !isCurrent && plan.kind === "privacy_plus";
                  const ctaLabel = isCurrent
                    ? "Current Plan"
                    : isLower
                      ? "Included"
                      : isUpgrade
                        ? `Upgrade to ${plan.shortName}`
                        : `Select ${plan.shortName}`;

                  return (
                  <div
                    key={plan.kind}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 transition sm:p-4 ${
                      isCurrent
                        ? "border-emerald-500/60 bg-gradient-to-b from-emerald-500/12 via-zinc-900/80 to-zinc-950"
                        : isFeatured
                          ? "border-[#D4AF37]/70 bg-gradient-to-b from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_28px_-12px_rgba(212,175,55,0.45)]"
                          : "border-zinc-800 bg-zinc-900/65 hover:border-zinc-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                        <span className="text-sm font-extrabold text-white">
                          {plan.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            isCurrent
                              ? "bg-emerald-500/20 text-emerald-300"
                              : plan.badgeTone === "gold"
                                ? "bg-[#D4AF37] text-zinc-950"
                                : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {isCurrent ? "Active Plan" : plan.badge}
                        </span>
                      </div>

                      {/* Mobile premium card layout */}
                      <div className="mt-2.5 sm:hidden">
                        {/* Price + Hero 2-Column Quota Box side-by-side */}
                        <div className="flex items-center gap-3">
                          <div className="min-w-[84px] shrink-0">
                            <span className="block text-[11px] font-semibold leading-none text-zinc-500 line-through">
                              {plan.mrp}
                            </span>
                            <span className="mt-0.5 block text-[28px] font-black leading-none tracking-tight text-white">
                              {plan.price}
                            </span>
                            <span className="mt-1 block text-[10px] font-medium text-zinc-400">
                              {plan.sub}
                            </span>
                          </div>

                          <div
                            className={`grid flex-1 grid-cols-2 divide-x rounded-xl border px-1.5 py-2.5 text-center ${
                              isFeatured
                                ? "divide-[#D4AF37]/25 border-[#D4AF37]/35 bg-zinc-950/85"
                                : isCurrent
                                  ? "divide-emerald-500/20 border-emerald-500/25 bg-zinc-950/75"
                                  : "divide-zinc-800 border-zinc-800/90 bg-zinc-950/80"
                            }`}
                          >
                            <div className="px-1">
                              <p
                                className={`text-xl font-black leading-none tracking-tight ${
                                  isFeatured ? "text-[#D4AF37]" : "text-white"
                                }`}
                              >
                                {plan.callsCount}
                              </p>
                              <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                                Masked Calls
                              </p>
                            </div>
                            <div className="px-1">
                              <p className="text-xl font-black leading-none tracking-tight text-white">
                                {plan.slotsCount}
                              </p>
                              <p className="mt-1 text-[9.5px] font-semibold text-zinc-400">
                                Vehicles
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Crisp key perks matching laptop */}
                        <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                          {[
                            plan.qrCap,
                            "Lifetime Push & WhatsApp privacy",
                            "Separate driver & ICE per vehicle",
                          ].map((pt) => (
                            <li
                              key={pt}
                              className="flex items-center gap-2 text-[11px] text-zinc-300"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>

                        {isUpgrade && (
                          <p className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-emerald-300">
                            <Sparkles className="h-3 w-3 shrink-0 text-emerald-400" />
                            <span>
                              +{plan.callsCount} calls added to your existing
                              wallet
                            </span>
                          </p>
                        )}
                      </div>

                      {/* Desktop clean card layout */}
                      <div className="hidden sm:block">
                        <div className="mt-2.5 flex items-baseline gap-2">
                          <span className="text-xs font-semibold text-zinc-500 line-through">
                            {plan.mrp}
                          </span>
                          <span className="text-3xl font-black tracking-tight text-white">
                            {plan.price}
                          </span>
                          <span className="text-[11px] font-medium text-zinc-400">
                            {plan.sub}
                          </span>
                        </div>

                        {/* Hero Quota Box: Masked Calls + Vehicles */}
                        <div
                          className={`mt-3.5 grid grid-cols-2 divide-x rounded-xl border p-2.5 text-center ${
                            isFeatured
                              ? "divide-[#D4AF37]/25 border-[#D4AF37]/30 bg-zinc-950/80"
                              : "divide-zinc-800 border-zinc-800/90 bg-zinc-950/75"
                          }`}
                        >
                          <div className="pr-2">
                            <p
                              className={`text-2xl font-black leading-none tracking-tight ${
                                isFeatured ? "text-[#D4AF37]" : "text-white"
                              }`}
                            >
                              {plan.callsCount}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold text-zinc-400">
                              Masked Calls
                            </p>
                          </div>
                          <div className="pl-2">
                            <p className="text-2xl font-black leading-none tracking-tight text-white">
                              {plan.slotsCount}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold text-zinc-400">
                              Vehicles
                            </p>
                          </div>
                        </div>

                        {/* Clean non-repetitive perks */}
                        <ul className="mt-3.5 space-y-2">
                          {[
                            plan.qrCap,
                            "Lifetime Push & WhatsApp privacy",
                            "Separate driver & ICE per vehicle",
                          ].map((pt) => (
                            <li
                              key={pt}
                              className="flex items-start gap-2 text-[11px] text-zinc-300"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>

                        {isUpgrade && (
                          <p className="mt-3 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-300">
                            +{plan.callsCount} calls added to your existing wallet
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={
                        checkoutLoadingKind !== null || isCurrent || isLower
                      }
                      onClick={() => {
                        setCheckoutError(null);
                        setReviewingPackKind(plan.kind);
                      }}
                      className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-xs font-extrabold transition disabled:opacity-50 sm:mt-4 sm:w-auto ${
                        isCurrent || isLower
                          ? "border border-zinc-700 bg-zinc-900 text-zinc-300"
                          : isFeatured
                            ? "bg-[#D4AF37] text-zinc-950 hover:bg-[#e8c755]"
                            : "border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-zinc-950"
                      }`}
                    >
                      {checkoutLoadingKind === plan.kind ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : !isCurrent && !isLower ? (
                        <CreditCard className="h-3.5 w-3.5" />
                      ) : null}
                      <span>{ctaLabel}</span>
                    </button>
                  </div>
                  );
                })}
                </div>
              </div>
            )}

            {plansModalTab === "topups" && (
              <div className="mt-3.5 sm:mt-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-white uppercase">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D4AF37]/15 text-[#D4AF37]">
                          <Phone className="h-3 w-3" />
                        </span>
                        <span>Masked Call Top-Ups</span>
                        <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[9.5px] font-bold tracking-normal text-zinc-300 normal-case">
                          No Expiry
                        </span>
                      </h4>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Only answered calls use a credit &mdash; unanswered
                        calls are ₹0, and App Push stays free forever.
                      </p>
                    </div>
                  </div>
                  {!privacyPlan?.isActive && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-2 text-xs text-zinc-200">
                      <span className="text-[11px]">
                        Unlock any Privacy Shield pack first to add Call
                        Top-Ups.
                      </span>
                      <button
                        type="button"
                        onClick={() => setPlansModalTab("plans")}
                        className="shrink-0 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-extrabold text-zinc-950"
                      >
                        View Packs
                      </button>
                    </div>
                  )}
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    {[
                      {
                        kind: "topup_49",
                        count: "+12",
                        subtitle: "Calls",
                        mrp: "₹69",
                        price: "₹49",
                        tag: "Starter",
                        tone: "default" as const,
                      },
                      {
                        kind: "topup_99",
                        count: "+40",
                        subtitle: "Calls",
                        mrp: "₹149",
                        price: "₹99",
                        tag: "Popular",
                        tone: "gold" as const,
                      },
                      {
                        kind: "topup_199",
                        count: "+100",
                        subtitle: "Calls",
                        mrp: "₹299",
                        price: "₹199",
                        tag: "Best Value",
                        tone: "emerald" as const,
                      },
                    ].map((t) => {
                      const isGold = t.tone === "gold";
                      const isEmerald = t.tone === "emerald";
                      return (
                        <button
                          key={t.kind}
                          type="button"
                          disabled={
                            !privacyPlan?.isActive ||
                            checkoutLoadingKind !== null
                          }
                          onClick={() => {
                            setCheckoutError(null);
                            setReviewingPackKind(t.kind);
                          }}
                          className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border px-3.5 py-3 text-left transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 sm:p-3.5 ${
                            isGold
                              ? "border-[#D4AF37]/60 bg-gradient-to-r from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_20px_-10px_rgba(212,175,55,0.45)] hover:border-[#D4AF37] sm:bg-gradient-to-b"
                              : isEmerald
                                ? "border-emerald-500/50 bg-gradient-to-r from-emerald-500/12 via-zinc-900/90 to-zinc-950 shadow-[0_0_20px_-10px_rgba(16,185,129,0.35)] hover:border-emerald-400 sm:bg-gradient-to-b"
                                : "border-zinc-800 bg-zinc-900/60 hover:border-[#D4AF37]/50"
                          }`}
                        >
                          {/* Mobile compact horizontal row */}
                          <div className="flex w-full items-center justify-between gap-3 sm:hidden">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-2xl font-black leading-none tracking-tight ${
                                    isGold
                                      ? "text-[#D4AF37]"
                                      : isEmerald
                                        ? "text-emerald-300"
                                        : "text-white"
                                  }`}
                                >
                                  {t.count}
                                </span>
                                <span className="text-xs font-extrabold text-zinc-200">
                                  {t.subtitle}
                                </span>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                                    isGold
                                      ? "bg-[#D4AF37] text-zinc-950"
                                      : isEmerald
                                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                                        : "bg-zinc-800 text-zinc-300"
                                  }`}
                                >
                                  {t.tag}
                                </span>
                              </div>
                              <p className="mt-1 text-[10.5px] text-zinc-400">
                                Unanswered = ₹0 &bull; No expiry
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-2.5">
                              <div className="text-right">
                                <span className="block text-[10px] leading-none text-zinc-500 line-through">
                                  {t.mrp}
                                </span>
                                <span className="text-base font-black text-white">
                                  {t.price}
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition ${
                                  isGold || isEmerald
                                    ? "bg-[#D4AF37] text-zinc-950 group-hover:bg-[#e8c755]"
                                    : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-zinc-950"
                                }`}
                              >
                                {checkoutLoadingKind === t.kind ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <>
                                    <CreditCard className="h-3 w-3" />
                                    <span>Buy</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Desktop vertical card */}
                          <div className="hidden sm:flex sm:h-full sm:w-full sm:flex-col sm:justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-baseline gap-1.5">
                                  <span
                                    className={`text-2xl font-black leading-none tracking-tight ${
                                      isGold
                                        ? "text-[#D4AF37]"
                                        : isEmerald
                                          ? "text-emerald-300"
                                          : "text-white"
                                    }`}
                                  >
                                    {t.count}
                                  </span>
                                  <span className="text-xs font-bold text-zinc-200">
                                    {t.subtitle}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                                    isGold
                                      ? "bg-[#D4AF37] text-zinc-950"
                                      : isEmerald
                                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                                        : "bg-zinc-800 text-zinc-300"
                                  }`}
                                >
                                  {t.tag}
                                </span>
                              </div>

                              <p className="mt-1.5 text-[10.5px] text-zinc-400">
                                Unanswered = ₹0 &bull; No expiry
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[11px] text-zinc-500 line-through">
                                  {t.mrp}
                                </span>
                                <span className="text-base font-black text-white">
                                  {t.price}
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                                  isGold || isEmerald
                                    ? "bg-[#D4AF37] text-zinc-950 group-hover:bg-[#e8c755]"
                                    : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-zinc-950"
                                }`}
                              >
                                {checkoutLoadingKind === t.kind ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <>
                                    <CreditCard className="h-3 w-3" />
                                    <span>Buy</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {plansModalTab === "slots" && (
              <div className="mt-3.5 sm:mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-white uppercase">
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D4AF37]/15 text-[#D4AF37]">
                        <Car className="h-3 w-3" />
                      </span>
                      <span>Extra Vehicle Slots</span>
                      <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[9.5px] font-bold tracking-normal text-zinc-300 normal-case">
                        No Expiry
                      </span>
                    </h4>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Works on Free Direct &amp; Privacy Shield modes (up to 2
                      QRs per vehicle).
                    </p>
                  </div>
                  <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                    Using {privacyPlan?.usedQrSlots ?? tags.length} of{" "}
                    {privacyPlan?.maxQrSlots ?? 2} slots
                  </span>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      kind: "qr_topup_49",
                      count: "+2",
                      title: "Vehicle Slots",
                      detail: "Up to 4 extra QR tags",
                      mrp: "₹69",
                      price: "₹49",
                      tag: "Save ₹20",
                      featured: false,
                    },
                    {
                      kind: "qr_topup_99",
                      count: "+5",
                      title: "Vehicle Slots",
                      detail: "Up to 10 extra QR tags",
                      mrp: "₹149",
                      price: "₹99",
                      tag: "Best Value",
                      featured: true,
                    },
                  ].map((slot) => (
                    <button
                      key={slot.kind}
                      type="button"
                      disabled={checkoutLoadingKind !== null}
                      onClick={() => {
                        setCheckoutError(null);
                        setReviewingPackKind(slot.kind);
                      }}
                      className={`group flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition duration-200 hover:-translate-y-0.5 disabled:opacity-50 ${
                        slot.featured
                          ? "border-[#D4AF37]/60 bg-gradient-to-r from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_20px_-10px_rgba(212,175,55,0.45)] hover:border-[#D4AF37]"
                          : "border-zinc-800 bg-zinc-900/60 hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-xl font-black leading-none sm:text-lg ${
                              slot.featured ? "text-[#D4AF37]" : "text-white"
                            }`}
                          >
                            {slot.count}
                          </span>
                          <span className="text-xs font-extrabold text-white">
                            {slot.title}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                              slot.featured
                                ? "bg-[#D4AF37] text-zinc-950"
                                : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {slot.tag}
                          </span>
                        </div>
                        <p className="mt-1 text-[10.5px] text-zinc-400">
                          {slot.detail}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="text-right">
                          <span className="block text-[10px] leading-none text-zinc-500 line-through">
                            {slot.mrp}
                          </span>
                          <span className="text-base font-black text-white">
                            {slot.price}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition sm:px-3 sm:py-1 ${
                            slot.featured
                              ? "bg-[#D4AF37] text-zinc-950 group-hover:bg-[#e8c755]"
                              : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-zinc-950"
                          }`}
                        >
                          {checkoutLoadingKind === slot.kind ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <>
                              <CreditCard className="h-3 w-3" />
                              <span>Buy</span>
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
              </>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Physical Sticker Order Modal (3-Step Paid / 4-Step Free Wizard) */}
      {stickerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-3xl border border-zinc-800 bg-zinc-950 p-4 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#D4AF37]">
                    Step{" "}
                    {privacyPlan?.isActive
                      ? stickerStep === 1
                        ? 1
                        : stickerStep === 3
                          ? 2
                          : 3
                      : stickerStep}{" "}
                    of {privacyPlan?.isActive ? 3 : 4}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-400">
                    {stickerStep === 1
                      ? "Choose Stickers"
                      : stickerStep === 2
                        ? "Privacy Shield Plan"
                        : stickerStep === 3
                          ? "Delivery & Address"
                          : "Review & Pay"}
                  </span>
                  {cartTotalStickers > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                      {cartTotalStickers} in cart &bull; ₹{cartTotalPrice}
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 text-base font-extrabold text-white sm:text-lg">
                  Order Physical Waterproof Sticker
                </h3>
                {stickerStep === 1 && (
                  <p className="mt-0.5 text-xs text-zinc-400">
                    UV-laminated vinyl delivered to your home &bull; Scan on
                    arrival to activate or replace any temporary digital QR in 1
                    tap.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStickerModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {checkoutError && (
              <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {checkoutError}
              </p>
            )}

            {stickerStep === 1 && (
              <>
                {/* 2-Tab Segmented Switcher */}
                <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-zinc-900/90 p-1">
                  <button
                    type="button"
                    onClick={() => setStickerOrderTab("custom")}
                    className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                      stickerOrderTab === "custom"
                        ? "bg-zinc-800 text-white shadow-sm ring-1 ring-white/10"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Custom Sticker
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerOrderTab("combos")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                      stickerOrderTab === "combos"
                        ? "bg-zinc-800 text-white shadow-sm ring-1 ring-white/10"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <span>Combo Packs</span>
                    <span className="rounded-full bg-[#D4AF37]/20 px-1.5 py-0.5 text-[9px] font-black text-[#F5DC84]">
                      Save
                    </span>
                  </button>
                </div>

                {/* Tab 1: Custom Sticker (Clean borderless 2-column showcase) */}
                {stickerOrderTab === "custom" && (
                  <div className="mt-5 flex flex-col gap-5 sm:grid sm:grid-cols-[175px_1fr] sm:items-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex h-[186px] w-[170px] items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.14),transparent_72%)]">
                        {orderPreviewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={orderPreviewUrl}
                            alt={`Sticker preview (${selectedOrderTemplate}, ${selectedOrderVehicleSize})`}
                            className={`h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-all ${
                              selectedOrderVehicleSize === "bike"
                                ? "w-[122px]"
                                : "w-[144px]"
                            }`}
                          />
                        ) : (
                          <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
                        )}
                      </div>
                      <span className="mt-1.5 rounded-full bg-zinc-900 px-3 py-1 text-[10px] font-bold text-[#F5DC84] ring-1 ring-[#D4AF37]/25">
                        {selectedOrderVehicleSize === "bike"
                          ? '2.0 × 2.4 in • Bike'
                          : '2.7 × 3.3 in • Car'}
                      </span>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-[11px] font-bold tracking-wide text-zinc-400 uppercase">
                          Vehicle Size
                        </label>
                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderVehicleSize("car")}
                            className={`rounded-xl border px-3 py-2.5 text-[11px] font-bold transition ${
                              selectedOrderVehicleSize === "car"
                                ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white"
                            }`}
                          >
                            Car (2.7&times;3.3&quot;) &middot;{" "}
                            <span className="text-[#F5DC84]">
                              {stickerCart.length === 0 ? "₹99" : "₹60"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrderVehicleSize("bike");
                              setSelectedOrderTemplate("shield");
                            }}
                            className={`rounded-xl border px-3 py-2.5 text-[11px] font-bold transition ${
                              selectedOrderVehicleSize === "bike"
                                ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white"
                            }`}
                          >
                            Bike (2.0&times;2.4&quot;) &middot;{" "}
                            <span className="text-[#F5DC84]">
                              {stickerCart.length === 0 ? "₹79" : "₹45"}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold tracking-wide text-zinc-400 uppercase">
                            Shape / Design
                          </label>
                          {selectedOrderVehicleSize === "bike" && (
                            <span className="text-[10px] font-semibold text-[#F5DC84]">
                              Bike is Shield only
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                          {[
                            {
                              id: "dark" as const,
                              name: "Classic Rectangle",
                              swatch:
                                "rounded-[3px] border-[#D4AF37]/70 bg-zinc-950",
                            },
                            {
                              id: "shield" as const,
                              name: "Shield Badge",
                              swatch:
                                "rounded-full border-[#D4AF37] bg-zinc-900",
                            },
                          ].map((tpl) => {
                            const isDisabled =
                              selectedOrderVehicleSize === "bike" &&
                              tpl.id === "dark";
                            const isSelected =
                              selectedOrderVehicleSize === "bike"
                                ? tpl.id === "shield"
                                : selectedOrderTemplate === tpl.id;
                            return (
                              <button
                                key={tpl.id}
                                type="button"
                                disabled={isDisabled}
                                onClick={() =>
                                  !isDisabled &&
                                  setSelectedOrderTemplate(tpl.id)
                                }
                                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-bold transition ${
                                  isDisabled
                                    ? "cursor-not-allowed border-zinc-800/60 bg-zinc-950/60 text-zinc-600 line-through opacity-60"
                                    : isSelected
                                      ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white"
                                }`}
                              >
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 border ${tpl.swatch}`}
                                />
                                <span className="truncate">{tpl.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-zinc-800 bg-zinc-900">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedOrderQty((q) => Math.max(1, q - 1))
                            }
                            className="h-full px-3 text-sm font-extrabold text-zinc-300 hover:text-white"
                          >
                            -
                          </button>
                          <span className="min-w-[24px] text-center text-xs font-extrabold text-[#F5DC84]">
                            {selectedOrderQty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedOrderQty((q) => Math.min(20, q + 1))
                            }
                            className="h-full px-3 text-sm font-extrabold text-zinc-300 hover:text-white"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const ok = addSingleToCart(
                              selectedOrderVehicleSize === "bike"
                                ? "shield"
                                : selectedOrderTemplate,
                              selectedOrderVehicleSize,
                              selectedOrderQty
                            );
                            if (ok) setSelectedOrderQty(1);
                          }}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D4AF37]/18 px-4 text-xs font-extrabold text-[#F5DC84] ring-1 ring-[#D4AF37]/50 transition hover:bg-[#D4AF37]/28"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            Add &middot;{" "}
                            {stickerCart.length === 0
                              ? `₹${getSelectedSingleSubtotal(selectedOrderVehicleSize, selectedOrderQty)}`
                              : `+₹${getSelectedSingleExtraPrice(selectedOrderVehicleSize, selectedOrderQty)}`}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Combo Packs (Bike is always Shield — 3 packs + right-side Classic & Shield preview) */}
                {stickerOrderTab === "combos" && (
                  <div className="mt-5 space-y-3">
                    <p className="text-[11px] font-medium text-zinc-400">
                      All Bike stickers come in{" "}
                      <span className="font-bold text-[#F5DC84]">
                        Shield Badge
                      </span>{" "}
                      design &mdash; pick your Car sticker style below.
                    </p>

                    <div className="flex flex-col-reverse gap-4 sm:grid sm:grid-cols-[1fr_168px] sm:items-start">
                      {(() => {
                        const cartHasCombo = stickerCart.some(
                          (e) => e.kind === "combo"
                        );
                        const cartHasItems = stickerCart.length > 0;
                        const handleAddCombo = (
                          comboId: ComboPackId,
                          style: "dark" | "shield" | "mix"
                        ) => {
                          const ok = addComboToCart(comboId, style);
                          if (!ok) return;
                          const flashKey = `${comboId}_${style}`;
                          setAddedComboKey(flashKey);
                          setTimeout(() => {
                            setAddedComboKey((cur) =>
                              cur === flashKey ? null : cur
                            );
                          }, 1200);
                        };

                        const packs: {
                          id: ComboPackId;
                          name: string;
                          tag?: string;
                          freeDelivery?: boolean;
                          selectedStyle: "dark" | "shield" | "mix";
                          onSelectStyle: (s: "dark" | "shield" | "mix") => void;
                          styleOptions: {
                            id: "dark" | "shield" | "mix";
                            label: string;
                          }[];
                          countLabel: string;
                          priceLabel: string;
                        }[] = [
                          {
                            id: "car_bike",
                            name: "Car + Bike Combo",
                            selectedStyle: carBikeStyle,
                            onSelectStyle: (s) => {
                              const next = s === "shield" ? "shield" : "dark";
                              setCarBikeStyle(next);
                              setActiveComboStyleHighlight(next);
                            },
                            styleOptions: [
                              { id: "dark", label: "Classic" },
                              { id: "shield", label: "Shield" },
                            ],
                            countLabel: "2 stickers",
                            priceLabel: cartHasCombo ? "+₹100" : "₹139",
                          },
                          {
                            id: "family_4",
                            name: "Family Combo",
                            tag: "Best Value",
                            freeDelivery: true,
                            selectedStyle: family4Style,
                            onSelectStyle: (s) => {
                              setFamily4Style(s);
                              setActiveComboStyleHighlight(s);
                            },
                            styleOptions: [
                              { id: "dark", label: "2 Classic" },
                              { id: "shield", label: "2 Shield" },
                              { id: "mix", label: "1 Classic + 1 Shield" },
                            ],
                            countLabel: "4 stickers",
                            priceLabel: cartHasCombo ? "+₹200" : "₹249",
                          },
                          {
                            id: "family_4_car",
                            name: "Family 4-Car Pack",
                            freeDelivery: true,
                            selectedStyle: family4CarStyle,
                            onSelectStyle: (s) => {
                              setFamily4CarStyle(s);
                              setActiveComboStyleHighlight(s);
                            },
                            styleOptions: [
                              { id: "dark", label: "4 Classic" },
                              { id: "shield", label: "4 Shield" },
                              { id: "mix", label: "2 Classic + 2 Shield" },
                            ],
                            countLabel: "4 stickers",
                            priceLabel: cartHasCombo ? "+₹230" : "₹269",
                          },
                        ];

                        return (
                          <div className="space-y-3">
                            {packs.map((pack) => {
                              const meta = getComboDisplayMeta(
                                pack.id,
                                pack.selectedStyle,
                                1
                              );
                              const inCartQty =
                                stickerCart.find(
                                  (e) =>
                                    e.kind === "combo" &&
                                    e.comboId === pack.id &&
                                    e.comboStyle === pack.selectedStyle
                                )?.qty ?? 0;
                              const isAdded =
                                addedComboKey ===
                                `${pack.id}_${pack.selectedStyle}`;
                              return (
                                <div
                                  key={pack.id}
                                  className={`rounded-2xl border p-3.5 transition ${
                                    isAdded
                                      ? "border-emerald-500/60 bg-emerald-500/10"
                                      : inCartQty > 0
                                        ? "border-[#D4AF37]/50 bg-[#D4AF37]/8"
                                        : "border-zinc-800 bg-zinc-900/55"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2.5">
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <p className="text-sm font-extrabold text-white">
                                          {pack.name}
                                        </p>
                                        {pack.tag && (
                                          <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[9.5px] font-black text-[#F5DC84]">
                                            {pack.tag}
                                          </span>
                                        )}
                                        {pack.freeDelivery && (
                                          <span
                                            title="FREE Standard Delivery (up to ₹65 off)"
                                            className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-300"
                                          >
                                            FREE Delivery
                                          </span>
                                        )}
                                        {inCartQty > 0 && (
                                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-300">
                                            {inCartQty} in cart
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-1 text-xs text-zinc-300">
                                        {meta.contents}
                                      </p>
                                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <p className="text-xs font-extrabold text-[#F5DC84]">
                                          {pack.priceLabel}
                                          <span className="ml-1.5 font-semibold text-zinc-400">
                                            &bull; {pack.countLabel}
                                          </span>
                                        </p>
                                        {!cartHasCombo && cartHasItems && (
                                          <span className="text-[10px] font-semibold text-emerald-300">
                                            Singles use extra-sticker rate
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAddCombo(
                                          pack.id,
                                          pack.selectedStyle
                                        )
                                      }
                                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                                        isAdded
                                          ? "bg-emerald-500 text-zinc-950"
                                          : "bg-[#D4AF37]/18 text-[#F5DC84] ring-1 ring-[#D4AF37]/50 hover:bg-[#D4AF37]/28"
                                      }`}
                                    >
                                      {isAdded ? (
                                        <>
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          <span>Added</span>
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="h-3.5 w-3.5" />
                                          <span>Add Pack</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-2.5">
                                    <span className="mr-1 text-[10px] font-bold tracking-wide text-zinc-400 uppercase">
                                      Car style:
                                    </span>
                                    {pack.styleOptions.map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          pack.onSelectStyle(opt.id)
                                        }
                                        className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
                                          pack.selectedStyle === opt.id
                                            ? "border-[#D4AF37] bg-[#D4AF37]/18 text-[#F5DC84]"
                                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}

                      {/* Right-Side Visual Showcase: Classic & Shield Previews */}
                      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-zinc-800/80 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.1),transparent_72%)] bg-zinc-900/40 p-2.5 sm:grid-cols-1 sm:gap-3 sm:p-3">
                        <div
                          className={`flex flex-col items-center rounded-xl border p-2 transition ${
                            activeComboStyleHighlight === "dark" ||
                            activeComboStyleHighlight === "mix"
                              ? "border-[#D4AF37]/60 bg-[#D4AF37]/[0.07] ring-1 ring-[#D4AF37]/30"
                              : "border-zinc-800/70 bg-zinc-950/60"
                          }`}
                        >
                          <div className="flex h-[108px] items-center justify-center sm:h-[126px]">
                            {comboClassicPreviewUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={comboClassicPreviewUrl}
                                alt="Classic Rectangle sticker preview"
                                className="h-full w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                              />
                            ) : (
                              <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                            )}
                          </div>
                          <span className="mt-1.5 text-[10px] font-extrabold text-zinc-200">
                            Classic
                          </span>
                          <span className="text-[9px] text-zinc-400">
                            Rectangle &bull; Car
                          </span>
                        </div>
                        <div
                          className={`flex flex-col items-center rounded-xl border p-2 transition ${
                            activeComboStyleHighlight === "shield" ||
                            activeComboStyleHighlight === "mix"
                              ? "border-[#D4AF37]/60 bg-[#D4AF37]/[0.07] ring-1 ring-[#D4AF37]/30"
                              : "border-zinc-800/70 bg-zinc-950/60"
                          }`}
                        >
                          <div className="flex h-[108px] items-center justify-center sm:h-[126px]">
                            {comboShieldPreviewUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={comboShieldPreviewUrl}
                                alt="Shield Badge sticker preview"
                                className="h-full w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                              />
                            ) : (
                              <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                            )}
                          </div>
                          <span className="mt-1.5 text-[10px] font-extrabold text-zinc-200">
                            Shield
                          </span>
                          <span className="text-[9px] text-zinc-400">
                            Car &amp; Bike
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Elevated Your Cart Drawer Section (hidden when empty) */}
                {stickerCart.length > 0 ? (
                  <div className="mt-5 border-t border-zinc-800 pt-5">
                    <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#12100A] shadow-[0_10px_28px_rgba(0,0,0,0.5)]">
                      <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/20 bg-[#D4AF37]/[0.09] px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <ShoppingBag className="h-3.5 w-3.5 text-[#D4AF37]" />
                          <span className="text-[11px] font-extrabold tracking-wider text-white uppercase">
                            Your Cart
                          </span>
                          <span className="rounded-full bg-zinc-950/70 px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                            {cartTotalStickers}{" "}
                            {cartTotalStickers === 1 ? "sticker" : "stickers"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-black text-[#F5DC84]">
                            ₹{cartTotalPrice}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutError(null);
                              setStickerCart([]);
                            }}
                            className="text-[10.5px] font-bold text-red-400 hover:text-red-300"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                      <div className="divide-y divide-zinc-800/80 px-4">
                        {priceStickerCartEntries(stickerCart).map((row) => (
                          <div
                            key={row.key}
                            className="flex items-center justify-between gap-3 py-3 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate font-bold text-zinc-100">
                                  {row.title}
                                </p>
                                {row.badge && (
                                  <span className="shrink-0 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#F5DC84]">
                                    {row.badge}
                                  </span>
                                )}
                              </div>
                              {row.contents && (
                                <p className="mt-0.5 text-[10px] text-zinc-400">
                                  {row.contents}
                                </p>
                              )}
                              <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">
                                <span className="font-bold text-[#F5DC84]">
                                  ₹{row.lineTotal}
                                </span>{" "}
                                ({row.unitNote})
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckoutError(null);
                                  setStickerCart((prev) =>
                                    prev
                                      .map((x, i) =>
                                        i === row.idx
                                          ? { ...x, qty: x.qty - 1 }
                                          : x
                                      )
                                      .filter((x) => x.qty > 0)
                                  );
                                }}
                                className="rounded border border-zinc-700 bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:text-white"
                              >
                                -
                              </button>
                              <span className="min-w-[16px] text-center font-mono font-bold text-white">
                                {row.entry.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = stickerCart.map((x, i) =>
                                    i === row.idx
                                      ? { ...x, qty: x.qty + 1 }
                                      : x
                                  );
                                  if (!canApplyCartEntries(next)) {
                                    setCheckoutError(
                                      "Max 50 stickers per order (and 20 per sticker design/size)."
                                    );
                                    return;
                                  }
                                  setCheckoutError(null);
                                  setStickerCart(next);
                                }}
                                className="rounded border border-zinc-700 bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:text-white"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckoutError(null);
                                  setStickerCart((prev) =>
                                    prev.filter((_, i) => i !== row.idx)
                                  );
                                }}
                                className="ml-1 text-zinc-500 hover:text-red-400"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-[#D4AF37]/20 bg-zinc-950/70 px-4 py-2.5">
                        {cartTotalPrice >= FREE_SHIPPING_MIN_SUBTOTAL ? (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>
                              FREE Standard Delivery unlocked! (up to ₹
                              {FREE_SHIPPING_MAX_DISCOUNT} off)
                            </span>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[10.5px]">
                              <span className="font-semibold text-zinc-300">
                                Add{" "}
                                <strong className="text-[#F5DC84]">
                                  ₹{FREE_SHIPPING_MIN_SUBTOTAL - cartTotalPrice}
                                </strong>{" "}
                                more for{" "}
                                <strong className="text-emerald-300">
                                  FREE Standard Delivery
                                </strong>{" "}
                                <span className="text-zinc-400">
                                  (up to ₹{FREE_SHIPPING_MAX_DISCOUNT} off)
                                </span>
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all duration-300"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round(
                                      (cartTotalPrice /
                                        FREE_SHIPPING_MIN_SUBTOTAL) *
                                        100
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-5 text-center text-[11px] text-zinc-400">
                    Bike ₹79 (extra ₹45) &bull; Car ₹99 (extra ₹60) &bull;{" "}
                    <span className="font-semibold text-emerald-300">
                      FREE Standard Delivery
                    </span>{" "}
                    (up to ₹{FREE_SHIPPING_MAX_DISCOUNT} off) on ₹
                    {FREE_SHIPPING_MIN_SUBTOTAL}+
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (stickerCart.length === 0) {
                      setStickerCart([
                        {
                          kind: "single",
                          template:
                            selectedOrderVehicleSize === "bike"
                              ? "shield"
                              : selectedOrderTemplate,
                          size: selectedOrderVehicleSize,
                          qty: selectedOrderQty,
                        },
                      ]);
                    }
                    goToStickerStep(privacyPlan?.isActive ? 3 : 2);
                  }}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] py-3.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
                >
                  <span>
                    {privacyPlan?.isActive
                      ? "Next: Delivery & Address"
                      : "Next: Privacy Shield"}{" "}
                    (
                    {cartTotalStickers > 0
                      ? cartTotalStickers
                      : selectedOrderQty}{" "}
                    sticker
                    {(cartTotalStickers > 0
                      ? cartTotalStickers
                      : selectedOrderQty) > 1
                      ? "s"
                      : ""}{" "}
                    &bull; ₹
                    {cartTotalStickers > 0
                      ? cartTotalPrice
                      : getSelectedSingleSubtotal(
                          selectedOrderVehicleSize,
                          selectedOrderQty
                        )}
                    )
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}

            {stickerStep === 2 && !privacyPlan?.isActive && (
              <>
                <div className="mt-4 rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#D4AF37]/12 via-zinc-900/90 to-zinc-950 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-[#D4AF37]" />
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          Protect Your Family&apos;s Vehicles with Privacy Shield
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-300">
                          One pack protects up to 8 family vehicles — lifetime
                          number privacy (Push &amp; WhatsApp forever) + masked
                          call credits.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-2">
                    {(
                      [
                        {
                          id: "",
                          name: "Skip — Free Direct Mode",
                          price: "₹0",
                          badge: "",
                          vehicles: "",
                          calls: "",
                          meta: "Your phone & WhatsApp number are visible to scanners",
                        },
                        {
                          id: "privacy_starter",
                          name: "Shield Plus",
                          price: "+₹99",
                          badge: "Recommended",
                          vehicles: "3 Family Vehicles",
                          calls: "20 Masked Calls",
                          meta: "Unanswered calls free",
                        },
                        {
                          id: "privacy_plus",
                          name: "Shield Pro",
                          price: "+₹199",
                          badge: "Most Popular",
                          vehicles: "5 Family Vehicles",
                          calls: "75 Masked Calls",
                          meta: "Unanswered calls free",
                        },
                        {
                          id: "privacy_pro",
                          name: "Shield Ultra",
                          price: "+₹449",
                          badge: "Best Value",
                          vehicles: "8 Family Vehicles",
                          calls: "200 Masked Calls",
                          meta: "Unanswered calls free",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = cartPrivacyAddon === opt.id;
                      const baseStickerSubtotal =
                        cartTotalStickers > 0
                          ? cartTotalPrice
                          : getSelectedSingleSubtotal(
                              selectedOrderVehicleSize,
                              selectedOrderQty
                            );
                      const optPrice =
                        opt.id === "privacy_starter"
                          ? 99
                          : opt.id === "privacy_plus"
                            ? 199
                            : opt.id === "privacy_pro"
                              ? 449
                              : 0;
                      const unlocksFreeDelivery =
                        optPrice > 0 &&
                        baseStickerSubtotal < FREE_SHIPPING_MIN_SUBTOTAL &&
                        baseStickerSubtotal + optPrice >=
                          FREE_SHIPPING_MIN_SUBTOTAL;
                      return (
                        <button
                          key={opt.id || "none"}
                          type="button"
                          onClick={() => setCartPrivacyAddon(opt.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37]/18 text-white"
                              : "border-zinc-800 bg-zinc-950/75 text-zinc-300 hover:border-zinc-700"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold">
                                {opt.name}
                              </span>
                              {opt.badge && (
                                <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                                  {opt.badge}
                                </span>
                              )}
                              {unlocksFreeDelivery && (
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                  Unlocks FREE Delivery
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              {opt.calls ? (
                                <>
                                  {opt.vehicles} &bull;{" "}
                                  <strong className="font-extrabold text-white">
                                    {opt.calls}
                                  </strong>{" "}
                                  &bull; {opt.meta}
                                </>
                              ) : (
                                opt.meta
                              )}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-black text-[#D4AF37]">
                            {opt.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => goToStickerStep(1)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStickerStep(3)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D4AF37] py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
                  >
                    <span>
                      Next: Delivery &amp; Address (₹
                      {(cartTotalStickers > 0
                        ? cartTotalPrice
                        : getSelectedSingleSubtotal(
                            selectedOrderVehicleSize,
                            selectedOrderQty
                          )) +
                        (cartPrivacyAddon === "privacy_starter"
                          ? 99
                          : cartPrivacyAddon === "privacy_plus"
                            ? 199
                            : cartPrivacyAddon === "privacy_pro"
                              ? 449
                              : 0)}
                      )
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {stickerStep === 3 && (() => {
              const stickerSubtotal =
                cartTotalStickers > 0
                  ? cartTotalPrice
                  : getSelectedSingleSubtotal(
                      selectedOrderVehicleSize,
                      selectedOrderQty
                    );
              const addonPrice =
                !privacyPlan?.isActive && cartPrivacyAddon === "privacy_starter"
                  ? 99
                  : !privacyPlan?.isActive &&
                      cartPrivacyAddon === "privacy_plus"
                    ? 199
                    : !privacyPlan?.isActive &&
                        cartPrivacyAddon === "privacy_pro"
                      ? 449
                      : 0;
              const itemsSubtotal = stickerSubtotal + addonPrice;
              const quoteOptions =
                shipQuote?.options && shipQuote.options.length > 0
                  ? shipQuote.options
                  : selectedShippingOption
                    ? [selectedShippingOption]
                    : [];
              const stdRawFee =
                quoteOptions.find((o) => o.speed === "standard")?.shippingFee ??
                selectedShippingOption?.shippingFee ??
                0;
              const selectedDiscountInfo = selectedShippingOption
                ? getDiscountedShipping(
                    selectedShippingOption.shippingFee,
                    stdRawFee,
                    itemsSubtotal
                  )
                : null;
              const grandTotal =
                selectedDiscountInfo !== null
                  ? itemsSubtotal + selectedDiscountInfo.finalFee
                  : null;

              const handleReviewOrder = () => {
                const phoneDigits = shipPhone.replace(/\D/g, "");
                const phoneTail =
                  phoneDigits.length >= 10
                    ? phoneDigits.slice(-10)
                    : phoneDigits;
                if (!/^\d{6}$/.test(shipPincode.trim())) {
                  setCheckoutError(
                    "Please enter a valid 6-digit Indian pincode."
                  );
                  return;
                }
                if (
                  !shipQuote ||
                  !shipQuote.deliverable ||
                  !selectedShippingOption
                ) {
                  setCheckoutError(
                    "Please wait for a serviceable delivery rate for your pincode."
                  );
                  return;
                }
                if (!shipName.trim()) {
                  setCheckoutError("Please enter the recipient's full name.");
                  return;
                }
                if (!/^[6-9]\d{9}$/.test(phoneTail)) {
                  setCheckoutError(
                    "Please enter a valid 10-digit Indian WhatsApp / mobile number for delivery updates."
                  );
                  return;
                }
                if (
                  !shipAddress.trim() ||
                  !shipCity.trim() ||
                  !shipState.trim()
                ) {
                  setCheckoutError(
                    "Please enter your complete delivery address, city, and state."
                  );
                  return;
                }
                goToStickerStep(4);
              };

              return (
              <>
                {/* Selected Summary Pill */}
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-[11px]">
                  <span className="truncate font-bold text-zinc-200">
                    {stickerCart.length > 0
                      ? stickerCart
                          .map((c) => {
                            if (c.kind === "combo") {
                              const styleLabel = getComboDisplayMeta(
                                c.comboId,
                                c.comboStyle,
                                c.qty
                              ).label;
                              const packTitle =
                                c.comboId === "car_bike"
                                  ? "Car + Bike"
                                  : c.comboId === "family_4_car"
                                    ? "Family 4-Car"
                                    : "Family Combo";
                              return `${c.qty}× ${packTitle} (${styleLabel})`;
                            }
                            const effectiveTpl =
                              c.size === "bike" ? "shield" : c.template;
                            return `${c.qty}× ${effectiveTpl === "shield" ? "Shield" : "Classic"} (${c.size === "bike" ? "Bike" : "Car"})`;
                          })
                          .join(", ")
                      : `${selectedOrderQty}× ${selectedOrderVehicleSize === "bike" || selectedOrderTemplate === "shield" ? "Shield" : "Classic"} (${selectedOrderVehicleSize === "bike" ? "Bike" : "Car"})`}
                    {!privacyPlan?.isActive && cartPrivacyAddon && (
                      <span className="ml-1.5 text-[#D4AF37]">
                        +{" "}
                        {cartPrivacyAddon === "privacy_starter"
                          ? "Shield Plus (₹99)"
                          : cartPrivacyAddon === "privacy_plus"
                            ? "Shield Pro (₹199)"
                            : "Shield Ultra (₹449)"}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      goToStickerStep(privacyPlan?.isActive ? 1 : 2)
                    }
                    className="shrink-0 font-bold text-[#D4AF37] underline"
                  >
                    Change
                  </button>
                </div>

                {/* Pincode Delivery Check & Speed Selection */}
                <div className="mt-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-zinc-300">
                      Delivery Pincode &amp; Speed
                    </label>
                    {quotingShipping && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#D4AF37]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Checking live rates...
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={shipPincode}
                      onChange={(e) => {
                        setShipPincode(e.target.value.replace(/\D/g, ""));
                        setShipQuote(null);
                        setQuoteError(null);
                      }}
                      placeholder="6-digit pincode (e.g. 110024)"
                      className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-[#D4AF37] sm:text-xs"
                    />
                    <button
                      type="button"
                      disabled={quotingShipping || shipPincode.trim().length < 6}
                      onClick={handleCheckShippingQuote}
                      className="shrink-0 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-700 disabled:opacity-50"
                    >
                      {quotingShipping
                        ? "..."
                        : shipQuote
                          ? "Recheck"
                          : "Check"}
                    </button>
                  </div>
                  {quoteError && (
                    <p className="mt-2 text-[11px] text-red-400">
                      {quoteError}
                    </p>
                  )}
                  {shipQuote && !shipQuote.deliverable && (
                    <div className="mt-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-semibold text-red-300">
                      Sorry, pincode {shipPincode} is not serviceable for
                      physical delivery.
                    </div>
                  )}
                  {shipQuote?.deliverable && (
                    <>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {quoteOptions.map((opt) => {
                          const active =
                            selectedShippingOption?.speed === opt.speed;
                          const isFast = opt.speed === "express";
                          const { finalFee, discount } = getDiscountedShipping(
                            opt.shippingFee,
                            stdRawFee,
                            itemsSubtotal
                          );
                          return (
                            <button
                              key={opt.speed}
                              type="button"
                              onClick={() => setDeliverySpeed(opt.speed)}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                                active
                                  ? "border-[#D4AF37] bg-[#D4AF37]/12 text-white"
                                  : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {isFast ? (
                                    <Zap className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                                  ) : (
                                    <Truck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                  )}
                                  <span className="truncate text-xs font-extrabold">
                                    {opt.label}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-[10.5px] text-zinc-400">
                                  {formatEta(opt.etaDays)} &bull; {opt.courier}
                                </p>
                                {discount > 0 && finalFee > 0 && (
                                  <p className="mt-0.5 text-[10px] font-semibold text-emerald-300">
                                    ₹{discount} off applied
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0 text-right">
                                {discount > 0 ? (
                                  <div className="flex flex-col items-end">
                                    <span className="text-[10.5px] text-zinc-500 line-through">
                                      ₹{opt.shippingFee}
                                    </span>
                                    <span
                                      className={`text-sm font-black ${
                                        finalFee === 0
                                          ? "text-emerald-400"
                                          : "text-[#F5DC84]"
                                      }`}
                                    >
                                      {finalFee === 0
                                        ? "FREE"
                                        : `₹${finalFee}`}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-sm font-black text-[#F5DC84]">
                                    ₹{opt.shippingFee}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {itemsSubtotal < FREE_SHIPPING_MIN_SUBTOTAL && (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-[10.5px]">
                          <span className="text-zinc-300">
                            Add{" "}
                            <strong className="text-[#F5DC84]">
                              ₹{FREE_SHIPPING_MIN_SUBTOTAL - itemsSubtotal}
                            </strong>{" "}
                            more for{" "}
                            <strong className="text-emerald-300">
                              FREE Standard Delivery
                            </strong>{" "}
                            (up to ₹{FREE_SHIPPING_MAX_DISCOUNT} off)
                          </span>
                          <button
                            type="button"
                            onClick={() => goToStickerStep(1)}
                            className="shrink-0 font-bold text-[#D4AF37] underline"
                          >
                            Add items
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold text-zinc-300">
                        Recipient Full Name{" "}
                        <span className="text-red-400">*</span>
                      </span>
                      <input
                        type="text"
                        required
                        value={shipName}
                        onChange={(e) => setShipName(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37] sm:py-2 sm:text-xs"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold text-zinc-300">
                        WhatsApp / Mobile Number{" "}
                        <span className="text-red-400">*</span>
                      </span>
                      <div className="flex items-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 focus-within:border-[#D4AF37]">
                        <span className="border-r border-zinc-800 bg-zinc-950/80 px-2.5 py-2.5 text-xs font-extrabold text-zinc-300 sm:py-2">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          maxLength={10}
                          value={shipPhone}
                          onChange={(e) =>
                            setShipPhone(
                              e.target.value.replace(/\D/g, "").slice(0, 10)
                            )
                          }
                          placeholder="9876543210"
                          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-white outline-none sm:py-2 sm:text-xs"
                        />
                      </div>
                    </label>
                  </div>
                  {shipPhone.length > 0 && !/^[6-9]\d{9}$/.test(shipPhone) ? (
                    <p className="text-[11px] font-semibold text-amber-300">
                      Enter a valid 10-digit Indian mobile number (starts with
                      6–9) for WhatsApp order &amp; delivery updates.
                    </p>
                  ) : (
                    <p className="text-[10.5px] text-zinc-400">
                      Mandatory &mdash; order confirmation &amp; tracking updates
                      are sent to this WhatsApp number.
                    </p>
                  )}
                  <input
                    type="text"
                    value={shipAddress}
                    onChange={(e) => setShipAddress(e.target.value)}
                    placeholder="House / Flat, Street, Landmark"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37] sm:py-2 sm:text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={shipCity}
                      onChange={(e) => setShipCity(e.target.value)}
                      placeholder="City"
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37] sm:py-2 sm:text-xs"
                    />
                    <input
                      type="text"
                      value={shipState}
                      onChange={(e) => setShipState(e.target.value)}
                      placeholder="State"
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37] sm:py-2 sm:text-xs"
                    />
                  </div>
                </div>

                <div className="sticky bottom-0 mt-4 flex items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-950/95 pt-3 pb-1 backdrop-blur-sm sm:static sm:mt-5 sm:pt-4 sm:pb-0">
                  <button
                    type="button"
                    onClick={() =>
                      goToStickerStep(privacyPlan?.isActive ? 1 : 2)
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 px-3.5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-400">
                      {selectedShippingOption
                        ? `Total (${selectedShippingOption.speed === "express" ? "Fast" : "Standard"})`
                        : "Subtotal"}
                    </p>
                    <p className="text-base font-black text-white">
                      {grandTotal !== null
                        ? `₹${grandTotal}`
                        : `₹${itemsSubtotal}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={
                      quotingShipping ||
                      !shipQuote ||
                      !shipQuote.deliverable ||
                      !selectedShippingOption
                    }
                    onClick={handleReviewOrder}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
              );
            })()}

            {stickerStep === 4 && (() => {
              const effectiveEntries: StickerCartEntry[] =
                stickerCart.length > 0
                  ? stickerCart
                  : [
                      {
                        kind: "single",
                        template:
                          selectedOrderVehicleSize === "bike"
                            ? "shield"
                            : selectedOrderTemplate,
                        size: selectedOrderVehicleSize,
                        qty: selectedOrderQty,
                      },
                    ];
              const itemizedStickers =
                priceStickerCartEntries(effectiveEntries);
              const stickerSubtotal = itemizedStickers.reduce(
                (sum, item) => sum + item.lineTotal,
                0
              );
              const addonPrice =
                !privacyPlan?.isActive && cartPrivacyAddon === "privacy_starter"
                  ? 99
                  : !privacyPlan?.isActive &&
                      cartPrivacyAddon === "privacy_plus"
                    ? 199
                    : !privacyPlan?.isActive &&
                        cartPrivacyAddon === "privacy_pro"
                      ? 449
                      : 0;
              const addonName =
                cartPrivacyAddon === "privacy_starter"
                  ? "Shield Plus"
                  : cartPrivacyAddon === "privacy_plus"
                    ? "Shield Pro"
                    : cartPrivacyAddon === "privacy_pro"
                      ? "Shield Ultra"
                      : "";
              const itemsSubtotal = stickerSubtotal + addonPrice;
              const stdRawFee =
                shipQuote?.options?.find((o) => o.speed === "standard")
                  ?.shippingFee ??
                selectedShippingOption?.shippingFee ??
                0;
              const shippingInfo = selectedShippingOption
                ? getDiscountedShipping(
                    selectedShippingOption.shippingFee,
                    stdRawFee,
                    itemsSubtotal
                  )
                : { finalFee: 0, discount: 0 };
              const grandTotal = itemsSubtotal + shippingInfo.finalFee;

              return (
                <>
                  {/* Delivering To Summary */}
                  <div className="mt-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold tracking-wide text-zinc-200 uppercase">
                        Delivering To
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStickerStep(3)}
                        className="text-[11px] font-bold text-[#D4AF37] underline"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="mt-1.5 font-bold text-white">
                      {shipName.trim()}{" "}
                      <span className="font-normal text-zinc-400">
                        &bull; {shipPhone.trim()}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                      {shipAddress.trim()}, {shipCity.trim()},{" "}
                      {shipState.trim()} - {shipPincode.trim()}
                    </p>
                    {selectedShippingOption && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-1 text-[10.5px] font-bold text-[#F5DC84]">
                        {selectedShippingOption.speed === "express" ? (
                          <Zap className="h-3 w-3" />
                        ) : (
                          <Truck className="h-3 w-3" />
                        )}
                        <span>
                          {selectedShippingOption.label} &bull;{" "}
                          {formatEta(selectedShippingOption.etaDays)} &bull;{" "}
                          {selectedShippingOption.courier}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Unique Item-Wise Invoice Card */}
                  <div className="mt-3 rounded-2xl border border-zinc-800 bg-zinc-900/55 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-zinc-200 uppercase">
                        <Receipt className="h-3.5 w-3.5 text-[#D4AF37]" />
                        <span>Order Summary</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStickerStep(1)}
                        className="text-[11px] font-bold text-[#D4AF37] underline"
                      >
                        Edit Items
                      </button>
                    </div>
                    <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                      {itemizedStickers.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-zinc-100">
                                {item.title}
                              </p>
                              {item.badge && (
                                <span className="shrink-0 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#F5DC84]">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[10.5px] text-zinc-400">
                              {item.invoiceMeta}
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-white">
                            ₹{item.lineTotal}
                          </span>
                        </div>
                      ))}
                      {addonPrice > 0 && (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-zinc-100">
                              Privacy Shield &middot; {addonName}
                            </p>
                            <p className="text-[10.5px] text-zinc-400">
                              One-time activation
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-white">
                            ₹{addonPrice}
                          </span>
                        </div>
                      )}
                      {selectedShippingOption && (
                        <div className="flex items-start justify-between gap-3 border-t border-dashed border-zinc-800 pt-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-zinc-300">
                              {selectedShippingOption.label}
                            </p>
                            <p className="text-[10.5px] text-zinc-400">
                              {formatEta(selectedShippingOption.etaDays)} &bull;{" "}
                              {selectedShippingOption.courier}
                            </p>
                            {shippingInfo.discount > 0 && (
                              <p className="mt-0.5 text-[10px] font-semibold text-emerald-300">
                                {shippingInfo.finalFee === 0
                                  ? "FREE Standard Delivery applied"
                                  : `₹${shippingInfo.discount} delivery discount applied`}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            {shippingInfo.discount > 0 ? (
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[10.5px] text-zinc-500 line-through">
                                  ₹{selectedShippingOption.shippingFee}
                                </span>
                                <span
                                  className={`font-bold ${
                                    shippingInfo.finalFee === 0
                                      ? "text-emerald-400"
                                      : "text-white"
                                  }`}
                                >
                                  {shippingInfo.finalFee === 0
                                    ? "FREE"
                                    : `₹${shippingInfo.finalFee}`}
                                </span>
                              </div>
                            ) : (
                              <span className="font-bold text-white">
                                ₹{selectedShippingOption.shippingFee}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-baseline justify-between border-t border-zinc-800 pt-2.5">
                      <div>
                        <p className="text-xs font-extrabold text-white">
                          Total Payable
                        </p>
                        <p className="text-[10px] text-zinc-400">
                          Final price &bull; incl. all taxes
                        </p>
                      </div>
                      <p className="text-lg font-black text-[#F5DC84]">
                        ₹{grandTotal}
                      </p>
                    </div>
                  </div>

                  {/* How Delivered Physical Sticker Connects Reassurance Box */}
                  <div className="mt-3 rounded-2xl border border-[#D4AF37]/25 bg-[#D4AF37]/[0.06] px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-300">
                    <p className="font-extrabold text-[#F5DC84]">
                      How your physical sticker links on delivery:
                    </p>
                    <p className="mt-0.5">
                      Stickers ship pre-printed &amp; ready to activate. When
                      delivered, just <strong className="text-white">scan the QR</strong>{" "}
                      with your phone camera to{" "}
                      <strong className="text-white">
                        {tags.length > 0
                          ? "link to your existing vehicle (keep both or replace your digital QR in 1 tap)"
                          : "register your vehicle in 30 seconds"}
                      </strong>
                      . Never uses an extra vehicle limit.
                    </p>
                  </div>

                  <div className="sticky bottom-0 mt-4 flex items-center gap-2.5 border-t border-zinc-800 bg-zinc-950/95 pt-3 pb-1 backdrop-blur-sm sm:static sm:mt-5 sm:pt-4 sm:pb-0">
                    <button
                      type="button"
                      disabled={checkoutLoadingKind !== null}
                      onClick={() => goToStickerStep(3)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 px-4 py-3 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        checkoutLoadingKind !== null ||
                        !shipQuote?.deliverable ||
                        !selectedShippingOption
                      }
                      onClick={() => handleRazorpayCheckout("sticker_custom")}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                    >
                      {checkoutLoadingKind === "sticker_custom" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      <span>
                        {checkoutLoadingKind === "sticker_custom"
                          ? "Opening Payment..."
                          : `Pay ₹${grandTotal}`}
                      </span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
      {/* QR Slot Top-Ups Modal (Available to Free & Paid users) */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#D4AF37]/25 bg-zinc-950 shadow-[0_24px_80px_-20px_rgba(212,175,55,0.22)] sm:rounded-3xl">
            {/* Golden Gradient Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/22 via-[#D4AF37]/10 to-zinc-950 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] ring-1 ring-[#D4AF37]/40">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight text-white sm:text-lg">
                    Add Extra Vehicle Slots
                  </h3>
                  <p className="mt-0.5 text-[11px] text-zinc-300/85">
                    Using{" "}
                    {privacyPlan?.usedQrSlots ??
                      new Set(tags.map((t) => t.vehicleNumber || t.tagCode))
                        .size}{" "}
                    of {privacyPlan?.maxQrSlots ?? 2} Vehicle Slots &bull; Up to
                    2 QRs/vehicle &bull; Never expire
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewingPackKind(null);
                  setQrModalOpen(false);
                }}
                className="rounded-full bg-zinc-900/70 p-1.5 text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain p-5 sm:p-6">
            {!reviewingPackKind && (privacyPlan?.usedQrSlots ??
              new Set(tags.map((t) => t.vehicleNumber || t.tagCode)).size) >=
              (privacyPlan?.maxQrSlots ?? 2) && (
              <div className="mb-3 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-xs text-zinc-200">
                <p className="font-bold text-[#D4AF37]">
                  All {privacyPlan?.maxQrSlots ?? 2} Vehicle Slots are in use
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-300">
                  Add extra Vehicle Slots below, or{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setReviewingPackKind(null);
                      setQrModalOpen(false);
                      setPlansModalTab("plans");
                      setPlansModalOpen(true);
                    }}
                    className="font-bold text-[#D4AF37] underline"
                  >
                    upgrade your Privacy Shield pack
                  </button>{" "}
                  for more vehicle slots + masked calls.
                </p>
              </div>
            )}

            {checkoutError && (
              <p className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {checkoutError}
              </p>
            )}

            {reviewingPackKind ? (
              <DigitalPackInvoice
                packKind={reviewingPackKind}
                loading={checkoutLoadingKind === reviewingPackKind}
                onBack={() => {
                  setCheckoutError(null);
                  setReviewingPackKind(null);
                }}
                onConfirmPay={() => handleRazorpayCheckout(reviewingPackKind)}
              />
            ) : (
            <div className="space-y-2.5">
              {[
                {
                  kind: "qr_topup_49",
                  count: "+2",
                  title: "Vehicle Slots",
                  detail: "Up to 4 extra QR tags • Free & Privacy modes",
                  mrp: "₹69",
                  price: "₹49",
                  tag: "Save ₹20",
                  featured: false,
                },
                {
                  kind: "qr_topup_99",
                  count: "+5",
                  title: "Vehicle Slots",
                  detail: "Up to 10 extra QR tags • Free & Privacy modes",
                  mrp: "₹149",
                  price: "₹99",
                  tag: "Best Value",
                  featured: true,
                },
              ].map((slotPack) => (
                <button
                  key={slotPack.kind}
                  type="button"
                  disabled={checkoutLoadingKind !== null}
                  onClick={() => {
                    setCheckoutError(null);
                    setReviewingPackKind(slotPack.kind);
                  }}
                  className={`group flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition duration-200 hover:-translate-y-0.5 disabled:opacity-50 ${
                    slotPack.featured
                      ? "border-[#D4AF37]/60 bg-gradient-to-r from-[#D4AF37]/14 via-zinc-900/90 to-zinc-950 shadow-[0_0_20px_-10px_rgba(212,175,55,0.45)] hover:border-[#D4AF37]"
                      : "border-zinc-800 bg-zinc-900/60 hover:border-[#D4AF37]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xl font-black leading-none ${
                          slotPack.featured ? "text-[#D4AF37]" : "text-white"
                        }`}
                      >
                        {slotPack.count}
                      </span>
                      <span className="text-sm font-extrabold text-white">
                        {slotPack.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          slotPack.featured
                            ? "bg-[#D4AF37] text-zinc-950"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {slotPack.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {slotPack.detail}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <span className="block text-[11px] leading-none text-zinc-500 line-through">
                        {slotPack.mrp}
                      </span>
                      <span className="text-lg font-black text-white">
                        {slotPack.price}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                        slotPack.featured
                          ? "bg-[#D4AF37] text-zinc-950 group-hover:bg-[#e8c755]"
                          : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-zinc-950"
                      }`}
                    >
                      {checkoutLoadingKind === slotPack.kind ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <>
                          <CreditCard className="h-3 w-3" />
                          <span>Buy</span>
                        </>
                      )}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Payment / Activation Success Modal */}
      {activationSuccess && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div
            className={`w-full rounded-3xl border border-emerald-500/40 bg-zinc-950 p-6 text-center shadow-2xl ${
              activationSuccess.showSaveCallerCard &&
              (activationSuccess.callerNumber || privacyPlan?.maskedCallerNumber)
                ? "max-w-md"
                : "max-w-sm"
            }`}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            </div>
            <h3 className="mt-4 text-lg font-black text-white">
              {activationSuccess.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              {activationSuccess.subtitle}
            </p>
            {activationSuccess.showSaveCallerCard &&
              (activationSuccess.callerNumber ||
                privacyPlan?.maskedCallerNumber) && (
                <div className="mt-4 text-left">
                  <SafeCallerContactCard
                    compact
                    callerNumber={
                      activationSuccess.callerNumber ||
                      privacyPlan?.maskedCallerNumber ||
                      ""
                    }
                    vcardUrl={
                      activationSuccess.callerVcardUrl ||
                      privacyPlan?.callerVcardUrl
                    }
                  />
                </div>
              )}
            <button
              type="button"
              onClick={() => {
                setActivationSuccess(null);
                setPlansModalOpen(false);
              }}
              className="mt-5 w-full rounded-full bg-[#D4AF37] py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
            >
              Done
            </button>
          </div>
        </div>
      )}
      {/* DND Mode Timer Bottomsheet */}
      {dndModalVehicle && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Enable DND Mode
                  </h3>
                  <p className="text-[11px] font-semibold text-indigo-300">
                    {dndModalVehicle.label}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDndModalVehicle(null)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              Temporarily pauses parking alerts &amp; calls for all QRs on this
              vehicle. Auto-resumes when the timer ends (Emergency ICE stays
              visible).
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {DND_OPTIONS.map((opt) => {
                const active = dndMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setDndMinutes(opt.minutes)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                      active
                        ? "border-indigo-400 bg-indigo-500/20 text-white"
                        : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDndModalVehicle(null)}
                className="rounded-full border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingDnd}
                onClick={() =>
                  handleSetVehicleDnd(dndModalVehicle, dndMinutes)
                }
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-indigo-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-400 disabled:opacity-50"
              >
                {savingDnd ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
                <span>
                  Turn On DND (
                  {DND_OPTIONS.find((o) => o.minutes === dndMinutes)?.label})
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      <TagHistoryModal
        open={historyModalOpen}
        initialTab={historyInitialTab}
        onClose={() => setHistoryModalOpen(false)}
        orders={privacyPlan?.orders ?? []}
        tags={tags}
      />
    </AwarenessShell>
  );
}

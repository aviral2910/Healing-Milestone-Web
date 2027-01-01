"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  History,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  PhoneCall,
  Receipt,
  Share2,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { buildSupportWhatsAppUrl } from "@/lib/supportConfig";
import {
  buildOrderReceiptText,
  openOrderInvoicePrint,
} from "@/lib/orderInvoice";

export interface HistoryOrderItem {
  id: string;
  orderKind: string;
  label: string;
  category: string;
  amountPaise?: number;
  shippingPaise: number;
  totalPaise: number;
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
}

export interface HistoryTagItem {
  tagCode: string;
  vehicleNumber?: string | null;
  vehicleLabel: string;
  alerts: Array<{
    id: string;
    reason: string;
    reasonLabel: string;
    message?: string | null;
    createdAt?: string | null;
  }>;
}

type HistoryTab = "purchases" | "activity";
type PurchaseFilter = "all" | "privacy" | "topup" | "qr_topup" | "sticker";
type ActivityFilter = "all" | "calls" | "alerts";

function formatInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function categoryMeta(category: string): {
  label: string;
  pill: string;
  icon: "shield" | "phone" | "car" | "package" | "card";
} {
  switch (category) {
    case "privacy":
      return {
        label: "Privacy Plan",
        pill: "border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F5DC84]",
        icon: "shield",
      };
    case "topup":
      return {
        label: "Call Credits",
        pill: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
        icon: "phone",
      };
    case "qr_topup":
      return {
        label: "Vehicle Slots",
        pill: "border-sky-500/35 bg-sky-500/12 text-sky-300",
        icon: "car",
      };
    case "sticker":
      return {
        label: "Sticker Order",
        pill: "border-violet-500/35 bg-violet-500/12 text-violet-300",
        icon: "package",
      };
    default:
      return {
        label: "Purchase",
        pill: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
        icon: "card",
      };
  }
}

function isCallEvent(reason: string, message?: string | null): boolean {
  if (reason === "masked_call") return true;
  const msg = (message || "").toLowerCase();
  return msg.includes("masked voice call") || msg.includes("masked call");
}

export function TagHistoryModal({
  open,
  initialTab = "purchases",
  onClose,
  orders,
  tags,
}: {
  open: boolean;
  initialTab?: HistoryTab;
  onClose: () => void;
  orders: HistoryOrderItem[];
  tags: HistoryTagItem[];
}) {
  const [tab, setTab] = useState<HistoryTab>(initialTab);
  const [purchaseFilter, setPurchaseFilter] = useState<PurchaseFilter>("all");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedOrderId, setSharedOrderId] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      const firstSticker = orders.find((o) => o.category === "sticker");
      if (firstSticker) {
        setExpandedOrderIds((prev) =>
          Object.keys(prev).length === 0 ? { [firstSticker.id]: true } : prev
        );
      }
    }
  }, [open, initialTab, orders]);

  const allActivities = useMemo(() => {
    const rows: Array<{
      id: string;
      tagCode: string;
      vehicleNumber?: string | null;
      vehicleLabel: string;
      reason: string;
      reasonLabel: string;
      message?: string | null;
      createdAt?: string | null;
      isCall: boolean;
    }> = [];
    for (const t of tags) {
      for (const a of t.alerts || []) {
        rows.push({
          id: `${t.tagCode}-${a.id}`,
          tagCode: t.tagCode,
          vehicleNumber: t.vehicleNumber,
          vehicleLabel: t.vehicleLabel,
          reason: a.reason,
          reasonLabel: a.reasonLabel,
          message: a.message,
          createdAt: a.createdAt,
          isCall: isCallEvent(a.reason, a.message),
        });
      }
    }
    rows.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
    return rows;
  }, [tags]);

  const filteredOrders = useMemo(() => {
    if (purchaseFilter === "all") return orders;
    return orders.filter((o) => o.category === purchaseFilter);
  }, [orders, purchaseFilter]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === "all") return allActivities;
    if (activityFilter === "calls") return allActivities.filter((a) => a.isCall);
    return allActivities.filter((a) => !a.isCall);
  }, [allActivities, activityFilter]);

  const handleCopy = (val: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(val);
      setCopiedId(val);
      setTimeout(() => setCopiedId((prev) => (prev === val ? null : prev)), 1800);
    }
  };

  const handleShareReceipt = async (order: HistoryOrderItem) => {
    const text = buildOrderReceiptText(order);
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: `Healing Milestones Receipt — ${order.label}`,
          text,
        });
        setSharedOrderId({ id: order.id, label: "Shared" });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setSharedOrderId({ id: order.id, label: "Copied" });
      }
      setTimeout(
        () => setSharedOrderId((prev) => (prev?.id === order.id ? null : prev)),
        1800
      );
    } catch {
      // User dismissed share dialog — ignore
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-[#0D0D10] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/90 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#D4AF37]">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Tag History &amp; Receipts
              </h2>
              <p className="text-[11px] text-zinc-400">
                Plans, call top-ups, sticker orders &amp; scan activity
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-800/80 px-5 py-3">
          <button
            type="button"
            onClick={() => setTab("purchases")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === "purchases"
                ? "bg-[#D4AF37] text-zinc-950"
                : "border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Purchases ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("activity")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === "activity"
                ? "bg-[#D4AF37] text-zinc-950"
                : "border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Calls &amp; Alerts ({allActivities.length})</span>
          </button>
        </div>

        {/* Sub-filters */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-800/60 bg-zinc-950/40 px-5 py-2.5">
          {tab === "purchases"
            ? (
                [
                  { id: "all", label: "All" },
                  { id: "privacy", label: "Plans" },
                  { id: "topup", label: "Call Credits" },
                  { id: "qr_topup", label: "Vehicle Slots" },
                  { id: "sticker", label: "Stickers" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPurchaseFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    purchaseFilter === f.id
                      ? "border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F5DC84]"
                      : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {f.label}
                </button>
              ))
            : (
                [
                  { id: "all", label: "All Activity" },
                  { id: "calls", label: "Masked Calls" },
                  { id: "alerts", label: "Parking & Alerts" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActivityFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    activityFilter === f.id
                      ? "border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F5DC84]"
                      : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
        </div>

        {/* Scrollable List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === "purchases" ? (
            filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-10 text-center">
                <CreditCard className="mx-auto h-8 w-8 text-zinc-600" />
                <p className="mt-2.5 text-sm font-bold text-zinc-300">
                  No purchases found
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Your Privacy Shield plans, call credit top-ups, and sticker
                  orders will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((o) => {
                  const meta = categoryMeta(o.category);
                  const paymentRef = o.razorpayPaymentId || o.razorpayOrderId;
                  return (
                    <div
                      key={o.id}
                      className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-3.5 transition hover:border-zinc-700"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.pill}`}
                          >
                            {meta.icon === "shield" ? (
                              <ShieldCheck className="h-4 w-4" />
                            ) : meta.icon === "phone" ? (
                              <Phone className="h-4 w-4" />
                            ) : meta.icon === "car" ? (
                              <Car className="h-4 w-4" />
                            ) : meta.icon === "package" ? (
                              <Package className="h-4 w-4" />
                            ) : (
                              <CreditCard className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.pill}`}
                              >
                                {meta.label}
                              </span>
                              {o.category === "sticker" &&
                                o.fulfillmentStatus &&
                                o.fulfillmentStatus !== "n/a" &&
                                (() => {
                                  const st = o.fulfillmentStatus.toLowerCase();
                                  const badge =
                                    st === "pending"
                                      ? {
                                          label: "Order Confirmed • Preparing",
                                          cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
                                        }
                                      : st === "printed"
                                        ? {
                                            label: "Printed • Packing",
                                            cls: "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F5DC84]",
                                          }
                                        : st === "shipped"
                                          ? {
                                              label: "Shipped",
                                              cls: "border-emerald-500/40 bg-emerald-500/12 text-emerald-300",
                                            }
                                          : st === "delivered"
                                            ? {
                                                label: "Delivered",
                                                cls: "border-emerald-500/45 bg-emerald-500/15 text-emerald-300",
                                              }
                                            : {
                                                label: o.fulfillmentStatus,
                                                cls: "border-zinc-700 bg-zinc-900 text-zinc-200 uppercase",
                                              };
                                  return (
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                                    >
                                      {badge.label}
                                    </span>
                                  );
                                })()}
                            </div>
                            <p className="mt-1 text-xs font-extrabold text-white sm:text-sm">
                              {o.label}
                              {o.tagCode ? ` • ${o.tagCode}` : ""}
                            </p>
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              {formatDateTime(o.createdAt)}
                              {o.shippingPaise > 0
                                ? ` • Includes ${formatInr(o.shippingPaise)} shipping`
                                : o.category === "sticker"
                                  ? " • Free delivery"
                                  : ""}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-sm font-extrabold text-[#F5DC84]">
                            {formatInr(o.totalPaise)}
                          </p>
                          <p className="text-[10px] font-semibold text-emerald-400 uppercase">
                            Paid
                          </p>
                        </div>
                      </div>

                      {/* Toggleable Itemized Price Breakup / Receipt */}
                      {(() => {
                        const isExpanded = Boolean(expandedOrderIds[o.id]);
                        const items =
                          o.orderItems && o.orderItems.length > 0
                            ? o.orderItems
                            : [];
                        const hasShipping =
                          o.category === "sticker" || o.shippingPaise > 0;
                        const hasAddress = Boolean(
                          o.recipientName || o.addressLine || o.pincode
                        );
                        return (
                          <div className="mt-2.5 border-t border-zinc-800/70 pt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedOrderIds((prev) => ({
                                    ...prev,
                                    [o.id]: !prev[o.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#D4AF37] hover:text-[#F5DC84]"
                              >
                                <Receipt className="h-3.5 w-3.5" />
                                <span>
                                  {isExpanded
                                    ? "Hide Price Breakup"
                                    : "View Price Breakup"}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openOrderInvoicePrint(o)}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-1 text-[10.5px] font-bold text-[#F5DC84] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/20"
                                  title="Open printable receipt / Save as PDF"
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Invoice</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleShareReceipt(o)}
                                  className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/90 px-2.5 py-1 text-[10.5px] font-bold text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                                  title="Share or copy payment receipt"
                                >
                                  {sharedOrderId?.id === o.id ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      <span className="text-emerald-300">
                                        {sharedOrderId.label}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Share2 className="h-3 w-3" />
                                      <span>Share</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="mt-2 rounded-xl border border-zinc-800 bg-zinc-900/55 p-3 text-[11px] space-y-2">
                                {items.length > 0 ? (
                                  items.map((item, idx) => (
                                    <div
                                      key={`${o.id}-line-${idx}`}
                                      className="flex items-start justify-between gap-3"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-bold text-zinc-100">
                                            {item.title}
                                          </span>
                                          {item.badge && (
                                            <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#F5DC84]">
                                              {item.badge}
                                            </span>
                                          )}
                                          {item.qty && item.qty > 1 && (
                                            <span className="text-[10px] text-zinc-400">
                                              ×{item.qty}
                                            </span>
                                          )}
                                        </div>
                                        {(item.contents || item.unitNote) && (
                                          <p className="text-[10px] text-zinc-400">
                                            {[item.contents, item.unitNote]
                                              .filter(Boolean)
                                              .join(" • ")}
                                          </p>
                                        )}
                                      </div>
                                      <span className="shrink-0 font-bold text-white">
                                        {formatInr(item.linePaise)}
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <div className="flex items-center justify-between">
                                    <span className="text-zinc-300">
                                      {o.label}
                                    </span>
                                    <span className="font-bold text-white">
                                      {formatInr(
                                        o.amountPaise ??
                                          o.totalPaise - o.shippingPaise
                                      )}
                                    </span>
                                  </div>
                                )}

                                {hasShipping && (
                                  <div className="flex items-start justify-between gap-3 border-t border-dashed border-zinc-800 pt-1.5">
                                    <div className="min-w-0">
                                      <span className="font-semibold text-zinc-300">
                                        Delivery ({o.courierName || "Courier"})
                                      </span>
                                      {o.etaDays && (
                                        <p className="text-[10px] text-zinc-400">
                                          ETA: {o.etaDays}
                                        </p>
                                      )}
                                    </div>
                                    <span
                                      className={`shrink-0 font-bold ${
                                        o.shippingPaise === 0
                                          ? "text-emerald-400"
                                          : "text-white"
                                      }`}
                                    >
                                      {o.shippingPaise === 0
                                        ? "FREE"
                                        : formatInr(o.shippingPaise)}
                                    </span>
                                  </div>
                                )}

                                <div className="flex items-center justify-between border-t border-zinc-800 pt-2">
                                  <span className="font-extrabold text-white">
                                    Total Paid
                                  </span>
                                  <span className="text-xs font-black text-[#F5DC84]">
                                    {formatInr(o.totalPaise)}
                                  </span>
                                </div>

                                {hasAddress && (
                                  <div className="border-t border-zinc-800/80 pt-2 text-[10.5px] text-zinc-400">
                                    <div className="flex items-center gap-1 font-bold text-zinc-300">
                                      <MapPin className="h-3 w-3 text-[#D4AF37]" />
                                      <span>
                                        Shipping To:{" "}
                                        {o.recipientName || "—"}
                                        {o.recipientPhone
                                          ? ` • ${o.recipientPhone}`
                                          : ""}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 pl-4 text-zinc-400">
                                      {[
                                        o.addressLine,
                                        [o.city, o.state]
                                          .filter(Boolean)
                                          .join(", "),
                                      ]
                                        .filter(Boolean)
                                        .join(", ")}
                                      {o.pincode ? ` - ${o.pincode}` : ""}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Extra metadata row: courier/tracking + payment ID + Need Help */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center gap-2 text-zinc-400">
                          {o.category === "sticker" && (
                            <span className="inline-flex items-center gap-1">
                              <Truck className="h-3 w-3 text-[#D4AF37]" />
                              {o.courierName || "Courier"} &bull;{" "}
                              {o.etaDays || "3-5 days"}
                            </span>
                          )}
                          {o.awbTracking && (
                            <a
                              href={`https://shiprocket.co/tracking/${encodeURIComponent(
                                o.awbTracking
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#F5DC84] hover:bg-[#D4AF37]/20"
                            >
                              <span>Track {o.awbTracking}</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {paymentRef && (
                            <button
                              type="button"
                              onClick={() => handleCopy(paymentRef)}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900/80 px-2 py-0.5 font-mono text-[10px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                              title="Copy Razorpay receipt ID"
                            >
                              {copiedId === paymentRef ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                                  <span className="text-emerald-300">
                                    Copied
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span>{paymentRef}</span>
                                  <Copy className="h-2.5 w-2.5" />
                                </>
                              )}
                            </button>
                          )}
                          <a
                            href={buildSupportWhatsAppUrl(
                              `Hi Healing Milestones Support, I need help with my order: ${o.label}${o.tagCode ? ` (Tag: ${o.tagCode})` : ""}${paymentRef ? ` | Payment ID: ${paymentRef}` : ""}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <MessageCircle className="h-2.5 w-2.5" />
                            <span>Need help?</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredActivities.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-10 text-center">
              <Bell className="mx-auto h-8 w-8 text-zinc-600" />
              <p className="mt-2.5 text-sm font-bold text-zinc-300">
                No calls or alerts yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                When someone scans your Vehicle QR tag to alert or call you, it
                will be logged here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredActivities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-3.5"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                        a.reason === "masked_call"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : a.isCall
                            ? "border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F5DC84]"
                            : a.reason === "emergency" || a.reason === "towing"
                              ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                              : "border-amber-500/35 bg-amber-500/12 text-amber-200"
                      }`}
                    >
                      {a.isCall ? (
                        <PhoneCall className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white">
                          {a.isCall && a.reason !== "masked_call"
                            ? "Masked Call Initiated"
                            : a.reasonLabel}
                        </span>
                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F5DC84]">
                          {a.vehicleNumber || a.tagCode}
                        </span>
                      </div>
                      {a.message && (
                        <p className="mt-0.5 text-xs text-zinc-300">
                          {a.message}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] text-zinc-500">
                        {a.vehicleLabel} &bull; {a.tagCode} &bull;{" "}
                        {formatDateTime(a.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";

export interface OrderLineItem {
  title: string;
  badge?: string | null;
  contents?: string | null;
  qty?: number;
  unitNote?: string | null;
  linePaise: number;
}

export interface AdminOrderRecord {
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
  orderItems?: OrderLineItem[];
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

type OrderFilter =
  | "all"
  | "pending"
  | "sticker"
  | "privacy"
  | "topup"
  | "qr_topup";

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

function statusBadgeStyle(status: string): string {
  switch (status) {
    case "pending":
      return "border-amber-500/40 bg-amber-500/15 text-amber-300";
    case "printed":
      return "border-sky-500/40 bg-sky-500/15 text-sky-300";
    case "shipped":
      return "border-violet-500/40 bg-violet-500/15 text-violet-300";
    case "delivered":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    default:
      return "border-emerald-500/35 bg-emerald-500/12 text-emerald-300";
  }
}

function orderCardAccent(statusKey: string): {
  leftBorder: string;
  headerBg: string;
} {
  switch ((statusKey || "").toLowerCase()) {
    case "pending":
      return {
        leftBorder: "border-l-[#D4AF37]",
        headerBg: "from-[#D4AF37]/[0.12] via-[#D4AF37]/[0.04] to-zinc-950/90",
      };
    case "printed":
      return {
        leftBorder: "border-l-sky-400",
        headerBg: "from-sky-500/[0.11] via-sky-500/[0.03] to-zinc-950/90",
      };
    case "shipped":
      return {
        leftBorder: "border-l-indigo-400",
        headerBg: "from-indigo-500/[0.11] via-indigo-500/[0.03] to-zinc-950/90",
      };
    default:
      return {
        leftBorder: "border-l-emerald-400",
        headerBg: "from-emerald-500/[0.11] via-emerald-500/[0.03] to-zinc-950/90",
      };
  }
}

function categoryBadgeMeta(category: string): { label: string; style: string } {
  switch (category) {
    case "sticker":
      return {
        label: "Sticker Order",
        style: "border-violet-500/35 bg-violet-500/12 text-violet-300",
      };
    case "privacy":
      return {
        label: "Privacy Plan",
        style: "border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F5DC84]",
      };
    case "topup":
      return {
        label: "Call Credits",
        style: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
      };
    case "qr_topup":
      return {
        label: "Vehicle Slots",
        style: "border-sky-500/35 bg-sky-500/12 text-sky-300",
      };
    default:
      return {
        label: "Order",
        style: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
      };
  }
}

export function OrdersPanel({
  orders,
  loading,
  awbDrafts,
  savingOrderId,
  onRefresh,
  onChangeAwb,
  onUpdateStatus,
}: {
  orders: AdminOrderRecord[];
  loading: boolean;
  awbDrafts: Record<string, string>;
  savingOrderId: string | null;
  onRefresh: () => void;
  onChangeAwb: (orderId: string, value: string) => void;
  onUpdateStatus: (orderId: string, status: string) => void;
}) {
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stats = useMemo(() => {
    let pending = 0;
    let inTransit = 0;
    let revenuePaise = 0;
    for (const o of orders) {
      revenuePaise += o.totalPaise || 0;
      if (o.category === "sticker") {
        if (o.fulfillmentStatus === "pending") pending += 1;
        else if (
          o.fulfillmentStatus === "printed" ||
          o.fulfillmentStatus === "shipped"
        ) {
          inTransit += 1;
        }
      }
    }
    return {
      pending,
      inTransit,
      total: orders.length,
      revenuePaise,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "pending") {
        if (
          o.category !== "sticker" ||
          o.fulfillmentStatus === "delivered" ||
          o.fulfillmentStatus === "shipped"
        ) {
          return false;
        }
      } else if (filter !== "all" && o.category !== filter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        o.label,
        o.userEmail,
        o.recipientName,
        o.recipientPhone,
        o.pincode,
        o.city,
        o.state,
        o.courierName,
        o.awbTracking,
        o.razorpayPaymentId,
        o.razorpayOrderId,
        o.tagCode,
        o.stickerTemplate,
        ...(o.orderItems || []).map((i) => `${i.title} ${i.contents || ""}`),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, filter, search]);

  const handleCopy = (key: string, text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-500/25 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
            <span>Pending Dispatch</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-white">{stats.pending}</p>
        </div>
        <div className="rounded-2xl border border-sky-500/25 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
            <span>Printed / Shipped</span>
            <Truck className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-white">
            {stats.inTransit}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-zinc-400">
            <span>Total Paid Orders</span>
            <Package className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 text-2xl font-black text-white">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#F5DC84]">
            <span>Total Revenue</span>
            <Wallet className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 text-2xl font-black text-[#F5DC84]">
            {formatInr(stats.revenuePaise)}
          </p>
        </div>
      </div>

      {/* Toolbar: Search + Filters + Refresh */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email, pincode, payment ID, AWB..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-bold text-zinc-200 hover:border-[#D4AF37]/60 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>{loading ? "Refreshing..." : "Refresh Orders"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${orders.length})` },
              { id: "pending", label: `Pending Delivery (${stats.pending})` },
              { id: "sticker", label: "Stickers" },
              { id: "privacy", label: "Privacy Plans" },
              { id: "topup", label: "Call Credits" },
              { id: "qr_topup", label: "Vehicle Slots" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                filter === f.id
                  ? "border-[#D4AF37]/70 bg-[#D4AF37] text-zinc-950"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {loading && orders.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 py-14 text-center text-xs text-zinc-400">
          Loading paid orders...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 py-14 text-center">
          <Package className="mx-auto h-9 w-9 text-zinc-600" />
          <p className="mt-2.5 text-sm font-bold text-zinc-300">
            No matching orders found
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Paid Razorpay sticker orders, Privacy Shield plans, and top-ups
            appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((o, orderIdx) => {
            const cat = categoryBadgeMeta(o.category);
            const statusKey =
              o.category === "sticker" ? o.fulfillmentStatus : "activated";
            const cardAccent = orderCardAccent(statusKey);
            const paymentRef = o.razorpayPaymentId || o.razorpayOrderId || "";
            const fullAddress = [
              o.recipientName ? `Name: ${o.recipientName}` : null,
              o.recipientPhone ? `Phone: ${o.recipientPhone}` : null,
              o.addressLine ? `Address: ${o.addressLine}` : null,
              o.city || o.state || o.pincode
                ? `${[o.city, o.state].filter(Boolean).join(", ")}${o.pincode ? ` - ${o.pincode}` : ""}`
                : null,
            ]
              .filter(Boolean)
              .join("\n");
            const items = o.orderItems && o.orderItems.length > 0 ? o.orderItems : [];

            return (
              <div
                key={o.id}
                className={`overflow-hidden rounded-2xl border border-zinc-700/80 border-l-[4px] ${cardAccent.leftBorder} bg-zinc-900/85 shadow-[0_12px_30px_rgba(0,0,0,0.45)]`}
              >
                {/* Top Shaded Header Band */}
                <div
                  className={`flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800/90 bg-gradient-to-r ${cardAccent.headerBg} px-4 py-3.5 sm:px-5`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-zinc-700/80 bg-zinc-950/90 px-2 py-0.5 font-mono text-[10px] font-black text-zinc-200">
                        #{filtered.length - orderIdx}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${cat.style}`}
                      >
                        {cat.label}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${statusBadgeStyle(
                          statusKey
                        )}`}
                      >
                        {o.category === "sticker"
                          ? o.fulfillmentStatus
                          : "Activated"}
                      </span>
                      {o.tagCode && (
                        <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          QR: {o.tagCode}
                        </span>
                      )}
                      <span className="text-[11px] text-zinc-400">
                        {formatDateTime(o.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-white">
                      {o.label}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                      <span>{o.userEmail || "No email"}</span>
                      {paymentRef && (
                        <button
                          type="button"
                          onClick={() => handleCopy(`pay-${o.id}`, paymentRef)}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-zinc-700"
                        >
                          <CreditCard className="h-2.5 w-2.5 text-[#D4AF37]" />
                          <span>{paymentRef}</span>
                          {copiedKey === `pay-${o.id}` ? (
                            <Check className="h-2.5 w-2.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-2.5 w-2.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-[#F5DC84]">
                      {formatInr(o.totalPaise)}
                    </p>
                    <p className="text-[10px] font-bold text-emerald-400 uppercase">
                      Paid
                    </p>
                  </div>
                </div>

                {/* Middle Body: Itemized Breakup + Address */}
                <div className="p-4 sm:p-5">
                <div
                  className={`grid gap-3 ${
                    o.category === "sticker" ? "lg:grid-cols-2" : ""
                  }`}
                >
                  {/* Itemized Receipt */}
                  <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 p-3 text-xs">
                    <p className="mb-2 text-[10px] font-extrabold tracking-wider text-zinc-400 uppercase">
                      Itemized Price Breakup
                    </p>
                    <div className="space-y-1.5">
                      {items.length > 0 ? (
                        items.map((item, idx) => (
                          <div
                            key={`${o.id}-item-${idx}`}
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
                                <p className="text-[10.5px] text-zinc-400">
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
                          <span className="text-zinc-300">{o.label}</span>
                          <span className="font-bold text-white">
                            {formatInr(o.amountPaise ?? o.totalPaise - o.shippingPaise)}
                          </span>
                        </div>
                      )}

                      {(o.category === "sticker" || o.shippingPaise > 0) && (
                        <div className="flex items-start justify-between gap-3 border-t border-dashed border-zinc-800 pt-1.5">
                          <div className="min-w-0">
                            <span className="font-semibold text-zinc-300">
                              Delivery ({o.courierName || "Courier"})
                            </span>
                            {o.etaDays && (
                              <p className="text-[10px] text-zinc-500">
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
                        <span className="font-black text-[#F5DC84]">
                          {formatInr(o.totalPaise)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Shipping Address + Copy Button */}
                  {o.category === "sticker" && (
                    <div className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-950/75 p-3 text-xs">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-zinc-400 uppercase">
                            <MapPin className="h-3 w-3 text-[#D4AF37]" />
                            Shipping Address
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`addr-${o.id}`, fullAddress)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-bold text-[#F5DC84] hover:bg-[#D4AF37]/20"
                          >
                            {copiedKey === `addr-${o.id}` ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-emerald-400" />
                                <span className="text-emerald-300">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                <span>Copy Address</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="font-bold text-white">
                          {o.recipientName || "—"}{" "}
                          <span className="font-normal text-zinc-400">
                            &bull; {o.recipientPhone || "—"}
                          </span>
                        </p>
                        <p className="mt-1 leading-relaxed text-zinc-300">
                          {o.addressLine || "—"}
                          <br />
                          {[o.city, o.state].filter(Boolean).join(", ")}
                          {o.pincode ? ` - ${o.pincode}` : ""}
                        </p>
                      </div>
                      {o.courierName && (
                        <div className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[10.5px] font-bold text-[#F5DC84]">
                          <Truck className="h-3 w-3 text-[#D4AF37]" />
                          <span>
                            {o.courierName}
                            {o.etaDays ? ` • ${o.etaDays}` : ""}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                </div>

                {/* Bottom Shaded Footer Bar: Fulfillment Controls */}
                {o.category === "sticker" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-800/90 bg-zinc-950/75 px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Enter AWB Tracking #"
                        value={awbDrafts[o.id] ?? ""}
                        onChange={(e) => onChangeAwb(o.id, e.target.value)}
                        className="w-44 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
                      />
                      <select
                        value={o.fulfillmentStatus}
                        disabled={savingOrderId === o.id}
                        onChange={(e) => onUpdateStatus(o.id, e.target.value)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-[#D4AF37]"
                      >
                        <option value="pending">pending</option>
                        <option value="printed">printed</option>
                        <option value="shipped">shipped</option>
                        <option value="delivered">delivered</option>
                      </select>
                      <button
                        type="button"
                        disabled={savingOrderId === o.id}
                        onClick={() => onUpdateStatus(o.id, o.fulfillmentStatus)}
                        className="rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
                      >
                        {savingOrderId === o.id ? "Saving..." : "Save"}
                      </button>
                    </div>
                    {o.awbTracking && (
                      <a
                        href={`https://shiprocket.co/tracking/${encodeURIComponent(
                          o.awbTracking
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-bold text-[#F5DC84] hover:bg-[#D4AF37]/20"
                      >
                        <span>Track {o.awbTracking}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 border-t border-zinc-800/90 bg-zinc-950/75 px-4 py-3 text-[11px] font-semibold text-emerald-300 sm:px-5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Automatically activated on customer account</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

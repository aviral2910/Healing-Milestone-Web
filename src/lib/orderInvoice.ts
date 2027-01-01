import type { HistoryOrderItem } from "@/components/tag/TagHistoryModal";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(iso?: string | null): string {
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

function categoryLabel(category: string): string {
  switch (category) {
    case "privacy":
      return "Privacy Shield Plan";
    case "topup":
      return "Masked Call Credits";
    case "qr_topup":
      return "Extra Vehicle Slots";
    case "sticker":
      return "Vehicle Sticker Order";
    default:
      return "Purchase";
  }
}

function buildInvoiceNumber(order: HistoryOrderItem): string {
  const cleanId = (order.id || "ORDER").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const shortId = cleanId.slice(-8) || cleanId;
  return `HM-${shortId}`;
}

export function buildOrderReceiptText(order: HistoryOrderItem): string {
  const invNo = buildInvoiceNumber(order);
  const paymentRef = order.razorpayPaymentId || order.razorpayOrderId || "—";
  const lines = [
    `Healing Milestones — Payment Receipt`,
    `Receipt #: ${invNo}`,
    `Date: ${formatDate(order.createdAt)}`,
    `Item: ${order.label}${order.tagCode ? ` (${order.tagCode})` : ""}`,
    `Category: ${categoryLabel(order.category)}`,
    `Total Paid: ${formatInr(order.totalPaise)} (PAID)`,
    `Payment ID: ${paymentRef}`,
  ];
  if (order.awbTracking) {
    lines.push(`Tracking AWB: ${order.awbTracking}`);
  }
  lines.push(`Manage & invoices: https://healingmilestones.in/tag`);
  return lines.join("\n");
}

export function buildOrderInvoiceHtml(
  order: HistoryOrderItem,
  originUrl: string
): string {
  const invNo = buildInvoiceNumber(order);
  const dateStr = formatDate(order.createdAt);
  const paymentRef = order.razorpayPaymentId || order.razorpayOrderId || "—";
  const catName = categoryLabel(order.category);
  const logoSrc = `${originUrl.replace(/\/$/, "")}/logo.png`;

  const items =
    order.orderItems && order.orderItems.length > 0
      ? order.orderItems
      : [
          {
            title: order.label,
            badge: null,
            contents: order.tagCode ? `Tag Code: ${order.tagCode}` : catName,
            qty: 1,
            unitNote: null,
            linePaise:
              order.amountPaise ??
              Math.max(0, order.totalPaise - (order.shippingPaise || 0)),
          },
        ];

  const rowsHtml = items
    .map((item) => {
      const qty = item.qty && item.qty > 0 ? item.qty : 1;
      const metaParts = [item.badge, item.contents, item.unitNote]
        .filter((v): v is string => Boolean(v && v.trim()))
        .map(escapeHtml);
      return `
        <tr>
          <td class="item-cell">
            <div class="item-title">${escapeHtml(item.title)}</div>
            ${
              metaParts.length > 0
                ? `<div class="item-meta">${metaParts.join(" &bull; ")}</div>`
                : ""
            }
          </td>
          <td class="num-cell">${qty}</td>
          <td class="amt-cell">${escapeHtml(formatInr(item.linePaise))}</td>
        </tr>
      `;
    })
    .join("");

  const hasShipping =
    order.category === "sticker" || (order.shippingPaise || 0) > 0;
  const subtotalPaise = items.reduce((sum, i) => sum + (i.linePaise || 0), 0);

  const hasAddress = Boolean(
    order.recipientName || order.addressLine || order.pincode
  );
  const fullAddress = [
    order.addressLine,
    [order.city, order.state].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join(", ");

  const addressBlock = hasAddress
    ? `
      <div class="info-box">
        <div class="info-label">Shipping Details</div>
        <div class="info-primary">${escapeHtml(order.recipientName || "—")}</div>
        ${
          order.recipientPhone
            ? `<div class="info-sub">${escapeHtml(order.recipientPhone)}</div>`
            : ""
        }
        ${
          fullAddress || order.pincode
            ? `<div class="info-sub">${escapeHtml(fullAddress)}${
                order.pincode ? ` - ${escapeHtml(order.pincode)}` : ""
              }</div>`
            : ""
        }
        ${
          order.courierName || order.awbTracking
            ? `<div class="info-sub" style="margin-top:6px;">
                <strong>Courier:</strong> ${escapeHtml(order.courierName || "Standard")}
                ${
                  order.awbTracking
                    ? ` &bull; <strong>AWB:</strong> ${escapeHtml(order.awbTracking)}`
                    : ""
                }
              </div>`
            : ""
        }
      </div>
    `
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Healing Milestones Receipt — ${escapeHtml(invNo)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #f4f4f5;
      color: #18181b;
      padding: 24px 16px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .actions {
      max-width: 720px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
    .btn {
      border: 1px solid #d4d4d8;
      background: #ffffff;
      color: #18181b;
      font-size: 13px;
      font-weight: 700;
      padding: 8px 16px;
      border-radius: 999px;
      cursor: pointer;
    }
    .btn-primary {
      border-color: #b8871d;
      background: linear-gradient(90deg, #ce9f2a, #e8c755);
      color: #09090b;
    }
    .sheet {
      max-width: 720px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e4e4e7;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.08);
    }
    .gold-bar {
      height: 6px;
      background: linear-gradient(90deg, #ce9f2a 0%, #f5dc84 50%, #b8871d 100%);
    }
    .inner { padding: 32px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 22px;
      border-bottom: 1px solid #e4e4e7;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      background: #09090b;
      object-fit: contain;
      padding: 4px;
    }
    .brand-name {
      font-size: 18px;
      font-weight: 900;
      letter-spacing: 0.4px;
      color: #09090b;
      line-height: 1.15;
    }
    .brand-sub { font-size: 12px; color: #52525b; margin-top: 2px; }
    .doc-meta { text-align: right; }
    .doc-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.2px;
      color: #71717a;
      text-transform: uppercase;
    }
    .doc-num {
      font-size: 17px;
      font-weight: 900;
      color: #09090b;
      margin-top: 3px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .paid-pill {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #ecfdf5;
      border: 1px solid #6ee7b7;
      color: #047857;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin-top: 22px;
    }
    .info-box {
      border: 1px solid #e4e4e7;
      border-radius: 12px;
      padding: 14px 16px;
      background: #fafafa;
    }
    .info-label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.9px;
      color: #71717a;
      margin-bottom: 6px;
    }
    .info-primary { font-size: 13.5px; font-weight: 800; color: #09090b; }
    .info-sub { font-size: 12px; color: #52525b; margin-top: 3px; line-height: 1.4; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; word-break: break-all; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 24px;
    }
    thead th {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #71717a;
      border-bottom: 2px solid #18181b;
      padding: 10px 8px;
      text-align: left;
    }
    thead th.num-cell { text-align: center; width: 72px; }
    thead th.amt-cell { text-align: right; width: 120px; }
    tbody td {
      padding: 13px 8px;
      border-bottom: 1px solid #e4e4e7;
      vertical-align: top;
      font-size: 13px;
    }
    .item-title { font-weight: 800; color: #09090b; }
    .item-meta { font-size: 11.5px; color: #52525b; margin-top: 3px; line-height: 1.35; }
    .num-cell { text-align: center; color: #3f3f46; font-weight: 600; }
    .amt-cell { text-align: right; color: #09090b; font-weight: 700; white-space: nowrap; }
    .totals {
      margin-top: 16px;
      margin-left: auto;
      width: 100%;
      max-width: 290px;
    }
    .t-row {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      color: #52525b;
      padding: 5px 0;
    }
    .t-row.grand {
      border-top: 2px solid #18181b;
      margin-top: 6px;
      padding-top: 10px;
      font-size: 16px;
      font-weight: 900;
      color: #09090b;
    }
    .t-free { color: #047857; font-weight: 800; }
    .footer {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid #e4e4e7;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 11px;
      color: #71717a;
      line-height: 1.45;
    }
    .footer strong { color: #27272a; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .actions { display: none; }
      .sheet { border: none; box-shadow: none; border-radius: 0; max-width: none; }
      .inner { padding: 8px 4px; }
    }
    @media (max-width: 560px) {
      .inner { padding: 20px; }
      .header { flex-direction: column; }
      .doc-meta { text-align: left; }
      .meta-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button type="button" class="btn" onclick="window.close()">Close</button>
    <button type="button" class="btn btn-primary" onclick="window.print()">Download / Save PDF</button>
  </div>

  <div class="sheet">
    <div class="gold-bar"></div>
    <div class="inner">
      <div class="header">
        <div class="brand">
          <img src="${escapeHtml(logoSrc)}" alt="Healing Milestones" onerror="this.style.display='none'" />
          <div>
            <div class="brand-name">HEALING MILESTONES</div>
            <div class="brand-sub">Operated by GenesisApps &bull; healingmilestones.in</div>
          </div>
        </div>
        <div class="doc-meta">
          <div class="doc-title">Payment Receipt / Invoice</div>
          <div class="doc-num">${escapeHtml(invNo)}</div>
          <div class="paid-pill">Paid</div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="info-box">
          <div class="info-label">Payment Details</div>
          <div class="info-primary">${escapeHtml(catName)}</div>
          <div class="info-sub"><strong>Date:</strong> ${escapeHtml(dateStr)}</div>
          <div class="info-sub"><strong>Payment ID:</strong> <span class="mono">${escapeHtml(paymentRef)}</span></div>
          ${
            order.tagCode
              ? `<div class="info-sub"><strong>Vehicle Tag:</strong> <span class="mono">${escapeHtml(order.tagCode)}</span></div>`
              : ""
          }
        </div>
        ${
          addressBlock ||
          `<div class="info-box">
            <div class="info-label">Fulfillment</div>
            <div class="info-primary">Digital Activation</div>
            <div class="info-sub">Activated instantly on your Healing Milestones account.</div>
            <div class="info-sub"><strong>Manage:</strong> healingmilestones.in/tag</div>
          </div>`
        }
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th class="num-cell">Qty</th>
            <th class="amt-cell">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="t-row">
          <span>Subtotal</span>
          <span>${escapeHtml(formatInr(subtotalPaise))}</span>
        </div>
        ${
          hasShipping
            ? `<div class="t-row">
                <span>Delivery (${escapeHtml(order.courierName || "Courier")})</span>
                <span class="${order.shippingPaise === 0 ? "t-free" : ""}">${
                  order.shippingPaise === 0
                    ? "FREE"
                    : escapeHtml(formatInr(order.shippingPaise))
                }</span>
              </div>`
            : ""
        }
        <div class="t-row grand">
          <span>Total Paid</span>
          <span>${escapeHtml(formatInr(order.totalPaise))}</span>
        </div>
      </div>

      <div class="footer">
        <div>
          <strong>Thank you for choosing Healing Milestones!</strong><br />
          This is a computer-generated payment receipt (no signature required).
        </div>
        <div style="text-align:right;">
          Need help? <strong>healingmilestones.in/help</strong><br />
          Orders &amp; tags: <strong>healingmilestones.in/tag</strong>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Opens a printable / Save-as-PDF Payment Receipt in a new tab.
 * Falls back to downloading a standalone `.html` receipt if popups are blocked.
 */
export function openOrderInvoicePrint(order: HistoryOrderItem): "printed" | "downloaded" {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://healingmilestones.in";
  const html = buildOrderInvoiceHtml(order, origin);
  const invNo = buildInvoiceNumber(order);

  const popup = window.open("", "_blank", "width=860,height=900");
  if (popup) {
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.opener = null;
    popup.focus();
    setTimeout(() => {
      try {
        popup.print();
      } catch {
        // User can still click the Download / Save PDF button inside the receipt
      }
    }, 350);
    return "printed";
  }

  // Popup-blocker fallback: download standalone HTML receipt
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `HealingMilestones-Receipt-${invNo}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}

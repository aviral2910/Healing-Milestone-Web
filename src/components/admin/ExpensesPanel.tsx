"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Repeat,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/admin/expenses";

const EXPENSE_CARD_ACCENTS = [
  {
    card: "border-l-[#D4AF37] border-[#D4AF37]/20 hover:border-[#D4AF37]/40 bg-gradient-to-r from-[#D4AF37]/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-[#D4AF37]/15 text-[#F5DC84] ring-1 ring-[#D4AF37]/30",
    amount: "text-[#F5DC84]",
  },
  {
    card: "border-l-emerald-400/90 border-emerald-500/20 hover:border-emerald-400/40 bg-gradient-to-r from-emerald-500/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30",
    amount: "text-emerald-300",
  },
  {
    card: "border-l-sky-400/90 border-sky-500/20 hover:border-sky-400/40 bg-gradient-to-r from-sky-500/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30",
    amount: "text-sky-300",
  },
  {
    card: "border-l-violet-400/90 border-violet-500/20 hover:border-violet-400/40 bg-gradient-to-r from-violet-500/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30",
    amount: "text-violet-300",
  },
  {
    card: "border-l-rose-400/90 border-rose-500/20 hover:border-rose-400/40 bg-gradient-to-r from-rose-500/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30",
    amount: "text-rose-300",
  },
  {
    card: "border-l-cyan-400/90 border-cyan-500/20 hover:border-cyan-400/40 bg-gradient-to-r from-cyan-500/[0.09] via-zinc-900/90 to-zinc-950/95",
    iconWrap: "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30",
    amount: "text-cyan-300",
  },
] as const;

type BillingType =
  | "one_time"
  | "monthly_fixed"
  | "pay_per_use"
  | "wallet_topup"
  | "yearly";

interface ExpenseCategoryItem {
  id: string | null;
  name: string;
  isDefault: boolean;
}

interface ProjectExpenseItem {
  id: string;
  title: string;
  category: string;
  vendor?: string | null;
  billingType: BillingType;
  amountPaise: number;
  amountRupees: number;
  expenseDate: string;
  nextBillingDate?: string | null;
  paymentMode?: string | null;
  paymentUrl?: string | null;
  receiptUrl?: string | null;
  notes?: string | null;
  createdBy?: string | null;
  createdAt?: string | null;
}

interface ExpenseSummary {
  totalSpentPaise: number;
  thisMonthSpentPaise: number;
  monthlyFixedPaise: number;
  upcoming30DaysCount: number;
  upcoming30DaysPaise: number;
  upcoming30DaysVariableCount?: number;
  categoryTotalsPaise: Record<string, number>;
}

const BILLING_TYPE_META: Record<
  BillingType,
  { label: string; short: string; pill: string }
> = {
  one_time: {
    label: "One-Time",
    short: "One-Time",
    pill: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
  },
  monthly_fixed: {
    label: "Monthly Fixed",
    short: "Monthly",
    pill: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  },
  pay_per_use: {
    label: "Pay-Per-Use",
    short: "Pay-Per-Use",
    pill: "border-sky-500/40 bg-sky-500/15 text-sky-200",
  },
  wallet_topup: {
    label: "Wallet / Top-Up",
    short: "Wallet",
    pill: "border-emerald-500/40 bg-emerald-500/15 text-emerald-200",
  },
  yearly: {
    label: "Yearly",
    short: "Yearly",
    pill: "border-violet-500/40 bg-violet-500/15 text-violet-200",
  },
};

const PAYMENT_MODES = ["UPI", "Card", "Bank Transfer", "Cash"] as const;

const VENDOR_SUGGESTIONS: Record<string, string[]> = {
  ai: ["Google Gemini", "OpenAI", "Anthropic", "Cursor"],
  cloud: ["Render", "Firebase / GCP", "AWS", "Cloudflare"],
  calls: ["Twilio", "Meta WhatsApp", "Exotel"],
  stickers: ["Local Print Shop", "Vistaprint"],
  domain: ["Hostinger", "GoDaddy", "Cloudflare", "Namecheap"],
  trademark: ["IP India", "Vakilsearch", "IndiaFilings"],
};

const CATEGORY_PALETTE = [
  {
    pill: "border-fuchsia-500/40 bg-fuchsia-500/12 text-fuchsia-200",
    active: "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100",
    dot: "bg-fuchsia-400",
  },
  {
    pill: "border-sky-500/40 bg-sky-500/12 text-sky-200",
    active: "border-sky-400 bg-sky-500/25 text-sky-100",
    dot: "bg-sky-400",
  },
  {
    pill: "border-emerald-500/40 bg-emerald-500/12 text-emerald-200",
    active: "border-emerald-400 bg-emerald-500/25 text-emerald-100",
    dot: "bg-emerald-400",
  },
  {
    pill: "border-amber-500/40 bg-amber-500/12 text-amber-200",
    active: "border-amber-400 bg-amber-500/25 text-amber-100",
    dot: "bg-amber-400",
  },
  {
    pill: "border-violet-500/40 bg-violet-500/12 text-violet-200",
    active: "border-violet-400 bg-violet-500/25 text-violet-100",
    dot: "bg-violet-400",
  },
  {
    pill: "border-rose-500/40 bg-rose-500/12 text-rose-200",
    active: "border-rose-400 bg-rose-500/25 text-rose-100",
    dot: "bg-rose-400",
  },
  {
    pill: "border-cyan-500/40 bg-cyan-500/12 text-cyan-200",
    active: "border-cyan-400 bg-cyan-500/25 text-cyan-100",
    dot: "bg-cyan-400",
  },
];

const FIXED_CATEGORY_INDEX: Record<string, number> = {
  ai: 0,
  cloud: 1,
  calls: 2,
  stickers: 3,
  domain: 4,
  trademark: 5,
  other: 6,
};

function getCategoryStyle(name: string) {
  const key = (name || "other").trim().toLowerCase();
  if (key in FIXED_CATEGORY_INDEX) {
    return CATEGORY_PALETTE[FIXED_CATEGORY_INDEX[key]];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % CATEGORY_PALETTE.length;
  }
  return CATEGORY_PALETTE[Math.abs(hash) % CATEGORY_PALETTE.length];
}

function formatInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addMonthsIso(iso: string, months: number): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return "";
  const d = new Date(parts[0], parts[1] - 1 + months, parts[2]);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function daysUntil(iso: string): number {
  const parts = iso.split("-").map(Number);
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round(
    (target.getTime() - startToday.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export function ExpensesPanel({
  user,
  onStatusMsg,
}: {
  user: User | null;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [expenses, setExpenses] = useState<ProjectExpenseItem[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryItem[]>([]);
  const [savedVendors, setSavedVendors] = useState<string[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary>({
    totalSpentPaise: 0,
    thisMonthSpentPaise: 0,
    monthlyFixedPaise: 0,
    upcoming30DaysCount: 0,
    upcoming30DaysPaise: 0,
    categoryTotalsPaise: {},
  });
  const [loading, setLoading] = useState(false);

  // Filters & grouped card expansion
  const [billingFilter, setBillingFilter] = useState<"all" | BillingType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

  // Add / Edit Bottom Sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState("");
  const [categoryInput, setCategoryInput] = useState("Stickers");
  const [vendorInput, setVendorInput] = useState("");
  const [billingTypeInput, setBillingTypeInput] =
    useState<BillingType>("one_time");
  const [amountInput, setAmountInput] = useState("");
  const [expenseDateInput, setExpenseDateInput] = useState(todayIso);
  const [trackNextBill, setTrackNextBill] = useState(false);
  const [nextBillingDateInput, setNextBillingDateInput] = useState("");
  const [paymentModeInput, setPaymentModeInput] = useState("UPI");
  const [paymentUrlInput, setPaymentUrlInput] = useState("");
  const [receiptUrlInput, setReceiptUrlInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline custom category creation
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  // Mark-paid modal
  const [markPaidTarget, setMarkPaidTarget] =
    useState<ProjectExpenseItem | null>(null);
  const [markPaidAmount, setMarkPaidAmount] = useState("");
  const [markPaidDate, setMarkPaidDate] = useState(todayIso);
  const [markingPaid, setMarkingPaid] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<ProjectExpenseItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadExpenses = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(API_BASE, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed to load expenses (${res.status})`);
      }
      setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setSavedVendors(Array.isArray(data.vendors) ? data.vendors : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not load expenses.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, onStatusMsg]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const openAddSheet = () => {
    const today = todayIso();
    setEditingId(null);
    setTitleInput("");
    setCategoryInput(categories[0]?.name || "AI");
    setVendorInput("");
    setBillingTypeInput("one_time");
    setAmountInput("");
    setExpenseDateInput(today);
    setTrackNextBill(false);
    setNextBillingDateInput("");
    setPaymentModeInput("UPI");
    setPaymentUrlInput("");
    setReceiptUrlInput("");
    setNotesInput("");
    setAddingCat(false);
    setNewCatName("");
    setSheetOpen(true);
  };

  const openPastBillSheet = (
    exp: ProjectExpenseItem,
    suggestedDate?: string
  ) => {
    setEditingId(null);
    setTitleInput(exp.title);
    setCategoryInput(exp.category);
    setVendorInput(exp.vendor || "");
    setBillingTypeInput(exp.billingType);
    setAmountInput("");
    setExpenseDateInput(
      suggestedDate || addMonthsIso(exp.expenseDate || todayIso(), -1)
    );
    setTrackNextBill(false);
    setNextBillingDateInput("");
    setPaymentModeInput(exp.paymentMode || "UPI");
    setPaymentUrlInput(exp.paymentUrl || "");
    setReceiptUrlInput("");
    setNotesInput("");
    setAddingCat(false);
    setNewCatName("");
    setSheetOpen(true);
  };

  const openEditSheet = (exp: ProjectExpenseItem) => {
    setEditingId(exp.id);
    setTitleInput(exp.title);
    setCategoryInput(exp.category);
    setVendorInput(exp.vendor || "");
    setBillingTypeInput(exp.billingType);
    setAmountInput(exp.amountPaise > 0 ? String(exp.amountRupees) : "");
    setExpenseDateInput(exp.expenseDate || todayIso());
    setTrackNextBill(Boolean(exp.nextBillingDate));
    setNextBillingDateInput(exp.nextBillingDate || "");
    setPaymentModeInput(exp.paymentMode || "UPI");
    setPaymentUrlInput(exp.paymentUrl || "");
    setReceiptUrlInput(exp.receiptUrl || "");
    setNotesInput(exp.notes || "");
    setAddingCat(false);
    setNewCatName("");
    setSheetOpen(true);
  };

  const handleSelectBillingType = (bt: BillingType) => {
    setBillingTypeInput(bt);
    if (bt === "one_time" || bt === "wallet_topup") {
      setTrackNextBill(false);
      setNextBillingDateInput("");
    } else {
      const base = expenseDateInput || todayIso();
      setTrackNextBill(true);
      if (!nextBillingDateInput) {
        setNextBillingDateInput(
          bt === "yearly" ? addMonthsIso(base, 12) : addMonthsIso(base, 1)
        );
      }
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const isTbdUpcoming =
      billingTypeInput === "pay_per_use" &&
      trackNextBill &&
      Boolean(nextBillingDateInput.trim()) &&
      !amountInput.trim();
    const amt = isTbdUpcoming ? 0 : parseFloat(amountInput);
    if (
      !titleInput.trim() ||
      Number.isNaN(amt) ||
      (!isTbdUpcoming && amt <= 0)
    ) {
      onStatusMsg({
        type: "err",
        text: "Please enter a valid title and amount (or leave amount blank only for an upcoming Pay-Per-Use bill).",
      });
      return;
    }

    setSaving(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const url = editingId ? `${API_BASE}/${editingId}` : API_BASE;
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: titleInput.trim(),
          category: categoryInput.trim() || "Other",
          vendor: vendorInput.trim() || null,
          billingType: billingTypeInput,
          amountRupees: amt,
          expenseDate: expenseDateInput || todayIso(),
          nextBillingDate:
            billingTypeInput === "one_time" ||
            billingTypeInput === "wallet_topup" ||
            !trackNextBill
              ? null
              : nextBillingDateInput.trim() || null,
          paymentMode: paymentModeInput || null,
          paymentUrl: paymentUrlInput.trim() || null,
          receiptUrl: receiptUrlInput.trim() || null,
          notes: notesInput.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setSheetOpen(false);
      await loadExpenses();
      onStatusMsg({
        type: "ok",
        text: editingId ? "Expense updated." : "Expense added.",
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save expense.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async () => {
    if (!user || !newCatName.trim()) return;
    setSavingCat(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/categories`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      const createdName = data?.category?.name || newCatName.trim();
      setCategoryInput(createdName);
      setNewCatName("");
      setAddingCat(false);
      await loadExpenses();
      onStatusMsg({
        type: "ok",
        text: `Added category "${createdName}".`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not add category.",
      });
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCustomCategory = async (cat: ExpenseCategoryItem) => {
    if (!user || !cat.id || cat.isDefault) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/categories/${cat.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        if (categoryFilter === cat.name) setCategoryFilter("all");
        await loadExpenses();
      }
    } catch {
      // ignore
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail || `Delete failed (${res.status})`);
      }
      setDeleteTarget(null);
      await loadExpenses();
      onStatusMsg({ type: "ok", text: "Expense deleted." });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not delete expense.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmMarkPaid = async () => {
    if (!user || !markPaidTarget) return;
    const amt = parseFloat(markPaidAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      onStatusMsg({ type: "err", text: "Enter a valid paid amount." });
      return;
    }
    setMarkingPaid(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/${markPaidTarget.id}/mark-paid`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amountRupees: amt,
          paidDate: markPaidDate || todayIso(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setMarkPaidTarget(null);
      await loadExpenses();
      onStatusMsg({
        type: "ok",
        text: `Marked "${markPaidTarget.title}" paid and updated next billing date.`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not mark bill paid.",
      });
    } finally {
      setMarkingPaid(false);
    }
  };

  const upcomingBills = useMemo(() => {
    return expenses
      .filter((e) => Boolean(e.nextBillingDate))
      .sort((a, b) =>
        (a.nextBillingDate || "").localeCompare(b.nextBillingDate || "")
      );
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) => {
      if (billingFilter !== "all" && e.billingType !== billingFilter) {
        return false;
      }
      if (
        categoryFilter !== "all" &&
        e.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.vendor || "").toLowerCase().includes(q) ||
        (e.notes || "").toLowerCase().includes(q) ||
        (e.paymentMode || "").toLowerCase().includes(q)
      );
    });
  }, [expenses, billingFilter, categoryFilter, searchQuery]);

  const filteredTotalPaise = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amountPaise, 0),
    [filteredExpenses]
  );

  // Group recurring / pay-per-use expenses belonging to the same item into 1 card
  const displayEntries = useMemo(() => {
    type SingleEntry = { kind: "single"; item: ProjectExpenseItem };
    type GroupEntry = {
      kind: "group";
      key: string;
      title: string;
      category: string;
      vendor: string | null;
      billingType: BillingType;
      items: ProjectExpenseItem[];
      paidItems: ProjectExpenseItem[];
      totalPaise: number;
      activeItem: ProjectExpenseItem;
      nextBillingDate: string | null;
      paymentUrl: string | null;
    };

    const result: (SingleEntry | GroupEntry)[] = [];
    const groupMap = new Map<string, GroupEntry>();

    for (const exp of filteredExpenses) {
      if (exp.billingType === "one_time") {
        result.push({ kind: "single", item: exp });
        continue;
      }
      const key = [
        exp.billingType,
        exp.category.trim().toLowerCase(),
        (exp.vendor || "").trim().toLowerCase(),
        exp.title.trim().toLowerCase(),
      ].join("|");

      let group = groupMap.get(key);
      if (!group) {
        group = {
          kind: "group",
          key,
          title: exp.title,
          category: exp.category,
          vendor: exp.vendor || null,
          billingType: exp.billingType,
          items: [],
          paidItems: [],
          totalPaise: 0,
          activeItem: exp,
          nextBillingDate: exp.nextBillingDate || null,
          paymentUrl: exp.paymentUrl || null,
        };
        groupMap.set(key, group);
        result.push(group);
      }
      group.items.push(exp);
      if (exp.amountPaise > 0) {
        group.paidItems.push(exp);
        group.totalPaise += exp.amountPaise;
      }
      if (exp.nextBillingDate && !group.nextBillingDate) {
        group.nextBillingDate = exp.nextBillingDate;
        group.activeItem = exp;
      }
      if (exp.paymentUrl && !group.paymentUrl) {
        group.paymentUrl = exp.paymentUrl;
      }
    }

    return result;
  }, [filteredExpenses]);

  const vendorChips = useMemo(() => {
    const catSuggestions =
      VENDOR_SUGGESTIONS[categoryInput.trim().toLowerCase()] || [];
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const v of [...catSuggestions, ...savedVendors]) {
      const k = v.trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      merged.push(v.trim());
    }
    return merged.slice(0, 8);
  }, [categoryInput, savedVendors]);

  const exportCsv = () => {
    const headers = [
      "Date",
      "Title",
      "Category",
      "Vendor",
      "Billing Type",
      "Amount (INR)",
      "Next Billing Date",
      "Payment Mode",
      "Payment URL",
      "Receipt URL",
      "Notes",
    ];
    const esc = (v: string | number | null | undefined) => {
      const s = String(v ?? "");
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const lines = [
      headers.join(","),
      ...filteredExpenses.map((e) =>
        [
          e.expenseDate,
          e.title,
          e.category,
          e.vendor || "",
          BILLING_TYPE_META[e.billingType]?.label || e.billingType,
          e.amountRupees,
          e.nextBillingDate || "",
          e.paymentMode || "",
          e.paymentUrl || "",
          e.receiptUrl || "",
          e.notes || "",
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `healing-milestones-expenses-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
            <Wallet className="h-5 w-5 text-[#D4AF37]" />
            <span>Project Expenses &amp; Billing</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Track monthly fixed bills, pay-per-use costs, one-time printing,
            yearly renewals, vendors, and upcoming billing dates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddSheet}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </button>
          <button
            type="button"
            disabled={filteredExpenses.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:border-zinc-500 hover:text-white disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadExpenses()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 transition hover:border-zinc-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Total Spent
          </div>
          <div className="mt-1 text-2xl font-extrabold text-white">
            {formatInr(summary.totalSpentPaise)}
          </div>
          <div className="text-[10px] text-zinc-500">
            {expenses.length} {expenses.length === 1 ? "entry" : "entries"} all
            time
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            This Month
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#F2D779]">
            {formatInr(summary.thisMonthSpentPaise)}
          </div>
          <div className="text-[10px] text-zinc-500">Current calendar month</div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Monthly Fixed
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-300">
            {formatInr(summary.monthlyFixedPaise)}
          </div>
          <div className="text-[10px] text-zinc-500">Recurring fixed bills</div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Due Next 30 Days
          </div>
          <div className="mt-1 text-2xl font-extrabold text-sky-300">
            {summary.upcoming30DaysPaise > 0
              ? formatInr(summary.upcoming30DaysPaise)
              : (summary.upcoming30DaysVariableCount || 0) > 0
                ? "Variable"
                : "₹0"}
          </div>
          <div className="text-[10px] text-zinc-500">
            {summary.upcoming30DaysCount}{" "}
            {summary.upcoming30DaysCount === 1 ? "bill" : "bills"}
            {(summary.upcoming30DaysVariableCount || 0) > 0
              ? ` (${summary.upcoming30DaysVariableCount} pay-per-use)`
              : " scheduled"}
          </div>
        </div>
      </div>

      {/* Upcoming Billing Dates Strip */}
      {upcomingBills.length > 0 && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#F2D779] uppercase">
              <CalendarClock className="h-4 w-4 text-[#D4AF37]" />
              <span>Upcoming Billing Dates ({upcomingBills.length})</span>
            </h3>
            <span className="text-[11px] text-zinc-500">
              Sorted by soonest due
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingBills.map((bill) => {
              const dueIn = bill.nextBillingDate
                ? daysUntil(bill.nextBillingDate)
                : 999;
              const isOverdue = dueIn < 0;
              const isSoon = dueIn >= 0 && dueIn <= 7;
              const catStyle = getCategoryStyle(bill.category);
              const btMeta = BILLING_TYPE_META[bill.billingType];
              return (
                <div
                  key={bill.id}
                  className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 ${
                    isOverdue
                      ? "border-red-500/40 bg-red-950/20"
                      : isSoon
                        ? "border-amber-500/40 bg-amber-950/15"
                        : "border-zinc-800 bg-zinc-950/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-white">
                        {bill.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${catStyle.pill}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`}
                          />
                          {bill.category}
                        </span>
                        {bill.vendor && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                            <Building2 className="h-2.5 w-2.5 text-zinc-500" />
                            {bill.vendor}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      {bill.billingType === "pay_per_use" ? (
                        <div>
                          <div className="text-xs font-extrabold text-sky-300">
                            Variable
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {bill.amountPaise > 0
                              ? `Last: ${formatInr(bill.amountPaise)}`
                              : "Amount TBD"}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm font-extrabold text-white">
                          {formatInr(bill.amountPaise)}
                        </div>
                      )}
                      <span
                        className={`mt-0.5 inline-block rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${btMeta.pill}`}
                      >
                        {btMeta.short}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
                    <div
                      className={`text-[11px] font-bold ${
                        isOverdue
                          ? "text-red-400"
                          : isSoon
                            ? "text-amber-300"
                            : "text-zinc-300"
                      }`}
                    >
                      {isOverdue
                        ? `Overdue by ${Math.abs(dueIn)}d`
                        : dueIn === 0
                          ? "Due Today"
                          : dueIn <= 30
                            ? `Due in ${dueIn}d`
                            : formatShortDate(bill.nextBillingDate)}
                      <span className="ml-1.5 font-normal text-zinc-500">
                        ({formatShortDate(bill.nextBillingDate)})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {bill.paymentUrl && (
                        <a
                          href={bill.paymentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-2.5 py-1 text-[10px] font-extrabold text-[#F2D779] transition hover:bg-[#D4AF37]/25"
                        >
                          <span>Pay</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMarkPaidTarget(bill);
                          setMarkPaidAmount(
                            bill.billingType === "pay_per_use"
                              ? ""
                              : String(bill.amountRupees)
                          );
                          setMarkPaidDate(todayIso());
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-extrabold text-emerald-300 transition hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>
                          {bill.billingType === "pay_per_use"
                            ? "Log Bill"
                            : "Mark Paid"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters: Billing Type + Categories (with + Category) + Search */}
      <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Billing Type Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All Types" },
                { id: "monthly_fixed", label: "Monthly Fixed" },
                { id: "pay_per_use", label: "Pay-Per-Use" },
                { id: "wallet_topup", label: "Wallet / Top-Up" },
                { id: "yearly", label: "Yearly" },
                { id: "one_time", label: "One-Time" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBillingFilter(opt.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  billingFilter === opt.id
                    ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, vendor, notes..."
              className="w-full rounded-full border border-zinc-800 bg-zinc-950 py-1.5 pr-3 pl-8 text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Pills + Spend per Category */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
              categoryFilter === "all"
                ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            All Categories
          </button>

          {categories.map((cat) => {
            const style = getCategoryStyle(cat.name);
            const isSelected =
              categoryFilter.toLowerCase() === cat.name.toLowerCase();
            const catPaise = summary.categoryTotalsPaise[cat.name] || 0;
            return (
              <div key={cat.name} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() =>
                    setCategoryFilter(isSelected ? "all" : cat.name)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? style.active
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                  <span>{cat.name}</span>
                  {catPaise > 0 && (
                    <span className="text-[10px] opacity-80">
                      {formatInr(catPaise)}
                    </span>
                  )}
                </button>
                {!cat.isDefault && cat.id && catPaise === 0 && (
                  <button
                    type="button"
                    title={`Remove custom category "${cat.name}"`}
                    onClick={() => void handleDeleteCustomCategory(cat)}
                    className="-ml-1.5 rounded-full bg-zinc-900 p-0.5 text-zinc-500 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          {!addingCat ? (
            <button
              type="button"
              onClick={() => setAddingCat(true)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-700 bg-zinc-950/60 px-2.5 py-1 text-[11px] font-bold text-zinc-400 transition hover:border-[#D4AF37] hover:text-[#F2D779]"
            >
              <Plus className="h-3 w-3" />
              <span>Category</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-zinc-950 py-0.5 pr-1 pl-2.5">
              <input
                type="text"
                autoFocus
                maxLength={64}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAddCategory();
                  } else if (e.key === "Escape") {
                    setAddingCat(false);
                    setNewCatName("");
                  }
                }}
                placeholder="New category..."
                className="w-28 bg-transparent text-[11px] font-semibold text-white placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={savingCat || !newCatName.trim()}
                onClick={() => void handleAddCategory()}
                className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-extrabold text-zinc-950 disabled:opacity-40"
              >
                {savingCat ? "..." : "Add"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingCat(false);
                  setNewCatName("");
                }}
                className="p-0.5 text-zinc-500 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expense Ledger List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-white">
            Expense History ({filteredExpenses.length})
          </span>
          {(billingFilter !== "all" ||
            categoryFilter !== "all" ||
            searchQuery.trim()) && (
            <span className="font-bold text-[#F2D779]">
              Filtered Total: {formatInr(filteredTotalPaise)}
            </span>
          )}
        </div>

        {loading && expenses.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 py-12 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
            <span>Loading expenses...</span>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 py-12 text-center">
            <Receipt className="mx-auto h-8 w-8 text-zinc-600" />
            <div className="mt-2 text-sm font-bold text-zinc-300">
              No expenses found
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Tap &ldquo;+ Add Expense&rdquo; to log your first project bill or
              renewal date.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {displayEntries.map((entry, entryIdx) => {
              const accent =
                EXPENSE_CARD_ACCENTS[entryIdx % EXPENSE_CARD_ACCENTS.length];
              if (entry.kind === "single") {
                const exp = entry.item;
                const catStyle = getCategoryStyle(exp.category);
                const btMeta =
                  BILLING_TYPE_META[exp.billingType] ||
                  BILLING_TYPE_META.one_time;
                return (
                  <div
                    key={exp.id}
                    className={`rounded-2xl border border-l-4 p-4 shadow-[0_6px_22px_rgba(0,0,0,0.32)] transition ${accent.card}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accent.iconWrap}`}
                        >
                          <Receipt className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-white">
                              {exp.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${catStyle.pill}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`}
                              />
                              {exp.category}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${btMeta.pill}`}
                            >
                              {btMeta.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                            {exp.vendor && (
                              <span className="inline-flex items-center gap-1 font-semibold text-zinc-200">
                                <Building2 className="h-3 w-3 text-[#D4AF37]" />
                                {exp.vendor}
                              </span>
                            )}
                            <span>Paid: {formatShortDate(exp.expenseDate)}</span>
                            {exp.paymentMode && (
                              <span className="rounded bg-zinc-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                                {exp.paymentMode}
                              </span>
                            )}
                            {exp.paymentUrl && (
                              <a
                                href={exp.paymentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/20"
                              >
                                <span>Pay Page</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                            {exp.receiptUrl && (
                              <a
                                href={exp.receiptUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-bold text-zinc-300 hover:text-white hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Receipt
                              </a>
                            )}
                          </div>

                          {exp.notes && (
                            <p className="text-[11px] text-zinc-500">
                              {exp.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="text-right">
                          <div
                            className={`font-mono text-base font-black ${accent.amount}`}
                          >
                            {formatInr(exp.amountPaise)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Edit expense"
                            onClick={() => openEditSheet(exp)}
                            className="rounded-xl border border-white/10 bg-zinc-950/80 p-2 text-zinc-400 transition hover:border-zinc-500 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete expense"
                            onClick={() => setDeleteTarget(exp)}
                            className="rounded-xl border border-white/10 bg-zinc-950/80 p-2 text-zinc-500 transition hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              // Grouped Pay-Per-Use / Monthly Fixed / Yearly Card
              const catStyle = getCategoryStyle(entry.category);
              const btMeta =
                BILLING_TYPE_META[entry.billingType] ||
                BILLING_TYPE_META.pay_per_use;
              const isExpanded = Boolean(expandedGroups[entry.key]);
              const oldestPaid =
                entry.paidItems[entry.paidItems.length - 1] || entry.activeItem;
              const GroupIcon =
                entry.billingType === "wallet_topup"
                  ? Wallet
                  : entry.billingType === "pay_per_use"
                    ? CalendarClock
                    : Repeat;

              return (
                <div
                  key={entry.key}
                  className={`overflow-hidden rounded-2xl border border-l-4 shadow-[0_6px_22px_rgba(0,0,0,0.32)] transition ${accent.card}`}
                >
                  <div className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accent.iconWrap}`}
                        >
                          <GroupIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-white">
                              {entry.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${catStyle.pill}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`}
                              />
                              {entry.category}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${btMeta.pill}`}
                            >
                              <Repeat className="h-2.5 w-2.5" />
                              {btMeta.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                            {entry.vendor && (
                              <span className="inline-flex items-center gap-1 font-semibold text-zinc-200">
                                <Building2 className="h-3 w-3 text-[#D4AF37]" />
                                {entry.vendor}
                              </span>
                            )}
                            <span>
                              {entry.paidItems.length}{" "}
                              {entry.billingType === "wallet_topup"
                                ? entry.paidItems.length === 1
                                  ? "top-up"
                                  : "top-ups"
                                : entry.paidItems.length === 1
                                  ? "bill"
                                  : "bills"}{" "}
                              logged
                            </span>
                            {entry.billingType === "wallet_topup" &&
                              entry.paidItems[0] && (
                                <span>
                                  Last:{" "}
                                  {formatShortDate(
                                    entry.paidItems[0].expenseDate
                                  )}
                                </span>
                              )}
                            {entry.nextBillingDate && (
                              <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                                <CalendarClock className="h-3 w-3" />
                                Next Bill:{" "}
                                {formatShortDate(entry.nextBillingDate)}
                              </span>
                            )}
                            {entry.paymentUrl && (
                              <a
                                href={entry.paymentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/20"
                              >
                                <span>
                                  {entry.billingType === "wallet_topup"
                                    ? "Top-Up Page"
                                    : "Pay Page"}
                                </span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`font-mono text-base font-black ${accent.amount}`}
                        >
                          {entry.totalPaise > 0
                            ? formatInr(entry.totalPaise)
                            : "TBD"}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {entry.paidItems.length > 1
                            ? `Total (${entry.paidItems.length} bills)`
                            : entry.paidItems.length === 1
                              ? formatShortDate(entry.paidItems[0].expenseDate)
                              : "Upcoming cycle"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Grouped Card Quick Actions Footer Band */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-black/25 px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [entry.key]: !prev[entry.key],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-zinc-600 hover:text-white"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5 text-[#D4AF37]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[#D4AF37]" />
                        )}
                        <span>
                          {isExpanded ? "Hide" : "View"} History (
                          {entry.items.length})
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            openPastBillSheet(
                              entry.activeItem,
                              entry.billingType === "wallet_topup"
                                ? todayIso()
                                : addMonthsIso(
                                    oldestPaid.expenseDate || todayIso(),
                                    -1
                                  )
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 py-1.5 text-[11px] font-extrabold text-[#F2D779] transition hover:bg-[#D4AF37]/20"
                        >
                          <Plus className="h-3 w-3" />
                          <span>
                            {entry.billingType === "wallet_topup"
                              ? "Add Top-Up"
                              : "Add Past Bill"}
                          </span>
                        </button>

                        {entry.billingType !== "wallet_topup" &&
                          (entry.nextBillingDate ? (
                            <button
                              type="button"
                              onClick={() => {
                                setMarkPaidTarget(entry.activeItem);
                                setMarkPaidAmount(
                                  entry.billingType === "pay_per_use"
                                    ? ""
                                    : String(entry.activeItem.amountRupees)
                                );
                                setMarkPaidDate(todayIso());
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 text-[11px] font-extrabold text-emerald-300 transition hover:bg-emerald-500/20"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>
                                {entry.billingType === "pay_per_use"
                                  ? "Log Upcoming Bill"
                                  : "Mark Paid"}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                openEditSheet(entry.activeItem);
                                setTrackNextBill(true);
                                const base =
                                  entry.activeItem.expenseDate || todayIso();
                                setNextBillingDateInput(
                                  entry.billingType === "yearly"
                                    ? addMonthsIso(base, 12)
                                    : addMonthsIso(base, 1)
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/12 px-3 py-1.5 text-[11px] font-extrabold text-sky-300 transition hover:bg-sky-500/20"
                            >
                              <CalendarClock className="h-3 w-3" />
                              <span>Set Due Date</span>
                            </button>
                          ))}
                    </div>
                  </div>

                  {/* Expanded Monthly History Rows inside the same card */}
                  {isExpanded && (
                    <div className="divide-y divide-zinc-800/70 border-t border-zinc-800 bg-zinc-950/60">
                      {entry.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-zinc-200">
                                {item.amountPaise > 0
                                  ? formatShortDate(item.expenseDate)
                                  : "Upcoming Cycle (TBD)"}
                              </span>
                              {item.nextBillingDate && (
                                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                                  Next: {formatShortDate(item.nextBillingDate)}
                                </span>
                              )}
                              {item.paymentMode && item.amountPaise > 0 && (
                                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                                  {item.paymentMode}
                                </span>
                              )}
                              {item.receiptUrl && (
                                <a
                                  href={item.receiptUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#F2D779] hover:underline"
                                >
                                  <ExternalLink className="h-2.5 w-2.5" />
                                  Receipt
                                </a>
                              )}
                            </div>
                            {item.notes && (
                              <div className="text-[11px] text-zinc-500">
                                {item.notes}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-white">
                              {item.amountPaise > 0
                                ? formatInr(item.amountPaise)
                                : "TBD"}
                            </span>
                            <button
                              type="button"
                              title="Edit bill"
                              onClick={() => openEditSheet(item)}
                              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              title="Delete bill"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Expense Bottom Sheet (Mobile) / Modal (Desktop) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !saving && setSheetOpen(false)}
        >
          <form
            onSubmit={handleSaveExpense}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-[#121216] p-5 pb-7 shadow-2xl sm:rounded-2xl sm:border sm:p-6"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />

            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                <Wallet className="h-4 w-4 text-[#D4AF37]" />
                <span>{editingId ? "Edit Expense" : "Add Project Expense"}</span>
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setSheetOpen(false)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Billing Type */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Billing Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      "one_time",
                      "monthly_fixed",
                      "pay_per_use",
                      "wallet_topup",
                      "yearly",
                    ] as BillingType[]
                  ).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => handleSelectBillingType(bt)}
                      className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                        billingTypeInput === bt
                          ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-white"
                      }`}
                    >
                      {BILLING_TYPE_META[bt].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Picker + Inline Add */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Category
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {categories.map((cat) => {
                    const style = getCategoryStyle(cat.name);
                    const selected =
                      categoryInput.toLowerCase() === cat.name.toLowerCase();
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setCategoryInput(cat.name)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          selected
                            ? style.active
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-white"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                        />
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}

                  {!addingCat ? (
                    <button
                      type="button"
                      onClick={() => setAddingCat(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-zinc-400 hover:border-[#D4AF37] hover:text-[#F2D779]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>New</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-zinc-950 py-1 pr-1.5 pl-3">
                      <input
                        type="text"
                        autoFocus
                        maxLength={64}
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddCategory();
                          }
                        }}
                        placeholder="Category name"
                        className="w-28 bg-transparent text-xs font-semibold text-white placeholder-zinc-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingCat || !newCatName.trim()}
                        onClick={() => void handleAddCategory()}
                        className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-extrabold text-zinc-950 disabled:opacity-40"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Vendor Name + Smart Suggestions */}
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Vendor / Provider
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={vendorInput}
                  onChange={(e) => setVendorInput(e.target.value)}
                  placeholder="e.g. Render, Hostinger, Google Gemini, Twilio, Local Printer"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
                {vendorChips.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {vendorChips.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVendorInput(v)}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                          vendorInput.trim().toLowerCase() === v.toLowerCase()
                            ? "border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F2D779]"
                            : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Title + Amount */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                    Title / Item *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="e.g. Render Starter Plan / 1000 Shield Stickers"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                    Amount (₹){" "}
                    {billingTypeInput === "pay_per_use" && trackNextBill
                      ? "(Optional if TBD)"
                      : "*"}
                  </label>
                  <input
                    type="number"
                    required={
                      !(billingTypeInput === "pay_per_use" && trackNextBill)
                    }
                    min="0"
                    step="0.01"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={
                      billingTypeInput === "pay_per_use" && trackNextBill
                        ? "TBD"
                        : "600"
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-extrabold text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Dates: Paid Date + Optional Upcoming Billing Tracker */}
              <div className="space-y-2.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                      Paid / Bill Date
                    </label>
                    <input
                      type="date"
                      value={expenseDateInput}
                      onChange={(e) => setExpenseDateInput(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  {billingTypeInput !== "one_time" &&
                    billingTypeInput !== "wallet_topup" &&
                    trackNextBill && (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-sky-300">
                        Next Billing / Renewal Date
                      </label>
                      <input
                        type="date"
                        value={nextBillingDateInput}
                        onChange={(e) =>
                          setNextBillingDateInput(e.target.value)
                        }
                        className="w-full rounded-xl border border-sky-500/40 bg-zinc-950 px-3 py-2 text-xs font-semibold text-sky-200 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {billingTypeInput !== "one_time" &&
                  billingTypeInput !== "wallet_topup" && (
                  <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-[11px]">
                    <input
                      type="checkbox"
                      checked={trackNextBill}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setTrackNextBill(checked);
                        if (checked && !nextBillingDateInput) {
                          const base = expenseDateInput || todayIso();
                          setNextBillingDateInput(
                            billingTypeInput === "yearly"
                              ? addMonthsIso(base, 12)
                              : addMonthsIso(base, 1)
                          );
                        }
                        if (!checked) {
                          setNextBillingDateInput("");
                        }
                      }}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#D4AF37]"
                    />
                    <span className="text-zinc-300">
                      <span className="font-bold text-white">
                        Track upcoming billing date
                      </span>{" "}
                      <span className="text-zinc-500">
                        — turn OFF when logging past months (e.g. Sep, Oct, Nov)
                        so only the active bill shows in Upcoming.
                      </span>
                    </span>
                  </label>
                )}
              </div>

              {/* Payment Mode */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-400">
                  Payment Mode
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentModeInput(mode)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                        paymentModeInput === mode
                          ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Page Link & Receipt Link */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#F2D779]">
                    Payment / Billing Page Link (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={1000}
                    value={paymentUrlInput}
                    onChange={(e) => setPaymentUrlInput(e.target.value)}
                    placeholder="https://dashboard.render.com/billing"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Receipt / Bill Link (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={1000}
                    value={receiptUrlInput}
                    onChange={(e) => setReceiptUrlInput(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Auto-debit on 1st"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => setSheetOpen(false)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{editingId ? "Save Changes" : "Save Expense"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Bill Paid Modal */}
      {markPaidTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !markingPaid && setMarkPaidTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#121216] p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-white">
              {markPaidTarget.billingType === "pay_per_use"
                ? "Log Final Cycle Bill"
                : "Mark Bill as Paid"}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {markPaidTarget.title}
              {markPaidTarget.vendor ? ` • ${markPaidTarget.vendor}` : ""}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Final Amount Paid (₹)
                </label>
                <input
                  type="number"
                  autoFocus
                  min="0.01"
                  step="0.01"
                  value={markPaidAmount}
                  onChange={(e) => setMarkPaidAmount(e.target.value)}
                  placeholder={
                    markPaidTarget.amountPaise > 0
                      ? `Last bill: ${markPaidTarget.amountRupees}`
                      : "Enter final bill amount"
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm font-extrabold text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Paid Date
                </label>
                <input
                  type="date"
                  value={markPaidDate}
                  onChange={(e) => setMarkPaidDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Archives the previous cycle and advances the next billing date
                automatically (
                {markPaidTarget.billingType === "yearly"
                  ? "+1 year"
                  : "+1 month"}
                ).
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={markingPaid}
                onClick={() => setMarkPaidTarget(null)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={markingPaid}
                onClick={() => void handleConfirmMarkPaid()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {markingPaid ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Confirm Paid</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Expense Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-[#121216] p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-white">
              Delete this expense?
            </h3>
            <p className="mt-1.5 text-xs text-zinc-400">
              <span className="font-bold text-white">{deleteTarget.title}</span>{" "}
              ({formatInr(deleteTarget.amountPaise)}) will be permanently
              removed from your ledger.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-red-400 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

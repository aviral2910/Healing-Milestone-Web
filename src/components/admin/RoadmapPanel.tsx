"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  FolderPlus,
  Lightbulb,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

const API_BASE = "https://healing-milestones-api.onrender.com/api/admin/roadmap";

type PhaseStatus = "active" | "planned" | "completed";
type TaskStatus = "todo" | "in_progress" | "done";
type TaskPriority = "high" | "medium" | "low";
type CostType = "free" | "one_time" | "monthly" | "yearly";

interface RoadmapPhaseItem {
  id: string;
  name: string;
  timeframe?: string | null;
  status: PhaseStatus;
  sortOrder: number;
  notes?: string | null;
}

interface RoadmapTaskItem {
  id: string;
  phaseId?: string | null;
  title: string;
  category?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  costType: CostType;
  estimatedCostPaise: number;
  estimatedCostRupees: number;
  targetDate?: string | null;
  notes?: string | null;
  linkedExpenseId?: string | null;
}

interface RoadmapSummary {
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
  highPriorityOpen: number;
  remainingOneTimePaise: number;
  plannedMonthlyPaise: number;
  plannedYearlyPaise: number;
}

const CATEGORY_OPTIONS = [
  "Stickers",
  "Cloud",
  "AI",
  "Calls",
  "Marketing",
  "App",
  "Web",
  "Domain",
  "Trademark",
  "Other",
] as const;

const PHASE_STATUS_META: Record<
  PhaseStatus,
  { label: string; accent: string; pill: string; dot: string }
> = {
  active: {
    label: "Active",
    accent: "border-l-[#D4AF37]",
    pill: "border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F2D779]",
    dot: "bg-[#D4AF37]",
  },
  planned: {
    label: "Planned",
    accent: "border-l-sky-500/80",
    pill: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    dot: "bg-sky-400",
  },
  completed: {
    label: "Completed",
    accent: "border-l-emerald-500/80",
    pill: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400",
  },
};

const PRIORITY_META: Record<TaskPriority, { label: string; pill: string }> = {
  high: {
    label: "High",
    pill: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  medium: {
    label: "Medium",
    pill: "border-amber-500/40 bg-amber-500/12 text-amber-200",
  },
  low: {
    label: "Low",
    pill: "border-zinc-700 bg-zinc-800/80 text-zinc-400",
  },
};

const COST_TYPE_META: Record<CostType, { label: string; suffix: string }> = {
  free: { label: "Free (₹0)", suffix: "" },
  one_time: { label: "One-Time", suffix: "" },
  monthly: { label: "Monthly", suffix: "/mo" },
  yearly: { label: "Yearly", suffix: "/yr" },
};

function formatInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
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

function nextTaskStatus(current: TaskStatus): TaskStatus {
  if (current === "todo") return "in_progress";
  if (current === "in_progress") return "done";
  return "todo";
}

export function RoadmapPanel({
  user,
  isSuperAdmin = false,
  onStatusMsg,
}: {
  user: User | null;
  isSuperAdmin?: boolean;
  onStatusMsg: (msg: { type: "ok" | "err"; text: string } | null) => void;
}) {
  const [phases, setPhases] = useState<RoadmapPhaseItem[]>([]);
  const [tasks, setTasks] = useState<RoadmapTaskItem[]>([]);
  const [summary, setSummary] = useState<RoadmapSummary>({
    totalTasks: 0,
    doneTasks: 0,
    inProgressTasks: 0,
    highPriorityOpen: 0,
    remainingOneTimePaise: 0,
    plannedMonthlyPaise: 0,
    plannedYearlyPaise: 0,
  });
  const [loading, setLoading] = useState(false);

  // Filters & collapsed phases
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedPhases, setCollapsedPhases] = useState<
    Record<string, boolean>
  >({});

  // Phase Sheet
  const [phaseSheetOpen, setPhaseSheetOpen] = useState(false);
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [phaseName, setPhaseName] = useState("");
  const [phaseTimeframe, setPhaseTimeframe] = useState("");
  const [phaseStatus, setPhaseStatus] = useState<PhaseStatus>("active");
  const [phaseNotes, setPhaseNotes] = useState("");
  const [savingPhase, setSavingPhase] = useState(false);

  // Task Sheet
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskPhaseId, setTaskPhaseId] = useState<string>("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState<string>("App");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskStatus, setTaskStatus] = useState<TaskStatus>("todo");
  const [taskCostType, setTaskCostType] = useState<CostType>("free");
  const [taskCostInput, setTaskCostInput] = useState("");
  const [taskTargetDate, setTaskTargetDate] = useState("");
  const [taskNotes, setTaskNotes] = useState("");
  const [savingTask, setSavingTask] = useState(false);

  // Log-as-Expense modal
  const [expenseModalTask, setExpenseModalTask] =
    useState<RoadmapTaskItem | null>(null);
  const [actualAmount, setActualAmount] = useState("");
  const [expenseVendor, setExpenseVendor] = useState("");
  const [expensePaymentMode, setExpensePaymentMode] = useState("UPI");
  const [expenseDate, setExpenseDate] = useState(todayIso);
  const [markDoneOnLog, setMarkDoneOnLog] = useState(true);
  const [loggingExpense, setLoggingExpense] = useState(false);

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState<
    | { kind: "phase"; id: string; name: string }
    | { kind: "task"; id: string; name: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const loadRoadmap = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(API_BASE, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed to load roadmap (${res.status})`);
      }
      setPhases(Array.isArray(data.phases) ? data.phases : []);
      setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not load roadmap.",
      });
    } finally {
      setLoading(false);
    }
  }, [user, onStatusMsg]);

  useEffect(() => {
    void loadRoadmap();
  }, [loadRoadmap]);

  const openNewPhaseSheet = () => {
    setEditingPhaseId(null);
    setPhaseName(`Phase ${phases.length + 1}: `);
    setPhaseTimeframe("");
    setPhaseStatus(phases.length === 0 ? "active" : "planned");
    setPhaseNotes("");
    setPhaseSheetOpen(true);
  };

  const openEditPhaseSheet = (p: RoadmapPhaseItem) => {
    setEditingPhaseId(p.id);
    setPhaseName(p.name);
    setPhaseTimeframe(p.timeframe || "");
    setPhaseStatus(p.status);
    setPhaseNotes(p.notes || "");
    setPhaseSheetOpen(true);
  };

  const handleSavePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !phaseName.trim()) return;
    setSavingPhase(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const url = editingPhaseId
        ? `${API_BASE}/phases/${editingPhaseId}`
        : `${API_BASE}/phases`;
      const res = await fetch(url, {
        method: editingPhaseId ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: phaseName.trim(),
          timeframe: phaseTimeframe.trim() || null,
          status: phaseStatus,
          notes: phaseNotes.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setPhaseSheetOpen(false);
      await loadRoadmap();
      onStatusMsg({
        type: "ok",
        text: editingPhaseId ? "Phase updated." : "Phase created.",
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save phase.",
      });
    } finally {
      setSavingPhase(false);
    }
  };

  const openNewTaskSheet = (defaultPhaseId?: string | null) => {
    setEditingTaskId(null);
    setTaskPhaseId(defaultPhaseId || "");
    setTaskTitle("");
    setTaskCategory("App");
    setTaskPriority("medium");
    setTaskStatus("todo");
    setTaskCostType("free");
    setTaskCostInput("");
    setTaskTargetDate("");
    setTaskNotes("");
    setTaskSheetOpen(true);
  };

  const openEditTaskSheet = (t: RoadmapTaskItem) => {
    setEditingTaskId(t.id);
    setTaskPhaseId(t.phaseId || "");
    setTaskTitle(t.title);
    setTaskCategory(t.category || "Other");
    setTaskPriority(t.priority);
    setTaskStatus(t.status);
    setTaskCostType(t.costType);
    setTaskCostInput(
      t.estimatedCostPaise > 0 ? String(t.estimatedCostRupees) : ""
    );
    setTaskTargetDate(t.targetDate || "");
    setTaskNotes(t.notes || "");
    setTaskSheetOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !taskTitle.trim()) return;
    const costNum =
      taskCostType === "free" ? 0 : parseFloat(taskCostInput || "0");
    if (Number.isNaN(costNum) || costNum < 0) {
      onStatusMsg({ type: "err", text: "Enter a valid estimated cost." });
      return;
    }
    setSavingTask(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const url = editingTaskId
        ? `${API_BASE}/tasks/${editingTaskId}`
        : `${API_BASE}/tasks`;
      const res = await fetch(url, {
        method: editingTaskId ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phaseId: taskPhaseId || null,
          clearPhase: editingTaskId ? !taskPhaseId : false,
          title: taskTitle.trim(),
          category: taskCategory || null,
          priority: taskPriority,
          status: taskStatus,
          costType: taskCostType,
          estimatedCostRupees: costNum,
          targetDate: taskTargetDate || null,
          notes: taskNotes.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setTaskSheetOpen(false);
      await loadRoadmap();
      onStatusMsg({
        type: "ok",
        text: editingTaskId ? "Task updated." : "Task added.",
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save task.",
      });
    } finally {
      setSavingTask(false);
    }
  };

  const handleCycleTaskStatus = async (task: RoadmapTaskItem) => {
    if (!user) return;
    const next = nextTaskStatus(task.status);
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: next } : t))
    );
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      await loadRoadmap();
    } catch {
      await loadRoadmap();
    }
  };

  const handleConfirmLogExpense = async () => {
    if (!user || !expenseModalTask) return;
    const amt = parseFloat(actualAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      onStatusMsg({ type: "err", text: "Enter a valid actual amount (> 0)." });
      return;
    }
    setLoggingExpense(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(
        `${API_BASE}/tasks/${expenseModalTask.id}/log-expense`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            actualAmountRupees: amt,
            vendor: expenseVendor.trim() || null,
            paymentMode: expensePaymentMode,
            expenseDate: expenseDate || todayIso(),
            markDone: markDoneOnLog,
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Failed (${res.status})`);
      }
      setExpenseModalTask(null);
      await loadRoadmap();
      onStatusMsg({
        type: "ok",
        text: `Logged "${expenseModalTask.title}" into Project Expenses!`,
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not log expense.",
      });
    } finally {
      setLoggingExpense(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteConfirm) return;
    setDeleting(true);
    onStatusMsg(null);
    try {
      const token = await user.getIdToken();
      const url =
        deleteConfirm.kind === "phase"
          ? `${API_BASE}/phases/${deleteConfirm.id}`
          : `${API_BASE}/tasks/${deleteConfirm.id}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail || `Delete failed (${res.status})`);
      }
      setDeleteConfirm(null);
      await loadRoadmap();
      onStatusMsg({
        type: "ok",
        text:
          deleteConfirm.kind === "phase"
            ? "Phase deleted (its tasks moved to Quick Ideas / Backlog)."
            : "Task deleted.",
      });
    } catch (err) {
      onStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const priorityRank: Record<TaskPriority, number> = {
      high: 0,
      medium: 1,
      low: 2,
    };
    return tasks
      .filter((t) => {
        if (statusFilter !== "all" && t.status !== statusFilter) return false;
        if (priorityFilter !== "all" && t.priority !== priorityFilter)
          return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          (t.category || "").toLowerCase().includes(q) ||
          (t.notes || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aDone = a.status === "done" ? 1 : 0;
        const bDone = b.status === "done" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        const aPr = priorityRank[a.priority] ?? 3;
        const bPr = priorityRank[b.priority] ?? 3;
        return aPr - bPr;
      });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const backlogTasks = useMemo(
    () => filteredTasks.filter((t) => !t.phaseId),
    [filteredTasks]
  );

  const overallPct =
    summary.totalTasks > 0
      ? Math.round((summary.doneTasks / summary.totalTasks) * 100)
      : 0;

  const renderTaskRow = (task: RoadmapTaskItem) => {
    const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
    const cMeta = COST_TYPE_META[task.costType] || COST_TYPE_META.free;
    const isDone = task.status === "done";
    const isInProgress = task.status === "in_progress";

    return (
      <div
        key={task.id}
        className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 transition ${
          isDone ? "bg-zinc-950/30 opacity-75" : "hover:bg-zinc-900/50"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button
            type="button"
            title="Tap to cycle status (To-Do → In Progress → Done)"
            onClick={() => void handleCycleTaskStatus(task)}
            className="mt-0.5 shrink-0 transition active:scale-90"
          >
            {isDone ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : isInProgress ? (
              <Clock className="h-5 w-5 text-[#F2D779]" />
            ) : (
              <Circle className="h-5 w-5 text-zinc-600 hover:text-zinc-300" />
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-xs font-extrabold sm:text-sm ${
                  isDone ? "text-zinc-500 line-through" : "text-white"
                }`}
              >
                {task.title}
              </span>
              {isInProgress && (
                <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2 py-0.5 text-[9px] font-extrabold text-[#F2D779]">
                  In Progress
                </span>
              )}
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pMeta.pill}`}
              >
                {pMeta.label}
              </span>
              {task.category && (
                <span className="rounded-full bg-zinc-800/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                  {task.category}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
              {task.costType !== "free" && task.estimatedCostPaise > 0 ? (
                <span className="font-mono font-bold text-[#F2D779]">
                  Est. {formatInr(task.estimatedCostPaise)}
                  {cMeta.suffix}
                </span>
              ) : (
                <span className="text-zinc-500">Est. Free (₹0)</span>
              )}
              {task.targetDate && (
                <span className="inline-flex items-center gap-1 text-zinc-400">
                  <Calendar className="h-3 w-3 text-zinc-500" />
                  {formatShortDate(task.targetDate)}
                </span>
              )}
              {task.linkedExpenseId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <Wallet className="h-2.5 w-2.5" />
                  Logged in Expenses
                </span>
              )}
            </div>

            {task.notes && (
              <p className="text-[11px] text-zinc-500">{task.notes}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isSuperAdmin && !task.linkedExpenseId && task.costType !== "free" && (
            <button
              type="button"
              onClick={() => {
                setExpenseModalTask(task);
                setActualAmount(
                  task.estimatedCostPaise > 0
                    ? String(task.estimatedCostRupees)
                    : ""
                );
                setExpenseVendor("");
                setExpensePaymentMode("UPI");
                setExpenseDate(todayIso());
                setMarkDoneOnLog(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-extrabold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Wallet className="h-3 w-3" />
              <span>Log Expense</span>
            </button>
          )}
          <button
            type="button"
            title="Edit task"
            onClick={() => openEditTaskSheet(task)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-white"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            title="Delete task"
            onClick={() =>
              setDeleteConfirm({ kind: "task", id: task.id, name: task.title })
            }
            className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-red-500/40 hover:text-red-400"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
            <ListChecks className="h-5 w-5 text-[#D4AF37]" />
            <span>Roadmap &amp; To-Do</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Plan Healing Milestones phase-by-phase, estimate future one-time &amp;
            monthly costs, and push completed items straight to Expenses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openNewTaskSheet(phases[0]?.id || null)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-lg shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </button>
          <button
            type="button"
            onClick={openNewPhaseSheet}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3.5 py-2 text-xs font-extrabold text-[#F2D779] transition hover:bg-[#D4AF37]/20"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>New Phase</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadRoadmap()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 transition hover:border-zinc-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Overall Progress
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">
            {summary.doneTasks}/{summary.totalTasks}
          </div>
          <div className="text-[10px] text-zinc-500">
            {overallPct}% completed
            {summary.inProgressTasks > 0
              ? ` • ${summary.inProgressTasks} active`
              : ""}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Est. One-Time (Left)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-white">
            {formatInr(summary.remainingOneTimePaise)}
          </div>
          <div className="text-[10px] text-zinc-500">
            Unfinished one-time tasks
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            Planned Recurring
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#F2D779]">
            {formatInr(summary.plannedMonthlyPaise)}
            <span className="text-xs font-bold text-zinc-400">/mo</span>
          </div>
          <div className="text-[10px] text-zinc-500">
            {summary.plannedYearlyPaise > 0
              ? `+ ${formatInr(summary.plannedYearlyPaise)}/yr planned`
              : "Upcoming monthly items"}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="text-[11px] font-semibold text-zinc-400">
            High Priority Open
          </div>
          <div className="mt-1 text-2xl font-extrabold text-rose-400">
            {summary.highPriorityOpen}
          </div>
          <div className="text-[10px] text-zinc-500">
            Across {phases.length} {phases.length === 1 ? "phase" : "phases"}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All" },
              { id: "todo", label: "To-Do" },
              { id: "in_progress", label: "In Progress" },
              { id: "done", label: "Done" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                statusFilter === opt.id
                  ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-zinc-800" />

          {(["all", "high", "medium", "low"] as const).map((pr) => (
            <button
              key={pr}
              type="button"
              onClick={() => setPriorityFilter(pr)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                priorityFilter === pr
                  ? "border-rose-400/60 bg-rose-500/15 text-rose-200"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
              }`}
            >
              {pr === "all" ? "Any Priority" : pr}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, notes..."
            className="w-full rounded-full border border-zinc-800 bg-zinc-950 py-1.5 pr-3 pl-8 text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {/* Phases List */}
      {loading && phases.length === 0 && tasks.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 py-12 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
          <span>Loading roadmap...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {phases.length === 0 && (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 py-10 text-center">
              <FolderPlus className="mx-auto h-8 w-8 text-zinc-600" />
              <div className="mt-2 text-sm font-bold text-zinc-300">
                No phases created yet
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Create your first phase (e.g. &ldquo;Phase 1: Free Distribution&rdquo;)
                or drop tasks into Quick Ideas below.
              </p>
              <button
                type="button"
                onClick={openNewPhaseSheet}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Create Phase 1</span>
              </button>
            </div>
          )}

          {phases.map((phase) => {
            const pMeta =
              PHASE_STATUS_META[phase.status] || PHASE_STATUS_META.planned;
            const allPhaseTasks = tasks.filter((t) => t.phaseId === phase.id);
            const visiblePhaseTasks = filteredTasks.filter(
              (t) => t.phaseId === phase.id
            );
            const doneCount = allPhaseTasks.filter(
              (t) => t.status === "done"
            ).length;
            const pct =
              allPhaseTasks.length > 0
                ? Math.round((doneCount / allPhaseTasks.length) * 100)
                : 0;
            const oneTimePaise = allPhaseTasks
              .filter((t) => t.costType === "one_time")
              .reduce((s, t) => s + t.estimatedCostPaise, 0);
            const monthlyPaise = allPhaseTasks
              .filter((t) => t.costType === "monthly")
              .reduce((s, t) => s + t.estimatedCostPaise, 0);
            const yearlyPaise = allPhaseTasks
              .filter((t) => t.costType === "yearly")
              .reduce((s, t) => s + t.estimatedCostPaise, 0);
            const isCollapsed = Boolean(collapsedPhases[phase.id]);

            return (
              <div
                key={phase.id}
                className={`overflow-hidden rounded-2xl border border-zinc-800/90 border-l-[3px] ${pMeta.accent} bg-zinc-900/75`}
              >
                {/* Phase Header */}
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-white">
                          {phase.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${pMeta.pill}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${pMeta.dot}`}
                          />
                          {pMeta.label}
                        </span>
                        {phase.timeframe && (
                          <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                            {phase.timeframe}
                          </span>
                        )}
                      </div>
                      {phase.notes && (
                        <p className="text-xs text-zinc-400">{phase.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openNewTaskSheet(phase.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 py-1.5 text-[11px] font-extrabold text-[#F2D779] transition hover:bg-[#D4AF37]/20"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Task</span>
                      </button>
                      <button
                        type="button"
                        title="Edit phase"
                        onClick={() => openEditPhaseSheet(phase)}
                        className="rounded-full border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete phase"
                        onClick={() =>
                          setDeleteConfirm({
                            kind: "phase",
                            id: phase.id,
                            name: phase.name,
                          })
                        }
                        className="rounded-full border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-red-500/40 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedPhases((prev) => ({
                            ...prev,
                            [phase.id]: !prev[phase.id],
                          }))
                        }
                        className="rounded-full border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:text-white"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Phase Progress & Estimated Cost Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2">
                    <div className="flex items-center gap-2.5 text-xs">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800 sm:w-32">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-bold text-zinc-300">
                        {doneCount}/{allPhaseTasks.length} done ({pct}%)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {oneTimePaise > 0 && (
                        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono font-bold text-white">
                          Est. {formatInr(oneTimePaise)} one-time
                        </span>
                      )}
                      {monthlyPaise > 0 && (
                        <span className="rounded-full bg-[#D4AF37]/12 px-2.5 py-0.5 font-mono font-bold text-[#F2D779]">
                          +{formatInr(monthlyPaise)}/mo
                        </span>
                      )}
                      {yearlyPaise > 0 && (
                        <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 font-mono font-bold text-violet-300">
                          +{formatInr(yearlyPaise)}/yr
                        </span>
                      )}
                      {oneTimePaise === 0 &&
                        monthlyPaise === 0 &&
                        yearlyPaise === 0 && (
                          <span className="text-zinc-500">Est. ₹0</span>
                        )}
                    </div>
                  </div>
                </div>

                {/* Phase Tasks */}
                {!isCollapsed && (
                  <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/80 bg-zinc-950/40">
                    {visiblePhaseTasks.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-zinc-500">
                        {allPhaseTasks.length === 0
                          ? "No tasks in this phase yet. Tap + Task to add one."
                          : "No tasks match your current filters."}
                      </div>
                    ) : (
                      visiblePhaseTasks.map(renderTaskRow)
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Quick Ideas / Backlog Bucket */}
          <div className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/55">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-[#F2D779]" />
                <h3 className="text-sm font-extrabold text-white">
                  Quick Ideas &amp; Backlog ({backlogTasks.length})
                </h3>
                <span className="hidden text-[11px] text-zinc-500 sm:inline">
                  Unassigned future ideas you can move into a phase anytime
                </span>
              </div>
              <button
                type="button"
                onClick={() => openNewTaskSheet(null)}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#D4AF37]/50 hover:text-[#F2D779]"
              >
                <Plus className="h-3 w-3" />
                <span>Add Idea</span>
              </button>
            </div>
            {backlogTasks.length > 0 && (
              <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/80 bg-zinc-950/40">
                {backlogTasks.map(renderTaskRow)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Phase Bottom Sheet */}
      {phaseSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !savingPhase && setPhaseSheetOpen(false)}
        >
          <form
            onSubmit={handleSavePhase}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border-t border-zinc-800 bg-[#121216] p-5 pb-7 shadow-2xl sm:rounded-2xl sm:border sm:p-6"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                {editingPhaseId ? "Edit Phase" : "Create New Phase"}
              </h3>
              <button
                type="button"
                onClick={() => setPhaseSheetOpen(false)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Phase Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={120}
                  value={phaseName}
                  onChange={(e) => setPhaseName(e.target.value)}
                  placeholder="e.g. Phase 1: Free Distribution & Launch"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Target Timeframe (Optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={phaseTimeframe}
                  onChange={(e) => setPhaseTimeframe(e.target.value)}
                  placeholder="e.g. Dec 2026 – Jan 2027"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["active", "planned", "completed"] as PhaseStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPhaseStatus(st)}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                          phaseStatus === st
                            ? PHASE_STATUS_META[st].pill
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {PHASE_STATUS_META[st].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Goal / Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={phaseNotes}
                  onChange={(e) => setPhaseNotes(e.target.value)}
                  placeholder="e.g. Distribute first 2,000 stickers & validate conversions"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={savingPhase}
                onClick={() => setPhaseSheetOpen(false)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPhase}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                {savingPhase && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingPhaseId ? "Save Phase" : "Create Phase"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Task Bottom Sheet */}
      {taskSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !savingTask && setTaskSheetOpen(false)}
        >
          <form
            onSubmit={handleSaveTask}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-[#121216] p-5 pb-7 shadow-2xl sm:rounded-2xl sm:border sm:p-6"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                {editingTaskId ? "Edit Task" : "Add Roadmap Task / Idea"}
              </h3>
              <button
                type="button"
                onClick={() => setTaskSheetOpen(false)}
                className="rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Phase
                </label>
                <select
                  value={taskPhaseId}
                  onChange={(e) => setTaskPhaseId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="">Quick Ideas &amp; Backlog (No Phase)</option>
                  {phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Task / Plan Title *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={200}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Print 5,000 Bike Shield Stickers / File Trademark"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                    Priority
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["high", "medium", "low"] as TaskPriority[]).map((pr) => (
                      <button
                        key={pr}
                        type="button"
                        onClick={() => setTaskPriority(pr)}
                        className={`rounded-xl border py-1.5 text-xs font-bold capitalize transition ${
                          taskPriority === pr
                            ? PRIORITY_META[pr].pill
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {pr}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                    Status
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "todo", label: "To-Do" },
                        { id: "in_progress", label: "Active" },
                        { id: "done", label: "Done" },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setTaskStatus(st.id)}
                        className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                          taskStatus === st.id
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-zinc-300">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_OPTIONS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTaskCategory(cat)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        taskCategory === cat
                          ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Estimated Cost */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-zinc-300">
                  Estimated Cost
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {(["free", "one_time", "monthly", "yearly"] as CostType[]).map(
                    (ct) => (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => {
                          setTaskCostType(ct);
                          if (ct === "free") setTaskCostInput("");
                        }}
                        className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                          taskCostType === ct
                            ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D779]"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {COST_TYPE_META[ct].label}
                      </button>
                    )
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {taskCostType !== "free" && (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#F2D779]">
                        Estimated Amount (₹{COST_TYPE_META[taskCostType].suffix})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={taskCostInput}
                        onChange={(e) => setTaskCostInput(e.target.value)}
                        placeholder="2500"
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs font-extrabold text-[#F2D779] placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                      Target Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={taskTargetDate}
                      onChange={(e) => setTaskTargetDate(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  placeholder="Details, vendor quotes, links..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={savingTask}
                onClick={() => setTaskSheetOpen(false)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTask}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-[#e8c755] disabled:opacity-50"
              >
                {savingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingTaskId ? "Save Task" : "Add Task"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Task as Expense Modal */}
      {expenseModalTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !loggingExpense && setExpenseModalTask(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#121216] p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-white">
              Log as Actual Expense
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {expenseModalTask.title}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Actual Amount Paid (₹) *
                </label>
                <input
                  type="number"
                  autoFocus
                  min="0.01"
                  step="0.01"
                  value={actualAmount}
                  onChange={(e) => setActualAmount(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm font-extrabold text-[#F2D779] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-300">
                  Vendor (Optional)
                </label>
                <input
                  type="text"
                  value={expenseVendor}
                  onChange={(e) => setExpenseVendor(e.target.value)}
                  placeholder="e.g. Local Printer / Render / Hostinger"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Paid Date
                  </label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-zinc-400">
                    Payment Mode
                  </label>
                  <select
                    value={expensePaymentMode}
                    onChange={(e) => setExpensePaymentMode(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={markDoneOnLog}
                  onChange={(e) => setMarkDoneOnLog(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#D4AF37]"
                />
                <span>Also mark this task as Done</span>
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={loggingExpense}
                onClick={() => setExpenseModalTask(null)}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingExpense}
                onClick={() => void handleConfirmLogExpense()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {loggingExpense && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Push to Expenses</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !deleting && setDeleteConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-[#121216] p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-white">
              Delete {deleteConfirm.kind === "phase" ? "phase" : "task"}?
            </h3>
            <p className="mt-1.5 text-xs text-zinc-400">
              <span className="font-bold text-white">{deleteConfirm.name}</span>{" "}
              {deleteConfirm.kind === "phase"
                ? "will be deleted. Any tasks inside it will be moved safely to Quick Ideas & Backlog."
                : "will be permanently deleted."}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteConfirm(null)}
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

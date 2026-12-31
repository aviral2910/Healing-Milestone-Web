"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  Car,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  ListChecks,
  LogOut,
  Menu,
  Package,
  QrCode,
  ScanLine,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

export type AdminSectionId =
  | "awareness"
  | "tags"
  | "orders"
  | "distribution"
  | "distributors"
  | "notifications"
  | "expenses"
  | "roadmap"
  | "access";

interface NavItemConfig {
  id: AdminSectionId;
  group: "OPERATIONS" | "DISTRIBUTION" | "CONTENT" | "SYSTEM";
  label: string;
  icon: typeof Car;
  badge?: string | number;
}

export function AdminShell({
  userEmail,
  roleLabel,
  allowedSections,
  activeSection,
  subSectionLabel,
  guideCount,
  batchCount,
  pendingOrdersCount,
  onSelectSection,
  onOpenGlobalScan,
  onSignOut,
  children,
}: {
  userEmail: string;
  roleLabel: string;
  allowedSections: AdminSectionId[];
  activeSection: AdminSectionId;
  subSectionLabel?: string;
  guideCount: number;
  batchCount: number;
  pendingOrdersCount?: number;
  onSelectSection: (section: AdminSectionId) => void;
  onOpenGlobalScan?: () => void;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [speedDialOpen, setSpeedDialOpen] = useState(false);
  const [fabDocked, setFabDocked] = useState(false);
  const [fabDragX, setFabDragX] = useState(0);
  const [edgeDragX, setEdgeDragX] = useState(0);
  const fabDragRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
    horizontal: boolean;
  } | null>(null);
  const edgeDragRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
    horizontal: boolean;
  } | null>(null);

  const allItems: NavItemConfig[] = [
    {
      id: "tags",
      group: "OPERATIONS",
      label: "Vehicle QR Stickers",
      icon: Car,
      badge: batchCount > 0 ? batchCount : undefined,
    },
    {
      id: "orders",
      group: "OPERATIONS",
      label: "Orders",
      icon: Package,
      badge:
        pendingOrdersCount && pendingOrdersCount > 0
          ? `${pendingOrdersCount} new`
          : undefined,
    },
    {
      id: "distribution",
      group: "DISTRIBUTION",
      label: "Distribution Tracker",
      icon: QrCode,
    },
    {
      id: "distributors",
      group: "DISTRIBUTION",
      label: "Distributors & Payouts",
      icon: Users,
    },
    {
      id: "awareness",
      group: "CONTENT",
      label: "Emergency Guides",
      icon: BookOpen,
      badge: guideCount > 0 ? guideCount : undefined,
    },
    {
      id: "notifications",
      group: "SYSTEM",
      label: "Push Notifications",
      icon: Bell,
    },
    {
      id: "expenses",
      group: "SYSTEM",
      label: "Expenses",
      icon: Wallet,
    },
    {
      id: "roadmap",
      group: "SYSTEM",
      label: "Roadmap & To-Do",
      icon: ListChecks,
    },
    {
      id: "access",
      group: "SYSTEM",
      label: "Access Control",
      icon: ShieldCheck,
    },
  ];

  const visibleItems = allItems.filter((item) =>
    allowedSections.includes(item.id)
  );
  const groups = (
    ["OPERATIONS", "DISTRIBUTION", "CONTENT", "SYSTEM"] as const
  ).filter((g) => visibleItems.some((item) => item.group === g));

  const activeItem =
    visibleItems.find((i) => i.id === activeSection) || visibleItems[0];
  const canGlobalScan =
    Boolean(onOpenGlobalScan) && allowedSections.includes("distribution");

  const renderNavList = (isCollapsed: boolean, onAfterSelect?: () => void) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => {
        const items = visibleItems.filter((i) => i.group === group);
        return (
          <div key={group} className="space-y-1">
            {!isCollapsed && (
              <div className="px-3 pb-1 text-[10px] font-extrabold tracking-[0.14em] text-zinc-500 uppercase">
                {group}
              </div>
            )}
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    onSelectSection(item.id);
                    onAfterSelect?.();
                  }}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/50 ${
                    isCollapsed ? "justify-center px-0" : ""
                  } ${
                    isActive
                      ? "bg-[#D4AF37]/14 text-white"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#D4AF37]" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-[#F2D779]"
                        : "text-zinc-500 group-hover:text-zinc-200"
                    }`}
                  />
                  {!isCollapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            typeof item.badge === "string" &&
                            item.badge.includes("new")
                              ? "bg-emerald-500/20 text-emerald-300"
                              : isActive
                                ? "bg-[#D4AF37]/20 text-[#F2D779]"
                                : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#09090B] text-zinc-100">
      {/* Desktop Left Sidebar (Pinned & Collapsible 248px <-> 72px) */}
      <aside
        className={`hidden h-full shrink-0 flex-col border-r border-zinc-800/90 bg-[#111114] transition-all duration-200 lg:flex ${
          collapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div
          className={`flex h-15 items-center border-b border-zinc-800/80 px-3.5 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Healing Milestones"
              className="h-8 w-8 shrink-0 rounded-full border border-[#D4AF37]/50 object-cover"
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold tracking-wide text-white">
                  Healing Milestones
                </div>
                <div className="gold-gradient-text w-fit text-[10px] font-bold tracking-widest uppercase">
                  Admin Console
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              title="Collapse sidebar"
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800/80 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-zinc-800/80 py-2">
            <button
              type="button"
              title="Expand sidebar"
              onClick={() => setCollapsed(false)}
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNavList(collapsed)}

        {/* Sidebar Footer */}
        <div className="border-t border-zinc-800/80 p-3">
          {!collapsed ? (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 px-3 py-2">
                <div className="inline-block rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#F2D779] uppercase">
                  {roleLabel}
                </div>
                <div className="mt-1 truncate text-[11px] font-semibold text-zinc-300">
                  {userEmail}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Link
                  href="/"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-[11px] font-bold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>View Site</span>
                </Link>
                <button
                  type="button"
                  title="Sign Out"
                  onClick={onSignOut}
                  className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Link
                href="/"
                title="View Site"
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 hover:border-zinc-700 hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <button
                type="button"
                title="Sign Out"
                onClick={onSignOut}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Drawer Panel */}
        <aside
          className={`relative flex h-full w-[280px] max-w-[85vw] flex-col border-r border-zinc-800 bg-[#111114] shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-14 items-center justify-between border-b border-zinc-800/90 px-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Healing Milestones"
                className="h-8 w-8 rounded-full border border-[#D4AF37]/50 object-cover"
              />
              <div>
                <div className="text-xs font-extrabold text-white">
                  Healing Milestones
                </div>
                <div className="gold-gradient-text w-fit text-[10px] font-bold tracking-widest uppercase">
                  Admin Console
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {renderNavList(false, () => setMobileOpen(false))}

          <div className="border-t border-zinc-800/90 p-4 space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
              <div className="inline-block rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#F2D779] uppercase">
                {roleLabel}
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-zinc-300">
                {userEmail}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Site</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Main Content Area (Independent Scroll) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Pinned Top Bar (Mobile + Desktop Breadcrumb) */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-800/90 bg-[#09090B]/95 px-4 backdrop-blur-md lg:h-15 lg:px-7">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => {
                setSpeedDialOpen(false);
                setMobileOpen(true);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden font-semibold text-zinc-500 lg:inline">
                Admin
              </span>
              <span className="hidden text-zinc-700 lg:inline">/</span>
              <span className="truncate text-sm font-extrabold text-white lg:text-xs">
                {activeItem?.label || "Admin"}
              </span>
              {subSectionLabel && (
                <>
                  <span className="hidden text-zinc-700 sm:inline">/</span>
                  <span className="hidden truncate font-bold text-[#F2D779] sm:inline">
                    {subSectionLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canGlobalScan && (
              <button
                type="button"
                onClick={onOpenGlobalScan}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1.5 text-xs font-extrabold text-zinc-950 shadow-md shadow-[#D4AF37]/20 transition hover:bg-[#e8c755]"
              >
                <ScanLine className="h-3.5 w-3.5" />
                <span>Scan QR</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <div className="flex-1 overflow-y-auto">
          <main className="mx-auto w-full max-w-6xl px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-6 lg:pb-12">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Floating Speed-Dial Section Switcher (Option G) */}
      {visibleItems.length > 1 && (
        <>
          {/* Dismiss Backdrop */}
          <div
            onClick={() => setSpeedDialOpen(false)}
            className={`fixed inset-0 z-[35] bg-black/55 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
              speedDialOpen
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          />

          {/* Floating Speed-Dial Stack + FAB */}
          <div className="pointer-events-none fixed right-4 bottom-5 z-40 flex flex-col items-end gap-2.5 lg:hidden">
            {/* Expanding Section Pills */}
            <div
              className={`flex flex-col items-end gap-2 transition-all duration-200 ${
                speedDialOpen && !fabDocked
                  ? "pointer-events-auto translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-3 opacity-0"
              }`}
            >
              {visibleItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const reverseDelay = (visibleItems.length - 1 - idx) * 35;
                return (
                  <button
                    key={item.id}
                    type="button"
                    style={{
                      transitionDelay:
                        speedDialOpen && !fabDocked
                          ? `${reverseDelay}ms`
                          : "0ms",
                    }}
                    onClick={() => {
                      onSelectSection(item.id);
                      setSpeedDialOpen(false);
                    }}
                    className={`flex items-center gap-2.5 rounded-full border py-1.5 pr-2 pl-3.5 text-xs font-extrabold shadow-xl transition-all duration-200 active:scale-95 ${
                      speedDialOpen && !fabDocked
                        ? "translate-y-0 scale-100"
                        : "translate-y-2 scale-95"
                    } ${
                      isActive
                        ? "border-[#D4AF37]/70 bg-[#1C180E] text-white shadow-[#D4AF37]/20"
                        : "border-zinc-700/90 bg-[#141418]/95 text-zinc-200 hover:border-zinc-600"
                    }`}
                  >
                    <span className="whitespace-nowrap">{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          typeof item.badge === "string" &&
                          item.badge.includes("new")
                            ? "bg-emerald-500/20 text-emerald-300"
                            : isActive
                              ? "bg-[#D4AF37]/25 text-[#F2D779]"
                              : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        isActive
                          ? "bg-[#D4AF37] text-zinc-950"
                          : "bg-zinc-800/90 text-zinc-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Main Floating Trigger Button (Swipe right to dock to edge) */}
            <button
              type="button"
              aria-label={
                speedDialOpen
                  ? "Close section menu"
                  : "Switch admin section (swipe right to hide)"
              }
              aria-expanded={speedDialOpen}
              style={{
                transform: fabDocked
                  ? "translateX(84px)"
                  : fabDragX > 0
                    ? `translateX(${fabDragX}px)`
                    : undefined,
                opacity: fabDocked
                  ? 0
                  : Math.max(0.35, 1 - fabDragX / 95),
              }}
              onPointerDown={(e) => {
                if (fabDocked) return;
                fabDragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  moved: false,
                  horizontal: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = fabDragRef.current;
                if (!drag) return;
                const dx = e.clientX - drag.startX;
                const dy = e.clientY - drag.startY;
                if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                  drag.moved = true;
                }
                if (
                  !drag.horizontal &&
                  dx > 8 &&
                  Math.abs(dx) > Math.abs(dy) * 1.2
                ) {
                  drag.horizontal = true;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore if pointer already released
                  }
                }
                if (drag.horizontal) {
                  setFabDragX(Math.min(76, Math.max(0, dx)));
                }
              }}
              onPointerUp={(e) => {
                const drag = fabDragRef.current;
                if (!drag) return;
                const dx = e.clientX - drag.startX;
                const wasMoved = drag.moved;
                const wasHorizontal = drag.horizontal;
                fabDragRef.current = null;
                setFabDragX(0);
                if (wasHorizontal && dx > 28) {
                  setSpeedDialOpen(false);
                  setFabDocked(true);
                } else if (!wasMoved) {
                  setMobileOpen(false);
                  setSpeedDialOpen((prev) => !prev);
                }
              }}
              onPointerCancel={() => {
                fabDragRef.current = null;
                setFabDragX(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setMobileOpen(false);
                  setSpeedDialOpen((prev) => !prev);
                }
              }}
              className={`touch-pan-y select-none flex h-13 w-13 items-center justify-center rounded-full shadow-xl active:scale-90 ${
                fabDocked ? "pointer-events-none" : "pointer-events-auto"
              } ${
                fabDragX === 0 ? "transition-all duration-200 ease-out" : ""
              } ${
                speedDialOpen
                  ? "border border-[#D4AF37]/60 bg-zinc-900 text-[#F2D779] shadow-black/60"
                  : "bg-[#D4AF37] text-zinc-950 shadow-[#D4AF37]/30 ring-1 ring-[#F2D779]/50 hover:bg-[#e5c24c]"
              }`}
            >
              {speedDialOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <LayoutGrid className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Right-Edge Docked Handle (Edge Panel Style — Swipe left or tap to restore FAB) */}
          <div
            role="button"
            tabIndex={fabDocked ? 0 : -1}
            aria-label="Slide left or tap to show section switcher"
            style={{
              transform: !fabDocked
                ? "translateX(100%)"
                : edgeDragX < 0
                  ? `translateX(${edgeDragX * 0.45}px)`
                  : "translateX(0)",
            }}
            onPointerDown={(e) => {
              if (!fabDocked) return;
              edgeDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                moved: false,
                horizontal: false,
              };
            }}
            onPointerMove={(e) => {
              const drag = edgeDragRef.current;
              if (!drag) return;
              const dx = e.clientX - drag.startX;
              const dy = e.clientY - drag.startY;
              if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                drag.moved = true;
              }
              if (
                !drag.horizontal &&
                dx < -8 &&
                Math.abs(dx) > Math.abs(dy) * 1.2
              ) {
                drag.horizontal = true;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore if pointer already released
                }
              }
              if (drag.horizontal) {
                setEdgeDragX(Math.max(-44, Math.min(0, dx)));
              }
            }}
            onPointerUp={(e) => {
              const drag = edgeDragRef.current;
              if (!drag) return;
              const dx = e.clientX - drag.startX;
              const wasMoved = drag.moved;
              const wasHorizontal = drag.horizontal;
              edgeDragRef.current = null;
              setEdgeDragX(0);
              if ((wasHorizontal && dx < -16) || !wasMoved) {
                setFabDocked(false);
              }
            }}
            onPointerCancel={() => {
              edgeDragRef.current = null;
              setEdgeDragX(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setFabDocked(false);
              }
            }}
            className={`fixed right-0 bottom-5 z-40 flex h-16 w-6 cursor-pointer touch-pan-y select-none items-center justify-end lg:hidden ${
              edgeDragX === 0 ? "transition-all duration-200 ease-out" : ""
            } ${
              fabDocked
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            <span className="h-12 w-1.5 rounded-l-full bg-gradient-to-b from-[#F2D779] via-[#D4AF37] to-[#B89020] shadow-[0_0_12px_rgba(212,175,55,0.7)] ring-1 ring-[#F2D779]/40" />
          </div>
        </>
      )}
    </div>
  );
}

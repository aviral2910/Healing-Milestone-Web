"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Phone, UserCheck } from "lucide-react";
import AuthAwareLogo from "@/components/AuthAwareLogo";
import NavbarActions from "@/components/NavbarActions";
import Footer from "@/components/Footer";
import { PHONE_OTP_SIGN_IN_ENABLED, useAuth } from "@/contexts/AuthContext";

export function AwarenessShell({ children }: { children: ReactNode }) {
  const { user, loading, loginWithGoogle, openPhoneOtp, logout } = useAuth();
  const pathname = usePathname();
  const isTagRoute = pathname?.startsWith("/tag");

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-white">
      <header className="banner">
        <AuthAwareLogo showConnect={false} />
        <NavbarActions />
      </header>

      {/* Compact Account / Sync Status Bar */}
      {!loading && (
        <div className="border-b border-zinc-800/80 bg-zinc-950/70">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs sm:px-8">
            {user ? (
              <>
                <div className="flex items-center gap-2 text-zinc-300">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    Signed in as{" "}
                    <strong className="text-white">
                      {user.displayName || user.email || user.phoneNumber}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-[11px] font-bold text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <span className="text-zinc-400">
                  Sign in to save your quiz progress &amp; unlock badges across
                  devices.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loginWithGoogle()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1 text-[11px] font-extrabold text-zinc-950 transition hover:bg-[#e8c755]"
                  >
                    <LogIn className="h-3 w-3" />
                    <span>Sign in with Google</span>
                  </button>
                  {PHONE_OTP_SIGN_IN_ENABLED && isTagRoute && (
                    <button
                      type="button"
                      onClick={() => openPhoneOtp()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-zinc-900 px-3 py-1 text-[11px] font-bold text-[#F5DC84] transition hover:border-[#D4AF37] hover:bg-zinc-800"
                    >
                      <Phone className="h-3 w-3" />
                      <span>Phone OTP</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

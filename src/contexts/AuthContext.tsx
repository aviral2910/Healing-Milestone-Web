'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signOut, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { PhoneOtpModal } from '@/components/auth/PhoneOtpModal';

export const PHONE_OTP_SIGN_IN_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_PHONE_OTP === 'true';

export interface BackendProfile {
  id: string;
  email: string;
  role: string;
  username: string | null;
  displayName: string;
  profilePicture?: string | null;
  profile_picture?: string | null;
  isVerified: boolean;
  specialty?: string;
  licenseNumber?: string;
}

interface AuthContextType {
  user: User | null;
  profile: BackendProfile | null;
  needsOnboarding: boolean;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  openPhoneOtp: () => void;
  logout: (options?: { skipConfirm?: boolean } | unknown) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  needsOnboarding: false,
  loading: true,
  loginWithGoogle: async () => {},
  openPhoneOtp: () => {},
  logout: async () => false,
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<BackendProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [phoneOtpOpen, setPhoneOtpOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const logoutResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  
  const router = useRouter();
  const pathname = usePathname();

  const fetchProfile = async (firebaseUser: User) => {
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('https://healing-milestones-api.onrender.com/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        const requiresOnboarding = !data.username;
        setNeedsOnboarding(requiresOnboarding);
        

      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await fetchProfile(firebaseUser);
      } else {
        setProfile(null);
        setNeedsOnboarding(false);
      }
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []); // Only run once on mount

  // Watch for route changes to enforce onboarding on main app features (allow /tag* direct login)
  useEffect(() => {
    if (!loading && user && needsOnboarding && pathname) {
      const protectedAppPrefixes = [
        '/connect',
        '/snapshot',
        '/journey',
        '/story',
        '/share',
        '/sync',
        '/user',
        '/web',
      ];
      if (
        !pathname.startsWith('/onboarding') &&
        !pathname.startsWith('/tag') &&
        protectedAppPrefixes.some((prefix) => pathname.startsWith(prefix))
      ) {
        router.push('/onboarding');
      }
    }
  }, [loading, user, needsOnboarding, pathname, router]);

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await fetchProfile(auth.currentUser);
    }
  };

  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Error logging in", error);
      throw error;
    }
  };

  const openPhoneOtp = () => {
    if (!PHONE_OTP_SIGN_IN_ENABLED) return;
    setPhoneOtpOpen(true);
  };

  const performSignOut = async (): Promise<boolean> => {
    setSigningOut(true);
    try {
      await signOut(auth);
      router.push('/');
      return true;
    } catch (error) {
      console.error("Error logging out", error);
      return false;
    } finally {
      setSigningOut(false);
    }
  };

  const logout = async (options?: { skipConfirm?: boolean } | unknown): Promise<boolean> => {
    const skipConfirm = Boolean(
      options &&
        typeof options === 'object' &&
        'skipConfirm' in options &&
        (options as { skipConfirm?: boolean }).skipConfirm
    );
    if (skipConfirm) {
      return performSignOut();
    }
    return new Promise<boolean>((resolve) => {
      logoutResolverRef.current = resolve;
      setLogoutConfirmOpen(true);
    });
  };

  const handleCancelLogout = () => {
    if (signingOut) return;
    setLogoutConfirmOpen(false);
    logoutResolverRef.current?.(false);
    logoutResolverRef.current = null;
  };

  const handleConfirmLogout = async () => {
    if (signingOut) return;
    const ok = await performSignOut();
    setLogoutConfirmOpen(false);
    logoutResolverRef.current?.(ok);
    logoutResolverRef.current = null;
  };

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancelLogout();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logoutConfirmOpen, signingOut]);

  return (
    <AuthContext.Provider value={{ user, profile, needsOnboarding, loading, loginWithGoogle, openPhoneOtp, logout, refreshProfile }}>
      {children}
      {PHONE_OTP_SIGN_IN_ENABLED && (
        <PhoneOtpModal open={phoneOtpOpen} onClose={() => setPhoneOtpOpen(false)} />
      )}
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={handleCancelLogout}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hm-signout-title"
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/25 bg-[#121216] p-6 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h3 id="hm-signout-title" className="text-base font-extrabold text-white">
                  Sign out?
                </h3>
                {(user?.email || user?.phoneNumber) && (
                  <p className="text-xs text-zinc-400 truncate max-w-[230px]">
                    {user.email || user.phoneNumber}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              You will need to sign in again to manage your Vehicle Safety QR tags, orders, or profile.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={handleCancelLogout}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleConfirmLogout}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-red-500 disabled:opacity-50"
              >
                {signingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

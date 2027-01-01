'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function AuthAwareLogo({ href = "/", showConnect = true }: { href?: string, showConnect?: boolean }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const isStoreRoute = pathname?.startsWith('/store');
  const isTagRoute = pathname?.startsWith('/tag');
  const isWebSyncRoute = pathname?.startsWith('/web') || pathname?.startsWith('/sync');
  
  return (
    <div className="banner-brand">
      <Link href={href} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Logo" className="banner-logo" />
        <div className="banner-title">
          <div style={{ letterSpacing: '0.7px' }}>HEALING</div>
          <div style={{ letterSpacing: '0.2px', whiteSpace: 'nowrap' }}>
            MILESTONES
            {isStoreRoute && <> <span className="gold-gradient-text">STORE</span></>}
            {!isStoreRoute && isTagRoute && <> <span className="gold-gradient-text">TAGS</span></>}
            {!isStoreRoute && !isTagRoute && isWebSyncRoute && <> <span className="gold-gradient-text">WEB SYNC</span></>}
            {!isStoreRoute && !isTagRoute && !isWebSyncRoute && showConnect && user && <> <span className="gold-gradient-text">CONNECT</span></>}
          </div>
        </div>
      </Link>
    </div>
  );
}

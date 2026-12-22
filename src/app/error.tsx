'use client';

import { useEffect, useState } from 'react';

function isChunkLoadError(error: Error | null | undefined): boolean {
  if (!error) return false;
  const text = `${error.name || ''} ${error.message || ''}`;
  return /ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module/i.test(
    text
  );
}

const CHUNK_RELOAD_KEY = 'hm_chunk_reload_ts';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error('GLOBAL ERROR CAUGHT:', error);

    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
        const now = Date.now();
        // Auto-reload once if we haven't reloaded in the last 15 seconds
        if (now - lastReload > 15_000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
          setReloading(true);
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage errors in restricted/private contexts
      }
    }
  }, [error]);

  const chunkError = isChunkLoadError(error);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-5 text-zinc-100">
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/25 bg-zinc-900/80 p-7 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </div>

        <h2 className="text-lg font-extrabold tracking-tight text-white">
          {reloading
            ? 'Updating to the latest version...'
            : chunkError
              ? 'New update available'
              : 'Something went wrong'}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          {reloading
            ? 'Refreshing the page so everything loads smoothly.'
            : chunkError
              ? 'We just pushed an update to Healing Milestones. Tap below to reload the latest version.'
              : 'An unexpected error occurred while loading this page. Please reload or try again.'}
        </p>

        {!reloading && (
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-extrabold text-zinc-950 transition hover:bg-[#e5c453]"
            >
              Reload Page
            </button>
            {!chunkError && (
              <button
                type="button"
                onClick={() => reset()}
                className="rounded-full border border-zinc-700 bg-zinc-800/80 px-6 py-2.5 text-sm font-bold text-zinc-200 transition hover:bg-zinc-800"
              >
                Try Again
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

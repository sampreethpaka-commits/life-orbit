'use client';

import React, { useEffect } from 'react';
import { GlassPanel } from '@/components/GlassPanel';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Root Error Boundary] Caught global error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--life-bg-primary)] flex items-center justify-center px-6">
      <GlassPanel className="p-8 max-w-md w-full border-l-4 border-l-[var(--life-accent-rose)] bg-gradient-to-br from-[var(--life-accent-rose)]/5 to-transparent">
        <div className="w-12 h-12 rounded-full bg-[rgba(244,63,94,0.1)] border border-[rgba(244,63,94,0.2)] text-[var(--life-accent-rose)] flex items-center justify-center text-xl mb-6">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-[var(--life-text-primary)] mb-3">Something Went Wrong</h2>
        <p className="text-[var(--life-text-secondary)] text-sm mb-6 leading-relaxed">
          The application encountered an unexpected error. Refreshing the browser or clearing the session usually solves this.
        </p>
        {error.message && (
          <div className="p-3 mb-6 bg-[var(--life-bg-primary)] rounded-lg border border-[var(--life-border)] text-xs font-mono text-[var(--life-text-tertiary)] break-all max-h-24 overflow-y-auto">
            {error.message}
          </div>
        )}
        <div className="flex gap-4">
          <button
            onClick={() => reset()}
            className="flex-1 btn-primary"
          >
            Try Again
          </button>
          <button
            onClick={() => {
              // Attempt to clear cookies and localStorage to reset state
              document.cookie = 'sb-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax; Secure';
              document.cookie = 'sb-refresh-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax; Secure';
              window.location.href = '/signin';
            }}
            className="flex-1 px-4 py-2 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-sm font-semibold text-[var(--life-text-primary)] hover:bg-[var(--sidebar-button-hover)] transition-colors text-center"
          >
            Reset Session
          </button>
        </div>
      </GlassPanel>
    </div>
  );
}

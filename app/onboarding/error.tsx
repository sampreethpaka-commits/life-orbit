'use client';

import React, { useEffect } from 'react';
import { GlassPanel } from '@/components/GlassPanel';

export default function OnboardingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Onboarding Error Boundary] Caught error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--life-bg-primary)] flex items-center justify-center px-6">
      <GlassPanel className="p-8 max-w-md w-full border-l-4 border-l-[var(--life-accent-rose)] bg-gradient-to-br from-[var(--life-accent-rose)]/5 to-transparent">
        <div className="w-12 h-12 rounded-full bg-[rgba(244,63,94,0.1)] border border-[rgba(244,63,94,0.2)] text-[var(--life-accent-rose)] flex items-center justify-center text-xl mb-6">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-primary mb-3">Onboarding System Interrupted</h2>
        <p className="text-secondary text-sm mb-6 leading-relaxed">
          We encountered an issue configuring your wellness profile. Let's try reloading the step or the setup page.
        </p>
        {error.message && (
          <div className="p-3 mb-6 bg-black/25 rounded-lg border border-[var(--life-border)] text-xs font-mono text-[var(--life-text-tertiary)] break-all max-h-24 overflow-y-auto">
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
            onClick={() => window.location.reload()}
            className="flex-1 px-4 py-2 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-sm font-semibold text-primary hover:bg-[var(--sidebar-button-hover)] transition-colors"
          >
            Reload Page
          </button>
        </div>
      </GlassPanel>
    </div>
  );
}

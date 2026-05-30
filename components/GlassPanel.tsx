import React from 'react';
import { cn } from '@/lib/utils';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  glow?: boolean;
}

export function GlassPanel({ children, className, onClick, glow }: GlassPanelProps) {
  return (
    <div
      className={cn(
        'surface-panel',
        glow && 'shadow-[0_0_25px_rgba(124,157,255,0.15)] border-[rgba(124,157,255,0.25)]',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

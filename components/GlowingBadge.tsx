'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GlowingBadgeProps {
  children: React.ReactNode;
  variant?: 'accent' | 'success' | 'warning' | 'danger';
  pulse?: boolean;
  className?: string;
}

const variantStyles = {
  accent: 'bg-[rgba(124,157,255,0.08)] text-[var(--life-accent-blue)] border-[rgba(124,157,255,0.2)]',
  success: 'bg-[rgba(125,211,252,0.08)] text-[var(--life-accent-cyan)] border-[rgba(125,211,252,0.2)]',
  warning: 'bg-[rgba(249,168,212,0.08)] text-[var(--life-accent-rose)] border-[rgba(249,168,212,0.2)]',
  danger: 'bg-[rgba(167,139,250,0.08)] text-[var(--life-accent-lavender)] border-[rgba(167,139,250,0.2)]',
};

export function GlowingBadge({
  children,
  variant = 'accent',
  pulse = false,
  className,
}: GlowingBadgeProps) {
  const baseClasses = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors duration-300';
  const variantClass = variantStyles[variant];

  const getDotColor = () => {
    switch (variant) {
      case 'accent': return 'bg-[var(--life-accent-blue)]/60';
      case 'success': return 'bg-[var(--life-accent-cyan)]/60';
      case 'warning': return 'bg-[var(--life-accent-rose)]/60';
      case 'danger': return 'bg-[var(--life-accent-lavender)]/60';
      default: return 'bg-[var(--life-accent-blue)]/60';
    }
  };

  return (
    <motion.div
      className={cn(baseClasses, variantClass, className)}
      animate={pulse ? { opacity: [1, 0.7, 1] } : undefined}
      transition={pulse ? { duration: 3, repeat: Infinity } : undefined}
    >
      <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
      {children}
    </motion.div>
  );
}

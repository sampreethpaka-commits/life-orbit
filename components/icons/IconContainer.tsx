'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface IconContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'blue' | 'lavender' | 'cyan' | 'rose';
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

const variantClasses = {
  default: 'icon-container',
  blue: 'icon-container accent-blue',
  lavender: 'icon-container accent-lavender',
  cyan: 'icon-container accent-cyan',
  rose: 'icon-container accent-rose',
};

export function IconContainer({
  children,
  variant = 'default',
  size = 'md',
  className,
  ...props
}: IconContainerProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-lg transition-all duration-200',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

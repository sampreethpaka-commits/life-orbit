'use client';

import React, { ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';

export function ThemeProviderComponent({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider 
      attribute="class" 
      defaultTheme="light" 
      enableSystem={false}
      enableColorScheme={false}
      storageKey="life-orbit-theme"
      forcedTheme="light"
    >
      {children}
    </ThemeProvider>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store';
import { IconContainer } from './icons/IconContainer';
import { UserIcon } from './icons/Icons';
import { useRouter } from 'next/navigation';

export function Topbar() {
  const { user, setUser, toggleNotifications, notificationsOpen, toggleSidebar } = useAppStore();
  const [mounted, setMounted] = useState(false);
  const [greeting, setGreeting] = useState('Welcome');
  const [dateStr, setDateStr] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    const hour = new Date().getHours();
    let greet = 'Good evening';
    if (hour < 12) greet = 'Good morning';
    else if (hour < 18) greet = 'Good afternoon';
    setGreeting(greet);

    const formattedDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    setDateStr(formattedDate);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#avatar-dropdown-container')) {
        setDropdownOpen(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [dropdownOpen]);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    try {
      // 1. Supabase client signout
      const { supabase } = await import('@/lib/supabase-client');
      await supabase.auth.signOut();
      
      // 2. Server-side cookie cleanup
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signout' }),
      });

      // 3. Clear store state
      setUser(null);

      // 4. Redirect to sign in page
      router.push('/signin');
    } catch (e) {
      console.error('Failed to sign out:', e);
    }
  };

  return (
    <div className="sticky top-0 z-30 backdrop-blur-xl border-b border-[var(--life-border)] transition-all duration-300" style={{
      background: 'var(--life-surface)',
    }}>
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left: Hamburger & Greeting */}
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSidebar}
            className="md:hidden p-2 rounded-lg text-[var(--life-text-secondary)] hover:text-[var(--life-text-primary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
            aria-label="Toggle Sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          </button>

          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="flex flex-col"
          >
            <h2 className="text-sm font-semibold text-[var(--life-text-primary)] flex items-center gap-2">
              <span>{mounted ? `${greeting}, ${user?.name?.split(' ')[0] || 'User'}` : 'Welcome'}</span>
            </h2>
            <p className="text-xs text-[var(--life-text-tertiary)] mt-0.5">
              {dateStr}
            </p>
          </motion.div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle Hidden */}

          {/* Notifications Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleNotifications}
            className="relative p-2 rounded-lg transition-all duration-200 text-[#3A3A3C] hover:text-[var(--life-text-primary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
          >
            <span className="text-lg">🔔</span>
            {!notificationsOpen && (
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute top-1 right-1 w-2 h-2 bg-[#F9A8D4] rounded-full"
              />
            )}
          </motion.button>

          {/* Divider */}
          <div className="w-px h-6 bg-[var(--life-border)]" />

          {/* Profile Dropdown Container */}
          <div className="relative" id="avatar-dropdown-container">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="p-1.5 cursor-pointer flex"
            >
              <IconContainer variant="blue" size="sm">
                <UserIcon size={18} />
              </IconContainer>
            </motion.button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-48 rounded-xl bg-white/90 border border-black/[0.05] backdrop-blur-md shadow-lg p-1.5 z-50 flex flex-col text-sm text-[var(--life-text-primary)]"
                >
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      router.push('/dashboard/profile');
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left hover:bg-black/[0.03] transition-colors cursor-pointer"
                  >
                    <span>👤</span>
                    <span>Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      if (window.location.pathname === '/dashboard/profile') {
                        const element = document.getElementById('settings-section');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth' });
                        }
                      } else {
                        router.push('/dashboard/profile?scroll=settings');
                      }
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left hover:bg-black/[0.03] transition-colors cursor-pointer"
                  >
                    <span>⚙️</span>
                    <span>Settings</span>
                  </button>
                  <div className="h-px bg-[var(--life-border)] my-1" />
                  <button
                    onClick={handleSignOut}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left text-red-500 hover:bg-red-50/50 transition-colors cursor-pointer"
                  >
                    <span>🚪</span>
                    <span>Sign Out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

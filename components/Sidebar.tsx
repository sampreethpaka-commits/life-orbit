'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useAppStore } from '@/store';
import { usePathname, useRouter } from 'next/navigation';
import { IconContainer } from './icons/IconContainer';
import { ActivityIcon, HeartIcon, BrainIcon, SettingsIcon, ChevronIcon, ScaleIcon, LogOutIcon, ClockIcon, MessageCircleIcon } from './icons/Icons';
import { supabase } from '@/lib/supabase-client';

const menuItems = [
  { icon: <ActivityIcon size={20} />, label: 'Life Orbit', href: '/dashboard/orbit', variant: 'blue' as const },
  { icon: <ScaleIcon size={20} />, label: 'Balance', href: '/dashboard/balance', variant: 'cyan' as const },
  { icon: <HeartIcon size={20} />, label: 'Check-in', href: '/dashboard/check-in', variant: 'rose' as const },
  { icon: <BrainIcon size={20} />, label: 'Insights', href: '/dashboard/insights', variant: 'lavender' as const },
  { icon: <ClockIcon size={20} />, label: 'Orbit Memory', href: '/dashboard/memory', variant: 'lavender' as const },
  { icon: <MessageCircleIcon size={20} />, label: 'Reflection Space', href: '/dashboard/reflection', variant: 'blue' as const },
  { icon: <SettingsIcon size={20} />, label: 'Profile', href: '/dashboard/profile', variant: 'default' as const },
];

export function Sidebar() {
  const { sidebarOpen, toggleSidebar, setUser } = useAppStore();
  const pathname = usePathname();
  const router = useRouter();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  const handleSignOut = async () => {
    try {
      // 1. Supabase Client Sign Out
      await supabase.auth.signOut();

      // 2. Clear API cookies
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signout' }),
      });

      // 3. Clear store state
      setUser(null);

      // 4. Redirect to signin
      router.push('/signin');
    } catch (e) {
      console.error('Failed to sign out:', e);
    }
  };

  const isActive = (href: string) => pathname === href;

  React.useEffect(() => {
    setMounted(true);
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const showBackdrop = mounted && isMobile && sidebarOpen;

  return (
    <>
      {showBackdrop && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={toggleSidebar}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        />
      )}
      <motion.aside
        initial={false}
        animate={{
          width: mounted && isMobile ? 280 : (sidebarOpen ? 280 : 72),
          x: mounted && isMobile ? (sidebarOpen ? 0 : -280) : 0,
          paddingLeft: mounted && isMobile ? 0 : (sidebarOpen ? 0 : 8),
          paddingRight: mounted && isMobile ? 0 : (sidebarOpen ? 0 : 8),
        }}
        transition={{
          duration: 0.4,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="fixed left-0 top-0 h-screen z-50 flex flex-col backdrop-blur-xl transition-all duration-300"
        style={{
          background: sidebarOpen || (mounted && isMobile)
            ? 'var(--sidebar-bg-expanded)'
            : 'var(--sidebar-bg-collapsed)',
          borderRight: '1px solid var(--life-border)',
          boxShadow: sidebarOpen || (mounted && isMobile)
            ? 'var(--sidebar-shadow)'
            : 'none',
        }}
      >
        {/* Top Section: Branding + Toggle */}
        <div
          className={`flex items-center transition-all duration-300 ${
            sidebarOpen || (mounted && isMobile) ? 'justify-between px-5 py-6' : 'justify-center py-4'
          }`}
        >
          {(sidebarOpen || (mounted && isMobile)) && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.3 }}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C9DFF] to-[#A78BFA] flex items-center justify-center">
                <span className="text-sm font-bold text-white">✨</span>
              </div>
              <h1 className="text-sm font-semibold text-[var(--life-text-primary)]">
                Life Orbit
              </h1>
            </motion.div>
          )}

          {/* Collapse/Expand Button - Elegant chevron */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg transition-all duration-200 text-[var(--life-text-secondary)] hover:text-[var(--life-text-primary)]"
            style={{
              backgroundColor: sidebarOpen || (mounted && isMobile) ? 'var(--sidebar-button-bg)' : 'transparent',
            }}
          >
            <motion.div
              animate={{ rotate: sidebarOpen || (mounted && isMobile) ? 0 : 180 }}
              transition={{ duration: 0.3 }}
            >
              <ChevronIcon size={18} />
            </motion.div>
          </motion.button>
        </div>

        {/* Navigation Items */}
        <nav className={`flex-1 flex flex-col gap-1 ${sidebarOpen || (mounted && isMobile) ? 'px-3 py-4' : 'px-1.5 py-4'}`}>
          {menuItems.map((item, index) => {
            const active = isActive(item.href);

            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06, duration: 0.3 }}
                onMouseEnter={() => setHoveredItem(item.href)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <Link
                  href={item.href}
                  onClick={() => {
                    if (mounted && isMobile && sidebarOpen) {
                      toggleSidebar();
                    }
                  }}
                  className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group overflow-hidden ${
                    !(sidebarOpen || (mounted && isMobile)) ? 'justify-center' : ''
                  }`}
                >
                  {/* Active state glow background */}
                  {active && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 bg-[rgba(124,140,255,0.12)] border border-[rgba(124,140,255,0.2)] shadow-[0_0_12px_rgba(124,140,255,0.06)] rounded-xl"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}

                  {/* Hover glow background */}
                  {hoveredItem === item.href && !active && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/[0.02]"
                    />
                  )}

                  {/* Icon Container */}
                  <motion.div
                    animate={{
                      scale: hoveredItem === item.href || active ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.2 }}
                    className="relative z-10"
                  >
                    <IconContainer
                      variant="default"
                      size="sm"
                      className="transition-all duration-200"
                      style={{
                        color: active ? '#7C8CFF' : (hoveredItem === item.href ? '#1F1F1F' : '#4B5563'),
                        backgroundColor: active ? 'rgba(255, 255, 255, 0.7)' : 'transparent',
                        borderColor: active ? 'rgba(124, 140, 255, 0.15)' : 'transparent',
                        boxShadow: active ? '0 0 14px rgba(124, 140, 255, 0.35)' : 'none',
                      }}
                    >
                      {item.icon}
                    </IconContainer>
                  </motion.div>

                  {/* Label - Only show when expanded */}
                  {(sidebarOpen || (mounted && isMobile)) && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ delay: 0.1, duration: 0.2 }}
                      className={`relative z-10 text-sm font-medium transition-colors duration-200 ${
                        active
                          ? 'text-[#7C8CFF] font-semibold'
                          : 'text-[#4B5563] group-hover:text-[#1F1F1F]'
                      }`}
                    >
                      {item.label}
                    </motion.span>
                  )}

                  {/* Active indicator dot */}
                  {active && (
                    <motion.div
                      layoutId="sidebar-active-dot"
                      className="absolute right-2 w-1.5 h-1.5 rounded-full bg-[#7C8CFF]"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                </Link>
              </motion.div>
            );
          })}
        </nav>

        {/* Sign Out Button */}
        <div className={`border-t border-[var(--life-border)] ${sidebarOpen || (mounted && isMobile) ? 'p-3' : 'p-1.5'}`}>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-300 text-[#4B5563] hover:text-red-500 hover:bg-red-500/5 group"
            title="Sign Out"
          >
            <div className="flex items-center justify-center text-[#4B5563] group-hover:text-red-500 transition-colors duration-200">
              <LogOutIcon size={20} />
            </div>
            {(sidebarOpen || (mounted && isMobile)) && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ delay: 0.1, duration: 0.2 }}
                className="text-sm font-medium transition-colors duration-200 group-hover:text-[#1F1F1F]"
              >
                Sign Out
              </motion.span>
            )}
          </button>
        </div>

        {/* Footer - Branding */}
        {(sidebarOpen || (mounted && isMobile)) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
            className="px-4 py-4 border-t border-[var(--life-border)] text-xs text-[var(--life-text-tertiary)] text-center"
          >
            <p className="font-medium text-[var(--life-text-secondary)] text-opacity-60">
              Premium Wellness
            </p>
            <p className="text-opacity-40 mt-1">v1.0</p>
          </motion.div>
        )}
      </motion.aside>
    </>
  );
}

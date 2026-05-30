'use client';

import React, { useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { useAppStore } from '@/store';
import { useWellnessStore } from '@/store/wellness';
import { useOrbitStore } from '@/store/orbit';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';

import { useUserStore } from '@/store/user';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  const user = useAppStore((state) => state.user);
  const isLoadingUser = useUserStore((state) => state.isLoading);
  const syncWellnessData = useWellnessStore((state) => state.syncWellnessData);
  const updateOrbit = useOrbitStore((state) => state.updateOrbit);
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme } = useTheme();
  
  // Auto-collapse sidebar on orbit page for immersive experience
  const isOrbitPage = pathname === '/dashboard/orbit';

  useEffect(() => {
    // If not mounted yet, do not perform client redirects
    if (typeof window === 'undefined') return;

    // Wait for user loading to complete before making routing decisions
    if (isLoadingUser) {
      console.log('[Dashboard Layout Debug] Redirect bypassed: user details are loading.');
      return;
    }

    if (!user) {
      console.log('[Dashboard Layout Debug] Redirecting to /signin: user state is empty.');
      router.push('/signin');
      return;
    }

    // Sync onboarding complete status to localStorage
    const storageKey = `life-orbit-onboarding-complete-${user.id}`;
    const localStorageComplete = window.localStorage.getItem(storageKey) === 'true';

    if (user.onboardingComplete && !localStorageComplete) {
      window.localStorage.setItem(storageKey, 'true');
    }

    // Guard: redirect to onboarding if not yet complete, and not already on /onboarding
    const isOnboarded = user.onboardingComplete || localStorageComplete;
    if (!isOnboarded && pathname !== '/onboarding') {
      console.log('[Dashboard Layout Debug] Onboarding incomplete — redirecting to /onboarding.');
      router.replace('/onboarding');
      return;
    }

    console.log('[Dashboard Layout Debug] User is onboarded. Staying on dashboard.');
  }, [user, isLoadingUser, router, pathname]);

  useEffect(() => {
    if (!user?.id) return;

    const fetchWellnessData = async () => {
      try {
        const [checkInsRes, wellnessRes, prefRes] = await Promise.all([
          fetch(`/api/checkin?userId=${user.id}`),
          fetch(`/api/wellness?userId=${user.id}`),
          fetch(`/api/preferences?userId=${user.id}`).catch(() => null),
        ]);

        if (prefRes && prefRes.ok) {
          const pref = await prefRes.json();
          if (pref && pref.theme) {
            const themeStore = useAppStore.getState();
            if (themeStore.theme.mode !== pref.theme) {
              themeStore.setTheme({
                mode: pref.theme,
                accentColor: pref.accent_color || '#00ff88',
                primaryColor: pref.primary_color || '#0a0e27',
              });
              setTheme(pref.theme);
            }
          }
        }

        if (checkInsRes.ok && wellnessRes.ok) {
          const rawCheckIns = await checkInsRes.json();
          const wellnessData = await wellnessRes.json();

          const formattedCheckIns = rawCheckIns.map((c: any) => ({
            id: c.id,
            userId: c.user_id,
            date: new Date(c.created_at || c.date),
            mood: c.mood,
            energy: c.energy,
            stress: c.stress,
            sleep: Number(c.sleep_hours || c.sleep || 0),
            exercise: c.exercise,
            nutrition: c.nutrition || 7,
            socialConnection: c.social !== undefined ? c.social : c.social_connection,
            journalEntry: c.journal_entry,
            timestamp: new Date(c.created_at || c.timestamp || Date.now()),
            workHours: Number(c.work_hours || c.workHours || 0),
            familyTime: Number(c.family_time || c.familyTime || 0),
            friendsTime: Number(c.friends_time || c.friendsTime || 0),
            hobbyTime: Number(c.hobby_time || c.hobbyTime || 0),
          }));

          syncWellnessData({
            checkIns: formattedCheckIns,
            metrics: wellnessData.metrics || null,
            insights: wellnessData.insights || [],
          });

          if (wellnessData.metrics) {
            updateOrbit(wellnessData.metrics, formattedCheckIns);
          }
        }
      } catch (error) {
        console.error('Failed to sync wellness data:', error);
      }
    };

    fetchWellnessData();
  }, [user?.id, syncWellnessData, updateOrbit]);

  const [isMobile, setIsMobile] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Calculate margin based on sidebar state and mobile detection
  const marginLeftVal = mounted && isMobile ? 0 : (sidebarOpen ? 280 : 72);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--life-bg-primary)] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-t-2 border-r-2 border-[var(--life-accent-cyan)] animate-spin" />
          <span className="text-secondary text-sm font-medium tracking-wide">Syncing emotional system...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // For orbit page, render full-screen without layout constraints
  if (isOrbitPage) {
    return (
      <div className="flex h-screen overflow-hidden bg-[var(--life-bg-primary)]">
        <Sidebar />
        <div 
          className="flex-1 flex flex-col transition-all duration-300"
          style={{ marginLeft: marginLeftVal }}
        >
          <div className="hidden md:block">
            <Topbar />
          </div>
          <main className="flex-1 overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--life-bg-primary)]">
      {/* Premium Floating Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div
        className="flex-1 flex flex-col transition-all duration-300"
        style={{ marginLeft: marginLeftVal }}
      >
        {/* Topbar */}
        <Topbar />

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

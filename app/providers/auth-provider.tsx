'use client';

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase-client';
import { useUserStore } from '@/store/user';
import { useWellnessStore } from '@/store/wellness';
import { useOrbitStore } from '@/store/orbit';
import { useNotificationStore } from '@/store/notification';
import { useAppStore } from '@/store';
import { motion, AnimatePresence } from 'framer-motion';
import { LifeEngine } from '@/lib/life-engine';

const AuthContext = createContext<{ isLoading: boolean }>({ isLoading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const setUser = useUserStore((state) => state.setUser);
  const syncWellnessData = useWellnessStore((state) => state.syncWellnessData);
  const updateOrbit = useOrbitStore((state) => state.updateOrbit);
  const hasInitialized = useRef(false);

  useEffect(() => {
    let mounted = true;

    async function initializeAuth(force = false) {
      if (hasInitialized.current && !force) {
        console.log('[Auth Provider Debug] initializeAuth skipped (already in progress or completed).');
        return;
      }
      hasInitialized.current = true;

      if (!isSupabaseConfigured) {
        setIsLoading(false);
        useUserStore.getState().setLoading(false);
        return;
      }

      try {
        useUserStore.getState().setLoading(true);
        console.log('[Auth Provider Debug] Fetching server auth payload...');
        const response = await fetch('/api/auth');
        if (!response.ok) {
          throw new Error('Failed to retrieve server auth payload');
        }

        const data = await response.json();
        console.log('[Auth Provider Debug] Server auth payload retrieved:', data);

        if (data.authenticated && data.user && mounted) {
          const sessionUser = {
            id: data.user.id,
            name: data.user.full_name || 'Explorer',
            email: data.user.email || '',
            createdAt: new Date(data.user.created_at),
            onboardingComplete: data.user.onboardingComplete,
            onboardingProfile: data.user.onboardingProfile,
          };

          console.log('[Auth Provider Debug] Hydrating user store with session user:', sessionUser);
          setUser(sessionUser);
          console.log('[Auth Provider Debug] Hydration completed. onboarding_completed value:', sessionUser.onboardingComplete);

          // Hydrate preferences/theme
          if (data.preferences) {
            const themeStore = useAppStore.getState();
            themeStore.setTheme({
              mode: data.preferences.theme as any || 'dark',
              accentColor: data.preferences.accent_color || '#00ff88',
              primaryColor: data.preferences.primary_color || '#0a0e27',
            });
          }

          // Hydrate notifications
          if (data.notifications) {
            const formattedNotifs = data.notifications.map((n: any) => ({
              id: n.id,
              title: n.title,
              message: n.message,
              type: n.read ? 'success' as const : 'info' as const,
              timestamp: new Date(n.created_at),
              read: n.read,
            }));
            useNotificationStore.getState().setNotifications(formattedNotifs);
          }

          // Map and sync wellness metrics
          const formattedCheckins = (data.checkins || []).map((c: any) => ({
            id: c.id,
            userId: c.user_id,
            date: new Date(c.created_at),
            timestamp: new Date(c.created_at),
            mood: Number(c.mood || 5),
            energy: Number(c.energy || 5),
            stress: Number(c.stress || 5),
            sleep: Number(c.sleep_hours || 0),
            exercise: Number(c.exercise || 0),
            nutrition: Number(c.nutrition || 7),
            socialConnection: Number(c.social !== undefined ? c.social : (c.social_connection !== undefined ? c.social_connection : 5)),
            workHours: Number(c.work_hours || 0),
            familyTime: Number(c.family_time || 0),
            friendsTime: Number(c.friends_time || 0),
            hobbyTime: Number(c.hobby_time || 0),
          }));

          const computedMetrics = LifeEngine.calculateWellnessMetrics(formattedCheckins);

          const formattedInsights = (data.insights || []).map((ins: any) => ({
            id: ins.id,
            userId: ins.user_id,
            type: ins.type as any,
            category: 'mental' as any,
            title: ins.type.toUpperCase(),
            content: ins.message,
            actionItem: '',
            severity: ins.severity as any,
            timestamp: new Date(ins.created_at),
          }));

          if (formattedCheckins.length > 0) {
            syncWellnessData({
              checkIns: formattedCheckins,
              metrics: computedMetrics,
              insights: formattedInsights,
            });

            updateOrbit(computedMetrics, formattedCheckins);
          } else {
            // Empty initial states for new users
            syncWellnessData({
              checkIns: [],
              metrics: null,
              insights: [],
            });
            updateOrbit({
              moodAverage: 0,
              energyAverage: 0,
              stressAverage: 0,
              sleepAverage: 0,
              exerciseTotal: 0,
              nutritionScore: 0,
              socialScore: 0,
              burnoutRisk: 0,
              emotionalState: 'balanced',
              lastUpdated: new Date(),
            }, []);
          }
        } else {
          if (mounted) {
            console.log('[Auth Provider Debug] No active session found.');
            setUser(null);
          }
        }
      } catch (err) {
        console.error('[Auth Provider Debug] Initialization error:', err);
        if (mounted) {
          const currentUser = useUserStore.getState().user;
          if (!currentUser) {
            setUser(null);
          } else {
            console.log('[Auth Provider Debug] Connection/Server error, but user session exists in store. Preserving user session.');
          }
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
          useUserStore.getState().setLoading(false);
        }
      }
    }

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Auth Provider Debug] Event received:', event, 'Session active:', !!session);
      if (event === 'SIGNED_OUT') {
        if (mounted) {
          console.log('[Auth Provider Debug] Event SIGNED_OUT: clearing session and resetting store.');
          hasInitialized.current = false;
          setUser(null);
          // Clear all states across stores to ensure complete isolation
          useWellnessStore.getState().syncWellnessData({ checkIns: [], journals: [], metrics: null, insights: [] });
          useOrbitStore.getState().setOrbitBodies([]);
          useNotificationStore.getState().clearNotifications();
          
          // Clear auth cookies from server side via API
          fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'signout' }),
          }).catch(() => {});
          
          setIsLoading(false);
        }
      } else if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        console.log('[Auth Provider Debug] Session established on event:', event);
        document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
        document.cookie = `sb-refresh-token=${session.refresh_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
        
        const forceReload = hasInitialized.current;
        initializeAuth(forceReload);
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        console.log('[Auth Provider Debug] Token refreshed.');
        document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
        document.cookie = `sb-refresh-token=${session.refresh_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
      } else if (event === 'INITIAL_SESSION' && !session) {
        console.log('[Auth Provider Debug] Initial session check: no session found.');
        if (mounted) {
          const hasCookie = document.cookie.includes('sb-access-token');
          const currentUser = useUserStore.getState().user;
          if (hasCookie || currentUser) {
            console.log('[Auth Provider Debug] Cookie or currentUser exists. Skipping INITIAL_SESSION wipe.');
            if (!hasInitialized.current) {
              initializeAuth();
            }
          } else {
            setUser(null);
            setIsLoading(false);
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setUser, syncWellnessData, updateOrbit]);

  return (
    <AuthContext.Provider value={{ isLoading }}>
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="auth-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[var(--life-bg-primary)]"
          >
            {/* Elegant Premium Pulsing Rings */}
            <div className="relative w-24 h-24 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.4, 1], opacity: [0.1, 0.4, 0.1] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full border border-[var(--life-accent-cyan)]"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.6, 0.2] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                className="absolute w-16 h-16 rounded-full border border-[var(--life-accent-blue)]"
              />
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[var(--life-accent-cyan)] to-[var(--life-accent-blue)] shadow-[0_4px_12px_rgba(124,140,255,0.3)] animate-pulse" />
            </div>
            <motion.p
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="mt-6 text-sm font-semibold tracking-widest text-[var(--life-text-secondary)] uppercase"
            >
              Aligning Orbit
            </motion.p>
          </motion.div>
        ) : (
          children
        )}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

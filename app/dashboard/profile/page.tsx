'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { GlassPanel } from '@/components/GlassPanel';
import { useAppStore } from '@/store';
import { useTheme } from 'next-themes';
import { useWellnessStore } from '@/store/wellness';
import { useOrbitStore } from '@/store/orbit';
import { useNotificationStore } from '@/store/notification';
import { supabase } from '@/lib/supabase-client';

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser } = useAppStore();
  const storeSetTheme = useAppStore((state) => state.setTheme);
  const storeTheme = useAppStore((state) => state.theme);
  
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState({
    name: user?.name || 'Your Name',
    email: user?.email || 'your@email.com',
    bio: 'Focused on wellness and personal growth',
    avatar: '👤',
    joinDate: user?.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : '—',
  });

  const { setTheme: setNextTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [stats, setStats] = useState<{
    checkinsCount: number | null;
    streak: string | null;
    insightsCount: number | null;
    journalCount: number | null;
    wellnessScore: string | null;
    activeDays: string | null;
  }>({
    checkinsCount: null,
    streak: null,
    insightsCount: null,
    journalCount: null,
    wellnessScore: null,
    activeDays: null,
  });

  const [preferences, setPreferences] = useState({
    notifications: {
      dailyReminders: true,
      insightNotifications: true,
      weeklySummary: false,
    },
    privacy: {
      dataCollection: true,
      shareTrends: true,
    },
    theme: 'light',
    orbitSpeed: 'Normal',
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    // Fetch stats and profile details
    const fetchProfileData = async () => {
      try {
        const res = await fetch(`/api/profile?userId=${user.id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.stats) {
            setStats({
              checkinsCount: data.stats.checkinsCount,
              streak: data.stats.streak,
              insightsCount: data.stats.insightsCount,
              journalCount: data.stats.journalCount,
              wellnessScore: data.stats.wellnessScore,
              activeDays: data.stats.activeDays,
            });
          }
          if (data.profile) {
            setProfile((prev) => ({
              ...prev,
              name: data.profile.full_name || prev.name,
              email: data.profile.email || prev.email,
              // Only use avatar_url if it's a real URL (not empty string)
              avatar: data.profile.avatar_url && data.profile.avatar_url.startsWith('http')
                ? data.profile.avatar_url
                : prev.avatar,
            }));
          }
        }
      } catch (err) {
        console.error('Failed to fetch profile/stats:', err);
      }
    };

    const fetchPrefs = async () => {
      try {
        const res = await fetch(`/api/preferences?userId=${user.id}`);
        if (res.ok) {
          const data = await res.json();
          setPreferences({
            notifications: data.notifications || {
              dailyReminders: true,
              insightNotifications: true,
              weeklySummary: false,
            },
            privacy: data.privacy || {
              dataCollection: true,
              shareTrends: true,
            },
            theme: data.theme || 'light',
            orbitSpeed: data.orbit_speed || 'Normal',
          });
        }
      } catch (err) {
        console.error('Failed to fetch preferences:', err);
      }
    };

    fetchProfileData();
    fetchPrefs();
  }, [user?.id]);

  const savePreferences = async (updatedPrefs: typeof preferences) => {
    if (!user?.id) return;
    try {
      await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          theme: updatedPrefs.theme,
          orbitSpeed: updatedPrefs.orbitSpeed,
          notifications: updatedPrefs.notifications,
          privacy: updatedPrefs.privacy,
        }),
      });
    } catch (err) {
      console.error('Error saving preferences:', err);
    }
  };

  const handleNotificationChange = (key: keyof typeof preferences.notifications) => {
    const updated = {
      ...preferences,
      notifications: {
        ...preferences.notifications,
        [key]: !preferences.notifications[key],
      },
    };
    setPreferences(updated);
    savePreferences(updated);
  };

  const handlePrivacyChange = (key: keyof typeof preferences.privacy) => {
    const updated = {
      ...preferences,
      privacy: {
        ...preferences.privacy,
        [key]: !preferences.privacy[key],
      },
    };
    setPreferences(updated);
    savePreferences(updated);
  };

  const handleOrbitSpeedChange = (speed: string) => {
    const updated = { ...preferences, orbitSpeed: speed };
    setPreferences(updated);
    savePreferences(updated);
  };

  const handleThemeChange = (newTheme: string) => {
    const updated = { ...preferences, theme: newTheme };
    setPreferences(updated);
    
    // Update next-themes
    setNextTheme(newTheme);
    
    // Update store theme
    storeSetTheme({
      mode: newTheme as 'light' | 'dark',
      accentColor: storeTheme.accentColor || '#7C8CFF',
      primaryColor: storeTheme.primaryColor || '#0a0e27',
    });
    
    // Save to DB
    savePreferences(updated);
  };

  const handleDownloadData = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`/api/profile/export?userId=${user.id}`);
      if (!res.ok) throw new Error('Export failed');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `life-orbit-data-${user.id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download data:', err);
      alert('Failed to download your data. Please try again.');
    }
  };

  const handleResetData = async () => {
    if (!user?.id) return;
    const confirmReset = window.confirm(
      'Are you absolutely sure you want to reset all your data? This will wipe your check-ins, journal entries, insights, and onboarding answers. This action cannot be undone.'
    );
    if (!confirmReset) return;

    try {
      const res = await fetch('/api/profile/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!res.ok) throw new Error('Reset failed');

      // Update local storage onboarding flag
      const storageKey = `life-orbit-onboarding-complete-${user.id}`;
      window.localStorage.removeItem(storageKey);

      // Reset client wellness state in Zustand stores
      useWellnessStore.getState().syncWellnessData({
        checkIns: [],
        journals: [],
        metrics: null,
        insights: [],
      });

      useOrbitStore.getState().setOrbitBodies([]);
      useNotificationStore.getState().clearNotifications();

      // Update user state in store
      setUser({
        ...user,
        onboardingComplete: false,
      });

      alert('All your data has been successfully reset. You will now be redirected to onboarding.');
      router.push('/onboarding');
    } catch (err) {
      console.error('Failed to reset data:', err);
      alert('Failed to reset data. Please try again.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!user?.id) return;
    const confirmDelete = window.confirm(
      'Are you absolutely sure you want to delete your account? All your personal information and wellness metrics will be permanently deleted from our servers. This action cannot be undone.'
    );
    if (!confirmDelete) return;

    try {
      // 1. Delete profile and cascading data
      const res = await fetch(`/api/profile?userId=${user.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Delete failed');

      // 2. Sign out in supabase auth (clears cookies and clears auth session)
      await supabase.auth.signOut();

      // 3. Clear Zustand stores
      useWellnessStore.getState().syncWellnessData({
        checkIns: [],
        journals: [],
        metrics: null,
        insights: [],
      });
      useOrbitStore.getState().setOrbitBodies([]);
      useNotificationStore.getState().clearNotifications();
      
      setUser(null);

      // 4. Clear auth cookies via API
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signout' }),
      });

      // Clear local storage keys for onboarding
      const storageKey = `life-orbit-onboarding-complete-${user.id}`;
      window.localStorage.removeItem(storageKey);

      alert('Your account and all associated data have been permanently deleted.');
      window.location.href = '/signup';
    } catch (err) {
      console.error('Failed to delete account:', err);
      alert('Failed to delete account. Please try again.');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.main
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8 py-8 px-6 max-w-2xl"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <h1 className="text-4xl font-bold text-primary mb-2">Profile</h1>
        <p className="text-secondary">Manage your account and wellness preferences</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div variants={itemVariants}>
        <GlassPanel className="p-8" glow>
          {/* Avatar & Name */}
          <div className="flex items-start gap-6 mb-8">
            <div className="text-6xl shrink-0">
              {profile.avatar && profile.avatar.startsWith('http') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar}
                  alt="Profile avatar"
                  className="w-16 h-16 rounded-full object-cover border-2 border-[var(--life-border)]"
                />
              ) : (
                <span>{profile.avatar || '👤'}</span>
              )}
            </div>
            <div className="flex-1">
              {editMode ? (
                <>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="text-3xl font-bold text-primary bg-transparent border-b-2 border-purple-500 mb-2 w-full focus:outline-none"
                  />
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="text-secondary bg-transparent border-b border-[var(--life-border)] w-full focus:outline-none"
                  />
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-bold text-primary mb-2">{profile.name}</h2>
                  <p className="text-secondary">{profile.email}</p>
                  <p className="text-sm text-muted mt-2">Member since {profile.joinDate}</p>
                </>
              )}
            </div>
          </div>

          {/* Bio */}
          {editMode ? (
            <textarea
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="w-full p-4 rounded-lg bg-[var(--life-bg-secondary)] border border-[var(--life-border)] text-primary mb-6 resize-none focus:outline-none"
              rows={3}
            />
          ) : (
            <p className="text-secondary mb-6 italic">{profile.bio}</p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              onClick={async () => {
                if (editMode) {
                  if (user) {
                    setUser({
                      ...user,
                      name: profile.name,
                      email: profile.email,
                      avatar: profile.avatar,
                    });

                    try {
                      await fetch('/api/profile', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          userId: user.id,
                          fullName: profile.name,
                          avatarUrl: profile.avatar,
                        }),
                      });
                    } catch (e) {
                      console.error('Error saving profile to DB:', e);
                    }
                  }
                }
                setEditMode(!editMode);
              }}
              className="flex-1 px-6 py-3 rounded-lg border border-purple-500 text-purple-400 font-medium hover:bg-purple-500/10 transition-all cursor-pointer"
            >
              {editMode ? 'Save Profile' : 'Edit Profile'}
            </button>
            <button
              onClick={() => router.push('/onboarding')}
              className="flex-1 px-6 py-3 rounded-lg bg-[var(--life-bg-secondary)] text-primary font-medium hover:bg-[var(--life-border)] transition-all cursor-pointer"
            >
              Reconfigure Onboarding
            </button>
          </div>
        </GlassPanel>
      </motion.div>

      {/* Account Statistics */}
      <motion.div variants={itemVariants}>
        <h2 className="text-2xl font-bold text-primary mb-4">Your Wellness Stats</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: 'Check-ins', value: stats.checkinsCount !== null ? String(stats.checkinsCount) : '—', icon: '📊' },
            { label: 'Streak', value: stats.streak || '—', icon: '🔥' },
            { label: 'Insights', value: stats.insightsCount !== null ? String(stats.insightsCount) : '—', icon: '💡' },
            { label: 'Journal Entries', value: stats.journalCount !== null ? String(stats.journalCount) : '—', icon: '📝' },
            { label: 'Wellness Score', value: stats.wellnessScore || '—', icon: '⭐' },
            { label: 'Active Days', value: stats.activeDays || '—', icon: '📅' },
          ].map((stat) => (
            <GlassPanel key={stat.label} className="p-4 text-center">
              <p className="text-2xl mb-2">{stat.icon}</p>
              <p className="text-sm text-secondary mb-1">{stat.label}</p>
              <p className="font-bold text-primary">{stat.value}</p>
            </GlassPanel>
          ))}
        </div>
      </motion.div>

      {/* Settings Sections */}
      <motion.div variants={itemVariants} id="settings-section">
        <h2 className="text-2xl font-bold text-primary mb-4">Settings</h2>
        <div className="space-y-4">
          {/* Notifications */}
          <GlassPanel className="p-6">
            <h3 className="text-lg font-semibold text-primary mb-4">Notifications</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.notifications.dailyReminders}
                  onChange={() => handleNotificationChange('dailyReminders')}
                  className="w-5 h-5 rounded accent-purple-500"
                />
                <span className="text-secondary">Daily check-in reminders</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.notifications.insightNotifications}
                  onChange={() => handleNotificationChange('insightNotifications')}
                  className="w-5 h-5 rounded accent-purple-500"
                />
                <span className="text-secondary">Wellness insights notifications</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.notifications.weeklySummary}
                  onChange={() => handleNotificationChange('weeklySummary')}
                  className="w-5 h-5 rounded accent-purple-500"
                />
                <span className="text-secondary">Weekly summary email</span>
              </label>
            </div>
          </GlassPanel>

          {/* Privacy */}
          <GlassPanel className="p-6">
            <h3 className="text-lg font-semibold text-primary mb-4">Privacy & Data</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.privacy.dataCollection}
                  onChange={() => handlePrivacyChange('dataCollection')}
                  className="w-5 h-5 rounded accent-purple-500"
                />
                <span className="text-secondary">Allow data collection for insights</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.privacy.shareTrends}
                  onChange={() => handlePrivacyChange('shareTrends')}
                  className="w-5 h-5 rounded accent-purple-500"
                />
                <span className="text-secondary">Share anonymous wellness trends</span>
              </label>
              <div className="pt-4 border-t border-[var(--life-border)]">
                <button
                  onClick={handleDownloadData}
                  className="text-sm text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
                >
                  Download my data
                </button>
              </div>
            </div>
          </GlassPanel>

          {/* Display */}
          <GlassPanel className="p-6">
            <h3 className="text-lg font-semibold text-primary mb-4">Display Preferences</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-secondary mb-2">Theme</label>
                {mounted ? (
                  <select
                    value={preferences.theme}
                    onChange={(e) => handleThemeChange(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-[var(--life-bg-secondary)] border border-[var(--life-border)] text-primary focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="light">Premium Wellness Light</option>
                    <option value="dark">Premium Wellness Dark</option>
                  </select>
                ) : (
                  <div className="w-full px-4 py-2 rounded-lg bg-[var(--life-bg-secondary)] border border-[var(--life-border)] text-primary font-medium">
                    Premium Wellness Light
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm text-secondary mb-2">Orbit Animation Speed</label>
                <select
                  value={preferences.orbitSpeed}
                  onChange={(e) => handleOrbitSpeedChange(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg bg-[var(--life-bg-secondary)] border border-[var(--life-border)] text-primary focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Normal">Normal</option>
                  <option value="Slow">Slow</option>
                  <option value="Fast">Fast</option>
                </select>
              </div>
            </div>
          </GlassPanel>
        </div>
      </motion.div>

      {/* Danger Zone */}
      <motion.div variants={itemVariants}>
        <GlassPanel className="p-6 border-red-500/30 bg-red-500/5">
          <h3 className="text-lg font-semibold text-red-400 mb-4">Danger Zone</h3>
          <div className="space-y-3">
            <button
              onClick={handleResetData}
              className="w-full px-6 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-all text-sm cursor-pointer"
            >
              Reset All Data
            </button>
            <button
              onClick={handleDeleteAccount}
              className="w-full px-6 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-all text-sm cursor-pointer"
            >
              Delete Account
            </button>
          </div>
          <p className="text-xs text-red-300/70 mt-4">These actions cannot be undone. Please proceed with caution.</p>
        </GlassPanel>
      </motion.div>
    </motion.main>
  );
}

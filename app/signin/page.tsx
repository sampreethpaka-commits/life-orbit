'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store';
import { OrbitalBackground } from '@/components/OrbitalBackground';
import { GlassPanel } from '@/components/GlassPanel';

export default function SigninPage() {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      setIsLoading(false);
      return;
    }

    try {
      console.log('[Signin Debug] Proxying signin request through /api/auth API endpoint...');

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signin',
          email: formData.email,
          password: formData.password,
        }),
      });

      const responseData = await res.json();
      console.log('[Signin Debug] API Response:', responseData);

      if (!res.ok) {
        setError(responseData.error || 'Failed to authenticate');
        setIsLoading(false);
        return;
      }

      if (responseData.user) {
        const user = {
          id: responseData.user.id,
          name: responseData.user.name,
          email: responseData.user.email,
          createdAt: new Date(responseData.user.createdAt),
          onboardingComplete: responseData.user.onboardingComplete,
        };

        console.log('[Signin Debug] Local user session resolved:', user);
        setUser(user);
        setIsLoading(false);

        // Route based on onboarding status
        if (!responseData.user.onboardingComplete) {
          console.log('[Signin Debug] Onboarding incomplete — redirecting to /onboarding');
          window.location.href = '/onboarding';
        } else {
          console.log('[Signin Debug] Onboarding complete — redirecting to /dashboard');
          window.location.href = '/dashboard';
        }
      }
    } catch (err: any) {
      console.error('[Signin Debug] Error during signin request:', err);
      setError(err?.message || 'Failed to authenticate. Please check your network connection.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden relative bg-[var(--life-bg-primary)] flex items-center justify-center">
      <OrbitalBackground />

      <div className="relative z-10 w-full max-w-md px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary mb-2">
              Welcome Back
            </h1>
            <p className="text-secondary">
              Sign in to your Life Orbit account
            </p>
          </div>

          <GlassPanel className="p-8 mb-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-lg bg-[rgba(249,168,212,0.08)] border border-[rgba(249,168,212,0.2)] text-[var(--life-accent-rose)] text-sm"
                >
                  {error}
                </motion.div>
              )}

              <div>
                <label className="block text-sm font-medium text-primary mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-primary placeholder-[var(--life-text-muted)] focus:outline-none focus:border-[var(--life-accent-blue)] transition-colors duration-200"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-primary">
                    Password
                  </label>
                  <Link
                    href="#"
                    className="text-xs text-accent-blue hover:underline"
                  >
                    Forgot?
                  </Link>
                </div>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-primary placeholder-[var(--life-text-muted)] focus:outline-none focus:border-[var(--life-accent-blue)] transition-colors duration-200"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-[var(--life-border)]">
              <p className="text-sm text-secondary text-center">
                Don't have an account?{' '}
                <Link href="/signup" className="text-accent-blue hover:underline">
                  Create One
                </Link>
              </p>
            </div>
          </GlassPanel>

          <p className="text-xs text-muted text-center">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </motion.div>
      </div>
    </div>
  );
}

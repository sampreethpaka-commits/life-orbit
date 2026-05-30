'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store';
import { OrbitalBackground } from '@/components/OrbitalBackground';
import { GlassPanel } from '@/components/GlassPanel';
import { CheckIcon } from '@/components/icons/Icons';

export default function SignupPage() {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);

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

    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all fields');
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      setIsLoading(false);
      return;
    }

    try {
      console.log('[Signup Debug] Proxying signup request through /api/auth API endpoint...');
      
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          email: formData.email,
          password: formData.password,
          name: formData.name,
        }),
      });

      const responseData = await res.json();
      console.log('[Signup Debug] API Response:', responseData);

      if (!res.ok) {
        setError(responseData.error || 'Failed to create account');
        setIsLoading(false);
        return;
      }

      if (responseData.user) {
        if (responseData.session) {
          const user = {
            id: responseData.user.id,
            name: responseData.user.name,
            email: responseData.user.email,
            createdAt: new Date(responseData.user.createdAt),
            onboardingComplete: false,
          };

          console.log('[Signup Debug] Local user state resolved (instantly authenticated):', user);
          setUser(user);
          setIsLoading(false);
          
          // New users always go through onboarding first
          console.log('[Signup Debug] New user — redirecting to /onboarding');
          window.location.href = '/onboarding';
        } else {
          // Email confirmation is required
          console.log('[Signup Debug] Signup successful, email verification required.');
          setIsEmailSent(true);
          setIsLoading(false);
        }
      }
    } catch (err: any) {
      console.error('[Signup Debug] Error during signup request:', err);
      setError(err?.message || 'Failed to register account. Please check your network connection.');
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
              Create Your Account
            </h1>
            <p className="text-secondary">
              Join Life Orbit and start your wellness journey
            </p>
          </div>

          <GlassPanel className="p-8 mb-6">
            {isEmailSent ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.2)] text-[var(--life-accent-cyan)] rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
                  ✉️
                </div>
                <h3 className="text-xl font-bold text-primary mb-3">Verify Your Email</h3>
                <p className="text-secondary text-sm mb-6 leading-relaxed">
                  We've sent a verification link to <span className="font-semibold text-primary">{formData.email}</span>.<br />
                  Please check your inbox and click the link to confirm your account and log in.
                </p>
                <div className="pt-6 border-t border-[var(--life-border)]">
                  <Link href="/signin" className="w-full btn-primary block text-center">
                    Proceed to Sign In
                  </Link>
                </div>
              </div>
            ) : (
              <>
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
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="John Doe"
                      className="w-full px-4 py-2.5 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-primary placeholder-[var(--life-text-muted)] focus:outline-none focus:border-[var(--life-accent-blue)] transition-colors duration-200"
                    />
                  </div>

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
                    <label className="block text-sm font-medium text-primary mb-2">
                      Password
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="At least 8 characters"
                      className="w-full px-4 py-2.5 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-primary placeholder-[var(--life-text-muted)] focus:outline-none focus:border-[var(--life-accent-blue)] transition-colors duration-200"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-primary mb-2">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter your password"
                      className="w-full px-4 py-2.5 rounded-lg bg-[var(--life-surface)] border border-[var(--life-border)] text-primary placeholder-[var(--life-text-muted)] focus:outline-none focus:border-[var(--life-accent-blue)] transition-colors duration-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full btn-primary mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>

                <div className="mt-6 pt-6 border-t border-[var(--life-border)]">
                  <p className="text-sm text-secondary text-center">
                    Already have an account?{' '}
                    <Link href="/signin" className="text-accent-blue hover:underline">
                      Sign In
                    </Link>
                  </p>
                </div>
              </>
            )}
          </GlassPanel>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <CheckIcon size={16} className="text-accent-cyan flex-shrink-0" />
              <span className="text-secondary">No credit card required</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckIcon size={16} className="text-accent-cyan flex-shrink-0" />
              <span className="text-secondary">14-day free trial included</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckIcon size={16} className="text-accent-cyan flex-shrink-0" />
              <span className="text-secondary">Cancel anytime</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

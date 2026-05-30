'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { OrbitalBackground } from '@/components/OrbitalBackground';
import { GlassPanel } from '@/components/GlassPanel';
import { GlowingBadge } from '@/components/GlowingBadge';
import { IconContainer } from '@/components/icons/IconContainer';
import { HeartIcon, ActivityIcon, BrainIcon, TargetIcon } from '@/components/icons/Icons';

export default function LandingPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  };

  const features = [
    {
      icon: <HeartIcon size={20} />,
      title: 'Health Insights',
      description: 'Comprehensive wellness tracking with AI-powered analysis',
      variant: 'blue' as const,
    },
    {
      icon: <ActivityIcon size={20} />,
      title: 'Activity Tracking',
      description: 'Monitor your daily movement and workout progress',
      variant: 'cyan' as const,
    },
    {
      icon: <BrainIcon size={20} />,
      title: 'Mindfulness',
      description: 'Personalized meditation and breathing exercises',
      variant: 'lavender' as const,
    },
    {
      icon: <TargetIcon size={20} />,
      title: 'Goal Setting',
      description: 'Define and achieve your wellness objectives',
      variant: 'rose' as const,
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden relative bg-[var(--life-bg-primary)]">
      <OrbitalBackground />

      <div className="relative z-10">
        {/* Navigation */}
        <nav className="flex justify-between items-center p-6 max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="text-primary text-2xl font-semibold"
          >
            Life Orbit
          </motion.div>
          <div className="flex gap-4 items-center">
            <Link
              href="/signin"
              className="px-6 py-2 rounded-lg text-secondary hover:text-primary transition-colors duration-300"
            >
              Sign In
            </Link>
            <Link href="/signup" className="btn-primary">
              Get Started
            </Link>
          </div>
        </nav>

        {/* Hero Section */}
        <div className="max-w-7xl mx-auto px-6 py-24">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="text-center"
          >
            <motion.div variants={itemVariants} className="mb-6 inline-block">
              <GlowingBadge variant="accent">
                Introducing Life Orbit
              </GlowingBadge>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="text-6xl font-bold text-primary leading-tight mb-6"
            >
              Transform Your{' '}
              <span className="text-accent-blue">Wellness Journey</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-lg text-secondary max-w-2xl mx-auto mb-12"
            >
              Experience premium wellness tracking with AI-powered insights, beautiful visualizations, and personalized recommendations designed for your success.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="flex gap-4 justify-center mb-20"
            >
              <Link href="/signup" className="btn-primary">
                Start Free Trial
              </Link>
              <Link href="/signup" className="btn-secondary">
                Learn More
              </Link>
            </motion.div>
          </motion.div>

          {/* Features Grid */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-24"
          >
            {features.map((feature, index) => (
              <motion.div key={index} variants={itemVariants}>
                <GlassPanel className="p-6 h-full flex flex-col gap-4 hover:border-[var(--life-accent-blue)]">
                  <IconContainer variant={feature.variant} size="md">
                    {feature.icon}
                  </IconContainer>
                  <div>
                    <h3 className="text-primary font-semibold mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-secondary text-sm">
                      {feature.description}
                    </p>
                  </div>
                </GlassPanel>
              </motion.div>
            ))}
          </motion.div>

          {/* Stats Section */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-3 gap-6 mt-32"
          >
            {[
              { value: '50K+', label: 'Active Users' },
              { value: '1M+', label: 'Daily Insights' },
              { value: '99.9%', label: 'Uptime' },
            ].map((stat, index) => (
              <motion.div key={index} variants={itemVariants}>
                <GlassPanel className="p-8 text-center">
                  <p className="text-4xl font-bold text-accent-blue mb-2">
                    {stat.value}
                  </p>
                  <p className="text-secondary text-sm">{stat.label}</p>
                </GlassPanel>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* CTA Section */}
        <div className="max-w-7xl mx-auto px-6 py-24">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <h2 className="text-4xl font-bold text-primary mb-6">
              Ready to begin?
            </h2>
            <p className="text-secondary text-lg mb-8 max-w-xl mx-auto">
              Join thousands of users transforming their wellness with Life Orbit today.
            </p>
            <Link href="/signup" className="btn-primary inline-block">
              Start Your Journey
            </Link>
          </motion.div>
        </div>

        {/* Footer */}
        <footer className="border-t border-[var(--life-border)] mt-32">
          <div className="max-w-7xl mx-auto px-6 py-12 text-center text-muted">
            <p>© 2024 Life Orbit. Premium wellness for modern living.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

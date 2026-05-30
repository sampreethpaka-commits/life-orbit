'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useWellnessStore } from '@/store/wellness';
import { useAppStore } from '@/store';
import { useUserStore } from '@/store/user';
import { OrbitalBackground } from '@/components/OrbitalBackground';
import { GlassPanel } from '@/components/GlassPanel';
import { ProgressRing } from '@/components/ProgressRing';
import { OnboardingProfile } from '@/types';

const onboardingQuestions = [
  {
    id: 'work-style',
    title: 'How do you prefer to work?',
    description: 'Choose the working style that resonates most with you',
    icon: '💼',
    question: "What's your ideal work environment?",
    options: [
      { value: 'structured', label: 'Structured & Scheduled', detail: 'Clear schedules, defined goals' },
      { value: 'flexible', label: 'Flexible & Autonomous', detail: 'Self-paced, adaptable flow' },
      { value: 'mixed', label: 'Mixed Approach', detail: 'Balance of both styles' },
    ],
  },
  {
    id: 'social-energy',
    title: "What's your social energy?",
    description: 'Understanding how you recharge socially',
    icon: '👥',
    question: 'How do you prefer to interact with others?',
    options: [
      { value: 'introvert', label: 'Introvert', detail: 'Recharge through alone time' },
      { value: 'extrovert', label: 'Extrovert', detail: 'Energized by social connections' },
      { value: 'ambivert', label: 'Ambivert', detail: 'Both, depending on mood' },
    ],
  },
  {
    id: 'stress-response',
    title: 'How do you handle stress?',
    description: 'Identify your natural stress management style',
    icon: '🌊',
    question: 'When stressed, you tend to:',
    options: [
      { value: 'avoidant', label: 'Take Space', detail: 'Need distance to process' },
      { value: 'direct', label: 'Face It Head-On', detail: 'Tackle problems immediately' },
      { value: 'collaborative', label: 'Talk It Out', detail: 'Seek support from others' },
    ],
  },
  {
    id: 'recovery-style',
    title: 'How do you recover best?',
    description: 'What activities help you recharge?',
    icon: '⚡',
    question: 'Your ideal recovery includes:',
    options: [
      { value: 'active', label: 'Active Recovery', detail: 'Exercise, movement, activity' },
      { value: 'passive', label: 'Passive Recovery', detail: 'Rest, meditation, calm' },
      { value: 'social', label: 'Social Recovery', detail: 'Time with loved ones' },
    ],
  },
  {
    id: 'life-priorities',
    title: 'What matters most to you?',
    description: 'Rank your life priorities',
    icon: '⭐',
    question: 'Select your top 3 life priorities:',
    options: [
      { value: 'work', label: 'Career & Growth', detail: 'Professional development' },
      { value: 'sleep', label: 'Rest & Recovery', detail: 'Sleep quality' },
      { value: 'physical', label: 'Physical Health', detail: 'Exercise & fitness' },
      { value: 'mental', label: 'Mental Wellness', detail: 'Mental clarity & peace' },
      { value: 'family', label: 'Family Time', detail: 'Close relationships' },
      { value: 'friends', label: 'Friendships', detail: 'Social connections' },
      { value: 'hobbies', label: 'Hobbies & Fun', detail: 'Personal interests' },
    ],
    multiSelect: true,
  },
];
export default function OnboardingPage() {
  const router = useRouter();
  const { saveOnboardingProfile, user } = useAppStore();
  const isLoadingUser = useUserStore((state) => state.isLoading);
  const [currentStep, setCurrentStep] = useState(0);
  const [profile, setProfile] = useState<Partial<OnboardingProfile>>({});
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
 
  useEffect(() => {
    if (isLoadingUser) return;
    if (!user) {
      router.push('/signin');
      return;
    }
 
    const storageKey = `life-orbit-onboarding-complete-${user.id}`;
    const localStorageComplete = typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === 'true';
 
    console.log('[Onboarding Page Debug] Onboarding check state:', {
      userOnboardingComplete: user.onboardingComplete,
      localStorageComplete,
    });
 
    if (user.onboardingComplete || localStorageComplete) {
      if (user.onboardingComplete && !localStorageComplete && typeof window !== 'undefined') {
        console.log('[Onboarding Page Debug] Syncing onboarding_completed flag to localStorage.');
        window.localStorage.setItem(storageKey, 'true');
      }
      console.log('[Onboarding Page Debug] Redirecting to /dashboard: onboarding already complete.');
      router.push('/dashboard');
      return;
    }
  }, [user, isLoadingUser, router]);
 
  const handleAnswer = (value: string) => {
    const question = onboardingQuestions[currentStep];
    
    if (question.multiSelect) {
      const newPriorities = selectedPriorities.includes(value)
        ? selectedPriorities.filter(p => p !== value)
        : selectedPriorities.length < 3 ? [...selectedPriorities, value] : selectedPriorities;
      setSelectedPriorities(newPriorities);
    } else {
      const newProfile = { ...profile };
      if (question.id === 'work-style') newProfile.workStyle = value as any;
      else if (question.id === 'social-energy') newProfile.socialEnergy = value as any;
      else if (question.id === 'stress-response') newProfile.stressResponse = value as any;
      else if (question.id === 'recovery-style') newProfile.recoveryStyle = value as any;
      
      setProfile(newProfile);
      goToNextStep();
    }
  };
 
  const goToNextStep = () => {
    if (currentStep < onboardingQuestions.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
 
  const handlePrioritiesComplete = async () => {
    const newProfile: OnboardingProfile = {
      workStyle: profile.workStyle || 'mixed',
      socialEnergy: profile.socialEnergy || 'ambivert',
      stressResponse: profile.stressResponse || 'collaborative',
      recoveryStyle: profile.recoveryStyle || 'social',
      lifePriorities: selectedPriorities as any,
      completedAt: new Date(),
    };
 
    console.log('[Onboarding Page] Onboarding submit started. Payload:', newProfile);
    setProfile(newProfile);
 
    // Persist to database if authenticated
    if (user?.id) {
      const storageKey = `life-orbit-onboarding-complete-${user.id}`;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(storageKey, 'true');
      }
      try {
        await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            onboardingProfile: newProfile,
            onboardingCompleted: true,
          }),
        });
      } catch (e) {
        console.error('Failed to persist onboarding state', e);
      }
    }
 
    saveOnboardingProfile(newProfile);
    router.push('/dashboard');
  };
 
  const handleSkip = async () => {
    const defaultProfile: OnboardingProfile = {
      workStyle: 'mixed',
      socialEnergy: 'ambivert',
      stressResponse: 'collaborative',
      recoveryStyle: 'social',
      lifePriorities: ['mental', 'sleep', 'physical'] as any,
      completedAt: new Date(),
    };
 
    console.log('[Onboarding Page] Onboarding skip started.');
 
    if (user?.id) {
      const storageKey = `life-orbit-onboarding-complete-${user.id}`;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(storageKey, 'true');
      }
      try {
        await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            onboardingProfile: defaultProfile,
            onboardingCompleted: true,
          }),
        });
      } catch (e) {
        console.error('Failed to persist onboarding state on skip', e);
      }
    }
 
    saveOnboardingProfile(defaultProfile);
    router.push('/dashboard');
  };
 
  const storageKey = user ? `life-orbit-onboarding-complete-${user.id}` : '';
  const localStorageComplete = typeof window !== 'undefined' && storageKey ? window.localStorage.getItem(storageKey) === 'true' : false;
 
  // Render loading state if user is loading or already completed. This prevents flashing the questionnaire to completed users.
  if (isLoadingUser || !user || user.onboardingComplete || localStorageComplete) {
    return (
      <div className="min-h-screen bg-[var(--life-bg-primary)] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(124,140,255,0.05)_0%,transparent_70%)]" />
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
          className="mt-6 text-sm font-semibold tracking-widest text-[var(--life-text-secondary)] uppercase relative z-10"
        >
          Aligning Journey State
        </motion.p>
      </div>
    );
  }
 
  const question = onboardingQuestions[currentStep];
  const isAnswered = question.multiSelect 
    ? selectedPriorities.length > 0 
    : profile[question.id as keyof OnboardingProfile] !== undefined;
  const isLastStep = currentStep === onboardingQuestions.length - 1;
  const progress = ((currentStep + 1) / onboardingQuestions.length) * 100;

  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--life-bg-primary)]">
      <OrbitalBackground />

      <div className="relative z-10 flex items-center justify-center min-h-screen px-6 py-12">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-2xl"
        >
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-3xl font-bold text-[var(--life-text-primary)]">Your Life Profile</h1>
              <span className="text-sm text-[var(--life-text-secondary)]">{currentStep + 1} / {onboardingQuestions.length}</span>
            </div>
            <div className="w-full h-2 bg-[var(--life-border)] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#7C8CFF] to-[#C8B6FF]"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Main Card */}
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <GlassPanel className="p-12 bg-white border border-[var(--life-border)]" glow>
              {/* Icon & Title */}
              <div className="mb-10 text-center">
                <motion.div
                  className="text-7xl mb-6 inline-block"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {question.icon}
                </motion.div>
                <h2 className="text-3xl font-bold text-[var(--life-text-primary)] mb-2">{question.title}</h2>
                <p className="text-[var(--life-text-secondary)]">{question.description}</p>
              </div>

              {/* Question */}
              <p className="text-lg text-[var(--life-text-primary)] font-medium mb-8 text-center">{question.question}</p>

              {/* Options */}
              <div className={`grid gap-4 mb-10 ${question.multiSelect ? 'grid-cols-1' : 'grid-cols-1'}`}>
                {question.options.map((option) => {
                  const isSelected = question.multiSelect
                    ? selectedPriorities.includes(option.value)
                    : profile[question.id as keyof OnboardingProfile] === option.value;

                  return (
                    <motion.button
                      key={option.value}
                      onClick={() => handleAnswer(option.value)}
                      className={`p-5 rounded-xl border-2 transition-all text-left group ${
                        isSelected
                          ? 'border-[#7C8CFF] bg-[#7C8CFF]/5 shadow-sm'
                          : 'border-[var(--life-border)] hover:border-[#7C8CFF]/50 bg-white'
                      }`}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                            isSelected
                              ? 'border-[#7C8CFF] bg-[#7C8CFF]'
                              : 'border-[var(--life-border)] group-hover:border-[#7C8CFF]'
                          }`}
                        >
                          {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-[var(--life-text-primary)]">{option.label}</p>
                          <p className="text-sm text-[var(--life-text-secondary)]">{option.detail}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Navigation */}
              <div className="flex gap-4">
                <button
                  onClick={() => currentStep > 0 && setCurrentStep(currentStep - 1)}
                  disabled={currentStep === 0}
                  className="flex-1 px-6 py-3 rounded-lg border border-[#7C8CFF] text-[#7C8CFF] font-semibold hover:bg-[#7C8CFF]/5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Back
                </button>
                <button
                  onClick={() => {
                    if (isLastStep) {
                      handlePrioritiesComplete();
                    } else if (isAnswered || question.multiSelect) {
                      goToNextStep();
                    }
                  }}
                  disabled={question.multiSelect ? selectedPriorities.length === 0 : !isAnswered}
                  className="flex-1 px-6 py-3 rounded-lg bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white font-semibold transition-all shadow-sm hover:shadow active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLastStep ? 'Start Your Journey' : 'Next'}
                </button>
              </div>

              {/* Multiselect Counter */}
              {question.multiSelect && (
                <p className="text-center text-sm text-[var(--life-text-secondary)] mt-6">
                  {selectedPriorities.length} of 3 selected
                </p>
              )}
            </GlassPanel>
          </motion.div>

          {/* Skip Option */}
          <div className="text-center mt-8">
            <button
              onClick={handleSkip}
              className="text-sm text-[var(--life-text-secondary)] hover:text-[var(--life-text-primary)] transition-colors"
            >
              Skip for now
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

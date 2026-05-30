'use client';

import React, { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  className?: string;
  suffix?: string;
}

export function AnimatedNumber({ value, className = '', suffix = '' }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  
  // Create a motion value set to the initial value
  const motionValue = useMotionValue(value);
  
  // Set up a spring configuration for smooth, natural movement
  const springValue = useSpring(motionValue, {
    damping: 30,
    stiffness: 100,
    mass: 1,
  });

  // Track target value updates
  useEffect(() => {
    motionValue.set(value);
  }, [value, motionValue]);

  // Subscribe to changes and format output
  useEffect(() => {
    const unsubscribe = springValue.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = Math.round(latest).toString() + suffix;
      }
    });
    return () => unsubscribe();
  }, [springValue, suffix]);

  return (
    <span ref={ref} className={className}>
      {Math.round(value)}{suffix}
    </span>
  );
}

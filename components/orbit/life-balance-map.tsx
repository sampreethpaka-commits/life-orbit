'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useOrbitStore } from '@/store/orbit';
import { useWellnessStore } from '@/store/wellness';
import { useAppStore } from '@/store';

interface LifeCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  glowColor: string;
  angle: number;
}

const LIFE_CATEGORIES: LifeCategory[] = [
  { id: 'work', name: 'Work', icon: '💼', color: '#A7D8FF', glowColor: 'rgba(167, 216, 255, 0.4)', angle: 0 },
  { id: 'exercise', name: 'Physical Exercise', icon: '🏃', color: '#FFC6B8', glowColor: 'rgba(255, 198, 184, 0.4)', angle: 60 },
  { id: 'family', name: 'Family', icon: '👨‍👩‍👧', color: '#FFD98E', glowColor: 'rgba(255, 217, 142, 0.4)', angle: 120 },
  { id: 'friends', name: 'Friends & Social', icon: '👥', color: '#C8B6FF', glowColor: 'rgba(200, 182, 255, 0.4)', angle: 180 },
  { id: 'mental', name: 'Mental Peace', icon: '🧘', color: '#B8D8C0', glowColor: 'rgba(184, 216, 192, 0.4)', angle: 240 },
  { id: 'sleep', name: 'Sleep & Recovery', icon: '😴', color: '#C8B6FF', glowColor: 'rgba(200, 182, 255, 0.4)', angle: 300 },
];

interface LifeBalanceMapProps {
  className?: string;
  showLabels?: boolean;
  interactive?: boolean;
}

export function LifeBalanceMap({ className = '', showLabels = true, interactive = true }: LifeBalanceMapProps) {
  const { orbitBodies } = useOrbitStore();
  const checkIns = useWellnessStore((state) => state.checkIns);
  const { user } = useAppStore();
  const isEmpty = checkIns.length === 0;
  const isInteractive = interactive && !isEmpty;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [size, setSize] = useState(580);
  const [isSmall, setIsSmall] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    let animFrameId: number;
    const animate = () => {
      setTime((prev) => prev + 0.015);
      animFrameId = requestAnimationFrame(animate);
    };
    animFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameId);
  }, []);

  const initials = useMemo(() => {
    if (!user?.name) return 'U';
    return user.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [user]);

  React.useEffect(() => {
    const handleResize = () => {
      const small = window.innerWidth < 768;
      setIsSmall(small);
      setSize(small ? 340 : 580);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const center = size / 2;
  const baseRadius = size * 0.36; // Larger scale to utilize grid bounds beautifully

  // Calculate node distances based on values (more value = farther out)
  const nodeData = useMemo(() => {
    return LIFE_CATEGORIES.map((category) => {
      const body = orbitBodies.find((b) => b.id === category.id);
      const value = isEmpty ? 0 : (body?.currentValue || 0);
      
      // Map value (0-100) to distance (0.32 to 1.0 of baseRadius)
      const normalizedValue = Math.min(value / 100, 1);
      
      // Floating nodes effect: subtle distance breathing
      const wobbleFreq = 1.5;
      const wobbleAmp = isEmpty ? 0 : 3.5;
      const wobble = Math.sin(time * wobbleFreq + category.angle) * wobbleAmp;
      const distance = baseRadius * (0.32 + normalizedValue * 0.68) + wobble;

      // Slow orbital drift (angle drift over time)
      const driftSpeed = 0.8;
      const currentAngle = category.angle + (time * driftSpeed);
      const angleRad = (currentAngle * Math.PI) / 180;

      const x = center + Math.cos(angleRad) * distance;
      const y = center + Math.sin(angleRad) * distance;

      return {
        ...category,
        color: isEmpty ? '#D1D1D6' : category.color,
        glowColor: isEmpty ? 'rgba(209, 209, 214, 0.1)' : category.glowColor,
        value,
        distance,
        x,
        y,
        normalizedValue,
        currentAngle,
      };
    });
  }, [orbitBodies, baseRadius, center, isEmpty, time]);

  // Generate SVG coordinate points string for the glowing radar polygon
  const pointsStr = useMemo(() => {
    return nodeData.map((node) => `${node.x},${node.y}`).join(' ');
  }, [nodeData]);

  // Get emotional interpretation
  const getEmotionalInterpretation = (value: number, maxValue: number): string => {
    const percent = (value / maxValue) * 100;
    if (percent < 20) return 'Critically low';
    if (percent < 40) return 'Below optimal';
    if (percent < 60) return 'Moderate';
    if (percent < 80) return 'Well-balanced';
    return 'Abundant';
  };

  // Get AI recommendation
  const getRecommendation = (category: string, value: number): string => {
    const recommendations: Record<string, Record<number, string>> = {
      work: {
        0: 'Consider taking on meaningful projects.',
        1: 'Balance work focus with recovery time.',
        2: 'Maintain steady productivity pace.',
      },
      exercise: {
        0: 'Even 10 minutes daily improves wellbeing.',
        1: 'Increase movement to boost energy.',
        2: 'Consistent routine supports resilience.',
      },
      family: {
        0: 'Quality time strengthens bonds.',
        1: 'Regular check-ins nourish relationships.',
        2: 'Strong support system is valuable.',
      },
      friends: {
        0: 'Social connection combats isolation.',
        1: 'Nurture meaningful friendships.',
        2: 'Community provides emotional fuel.',
      },
      mental: {
        0: 'Prioritize moments of stillness.',
        1: 'Meditation or reflection supports clarity.',
        2: 'Mental peace strengthens resilience.',
      },
      sleep: {
        0: 'Sleep is foundational for health.',
        1: 'Increase sleep for better recovery.',
        2: 'Quality rest optimizes wellbeing.',
      },
    };

    const level = value < 4 ? 0 : value < 8 ? 1 : 2;
    return recommendations[category]?.[level] || 'Keep nurturing this area.';
  };

  return (
    <div className={`w-full flex flex-col items-center justify-center ${className}`}>
      {/* SVG Canvas */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="drop-shadow-lg"
        style={{ background: 'none' }}
      >
        <defs>
          <linearGradient id="radarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isEmpty ? "#D1D1D6" : "#7C8CFF"} stopOpacity={isEmpty ? "0.08" : "0.25"} />
            <stop offset="50%" stopColor={isEmpty ? "#D1D1D6" : "#C8B6FF"} stopOpacity={isEmpty ? "0.04" : "0.15"} />
            <stop offset="100%" stopColor={isEmpty ? "#D1D1D6" : "#A7D8FF"} stopOpacity={isEmpty ? "0.08" : "0.25"} />
          </linearGradient>
          <linearGradient id="radarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isEmpty ? "#D1D1D6" : "#7C8CFF"} stopOpacity={isEmpty ? "0.3" : "0.85"} />
            <stop offset="50%" stopColor={isEmpty ? "#D1D1D6" : "#C8B6FF"} stopOpacity={isEmpty ? "0.2" : "0.75"} />
            <stop offset="100%" stopColor={isEmpty ? "#D1D1D6" : "#A7D8FF"} stopOpacity={isEmpty ? "0.3" : "0.85"} />
          </linearGradient>
        </defs>

        {/* Concentric solid orbit rings aligned to each node's distance */}
        {nodeData.map((node) => {
          const isActive = hoveredId === node.id;
          const baseDist = baseRadius * (0.32 + node.normalizedValue * 0.68);
          return (
            <circle
              key={`orbit-ring-${node.id}`}
              cx={center}
              cy={center}
              r={baseDist}
              fill="none"
              stroke={isActive ? "rgba(124, 140, 255, 0.45)" : "rgba(124, 140, 255, 0.22)"}
              strokeWidth="1.8"
              style={{
                transition: 'stroke 0.3s ease, stroke-width 0.3s ease',
                filter: isActive ? 'drop-shadow(0 0 15px rgba(124, 140, 255, 0.25))' : 'none',
              }}
            />
          );
        })}

        {/* Straight spoke lines from center */}
        {nodeData.map((node) => (
          <line
            key={`spoke-${node.id}`}
            x1={center}
            y1={center}
            x2={node.x}
            y2={node.y}
            stroke="var(--life-border)"
            strokeWidth="0.75"
            opacity="0.8"
          />
        ))}

        {/* Glowing Dynamic Radar Polygon */}
        <motion.polygon
          points={pointsStr}
          fill="url(#radarGrad)"
          stroke="url(#radarStroke)"
          strokeWidth="1.5"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 0.8, scale: 1 }}
          transition={{ duration: 1.2 }}
          style={{
            transformOrigin: `${center}px ${center}px`,
            filter: isEmpty ? 'none' : 'drop-shadow(0 0 10px rgba(124, 157, 255, 0.25))'
          }}
        />

        {/* User Core Center Group - Breathing Avatar with initials */}
        <motion.g
          animate={{
            scale: [1, 1.04, 1],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: `${center}px ${center}px` }}
        >
          {/* Soft pulsing glow ring */}
          <circle
            cx={center}
            cy={center}
            r="32"
            fill="rgba(124, 140, 255, 0.18)"
            style={{
              filter: 'blur(8px)',
            }}
          />
          {/* Avatar outer border */}
          <circle
            cx={center}
            cy={center}
            r="22"
            fill="none"
            stroke="rgba(124, 140, 255, 0.3)"
            strokeWidth="1"
          />
          {/* Premium circular gradient avatar background */}
          <defs>
            <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7C8CFF" />
              <stop offset="100%" stopColor="#C8B6FF" />
            </linearGradient>
          </defs>
          <circle
            cx={center}
            cy={center}
            r="20"
            fill="url(#avatarGrad)"
            style={{
              filter: 'drop-shadow(0 4px 10px rgba(124, 140, 255, 0.2))',
            }}
          />
          {/* Initials Text */}
          <text
            x={center}
            y={center + 5}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13"
            fontWeight="700"
            letterSpacing="-0.5"
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            {initials}
          </text>
        </motion.g>

        {/* Username rendered below User Core */}
        {user?.name && (
          <text
            x={center}
            y={center + 42}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#1F1F1F"
            letterSpacing="-0.2"
            opacity="0.9"
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            {user.name.toUpperCase()}
          </text>
        )}

        {/* Life category nodes */}
        {nodeData.map((node, idx) => (
          <g key={node.id}>
            {/* Glow effect */}
            {hoveredId === node.id && (
              <motion.circle
                cx={node.x}
                cy={node.y}
                r="26"
                fill={node.glowColor}
                opacity="0.4"
                initial={{ r: 18, opacity: 0 }}
                animate={{ r: 26, opacity: 0.35 }}
                exit={{ r: 18, opacity: 0 }}
              />
            )}

            {/* Node circle */}
            <motion.circle
              cx={node.x}
              cy={node.y}
              r={hoveredId === node.id ? 18 : 14}
              fill={node.color}
              opacity="0.9"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ 
                scale: 1, 
                opacity: 0.9,
                r: hoveredId === node.id ? 18 : 14 
              }}
              transition={{ 
                r: { type: 'spring', stiffness: 300, damping: 20 },
                default: { delay: 0.1 + idx * 0.05, type: 'spring', stiffness: 120, damping: 12 }
              }}
              style={{
                cursor: isInteractive ? 'pointer' : 'default',
                filter: isEmpty ? 'none' : `drop-shadow(0 0 ${hoveredId === node.id ? 12 : 3}px ${node.glowColor})`,
                transition: 'filter 0.3s ease',
              }}
              onMouseEnter={() => {
                if (isInteractive) setHoveredId(node.id);
              }}
              onMouseLeave={() => {
                if (isInteractive) setHoveredId(null);
              }}
            />

            {/* Icon */}
            <motion.text
              x={node.x}
              y={node.y + 5}
              textAnchor="middle"
              fontSize={hoveredId === node.id ? 20 : 16}
              style={{ pointerEvents: 'none' }}
              initial={{ opacity: 0 }}
              animate={{ 
                opacity: 1,
                fontSize: hoveredId === node.id ? 20 : 16
              }}
              transition={{ 
                fontSize: { type: 'spring', stiffness: 300, damping: 20 },
                opacity: { delay: 0.2 + idx * 0.05 }
              }}
            >
              {node.icon}
            </motion.text>

            {/* Label (only on non-mobile or when hovered) */}
            {(showLabels || hoveredId === node.id) && (
              <motion.text
                x={node.x}
                y={node.y + 28}
                textAnchor="middle"
                fontSize="11"
                fill="var(--life-text-secondary)"
                fontWeight="500"
                initial={{ opacity: 0, y: node.y + 22 }}
                animate={{ opacity: hoveredId === node.id ? 1 : 0.6, y: node.y + 28 }}
                transition={{ duration: 0.2 }}
              >
                {node.name}
              </motion.text>
            )}
          </g>
        ))}
      </svg>

      {/* Tooltip */}
      {hoveredId && isInteractive && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="mt-8 p-4 rounded-lg backdrop-blur-xl border border-[var(--life-border)]"
          style={{
            background: 'var(--life-surface)',
            maxWidth: '280px',
          }}
        >
          {nodeData.find((n) => n.id === hoveredId) && (() => {
            const node = nodeData.find((n) => n.id === hoveredId)!;
            const maxHrs = node.id === 'sleep' ? 8 : node.id === 'work' ? 12 : 4;
            const displayHours = (node.value / 100) * maxHrs;
            const emotionalState = getEmotionalInterpretation(node.value, 100);
            const recommendation = getRecommendation(node.id, displayHours);

            return (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{node.icon}</span>
                  <h3 className="font-semibold text-[var(--life-text-primary)]">{node.name}</h3>
                </div>
                <p className="text-sm font-medium text-[var(--life-text-secondary)]">
                  {displayHours.toFixed(1)} hours
                </p>
                <p className="text-xs text-[var(--life-text-tertiary)]">
                  {emotionalState}
                </p>
                <p className="text-xs italic text-[var(--life-text-tertiary)] mt-2 pt-2 border-t border-[var(--life-border)]">
                  {recommendation}
                </p>
              </div>
            );
          })()}
        </motion.div>
      )}

      {/* Legend */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-8 text-xs text-[var(--life-text-tertiary)] text-center"
      >
        {isEmpty ? (
          <p className="italic">Complete your first check-in to generate your life geometry map.</p>
        ) : (
          !isSmall && (
            <>
              <p>Farther distance = More time invested</p>
              <p>Hover for insights and recommendations</p>
            </>
          )
        )}
      </motion.div>
    </div>
  );
}

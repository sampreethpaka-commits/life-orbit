'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraControls, Html } from '@react-three/drei';
import { useOrbitStore } from '@/store/orbit';
import { useWellnessStore } from '@/store/wellness';
import { useTheme } from 'next-themes';
import { useAppStore } from '@/store';

interface AdvancedCinematicOrbit3DProps {
  className?: string;
  hideControls?: boolean;
  autoRotate?: boolean;
  cameraDistance?: number;
  hoveredCategory?: string | null;
  onHoverCategoryChange?: (category: string | null) => void;
  onCameraChange?: (distance: number) => void;
}

/**
 * Advanced camera system with zoom, scroll parallax, and mouse reactivity
 */
const InteractiveCinematicCamera = ({ 
  autoRotate = true,
  initialDistance = 20,
  onDistanceChange
}: { 
  autoRotate: boolean;
  initialDistance: number;
  onDistanceChange?: (distance: number) => void;
}) => {
  const { camera, mouse } = useThree();
  const cameraControlsRef = useRef<any>(null);
  const [zoomLevel, setZoomLevel] = useState(initialDistance);
  const targetZoom = useRef(initialDistance);
  const lastTouchDistance = useRef(0);

  // Handle mouse wheel zoom
  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      // Only zoom if over canvas area
      const canvas = document.querySelector('canvas');
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        event.preventDefault();
        
        // Smooth zoom with constraints
        const zoomSpeed = 0.5;
        const delta = event.deltaY > 0 ? 1 : -1;
        const newZoom = Math.max(8, Math.min(50, targetZoom.current + delta * zoomSpeed));
        
        targetZoom.current = newZoom;
        if (onDistanceChange) {
          onDistanceChange(newZoom);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [onDistanceChange]);

  // Handle pinch zoom on trackpad/touch
  useEffect(() => {
    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        event.preventDefault();
        const touch1 = event.touches[0];
        const touch2 = event.touches[1];
        
        const distance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );
        
        if (lastTouchDistance.current > 0) {
          const delta = distance - lastTouchDistance.current;
          const zoomSpeed = 0.1;
          const newZoom = Math.max(8, Math.min(50, targetZoom.current - delta * zoomSpeed));
          
          targetZoom.current = newZoom;
          if (onDistanceChange) {
            onDistanceChange(newZoom);
          }
        }
        
        lastTouchDistance.current = distance;
      }
    };

    const handleTouchEnd = () => {
      lastTouchDistance.current = 0;
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onDistanceChange]);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const scrollProgress = typeof window !== 'undefined' ? ((window as any).__orbitScrollProgress || 0) : 0;

    // Smooth zoom interpolation
    setZoomLevel(prev => prev + (targetZoom.current - prev) * 0.08);

    if (cameraControlsRef.current) {
      // Apply zoom constraints and smooth movement
      const currentDistance = Math.max(8, Math.min(50, zoomLevel));
      
      // Scroll parallax effect - subtle zoom outward as page scrolls
      const scrollZoomFactor = scrollProgress * 5; // Max 5 units zoom on full scroll
      const effectiveDistance = currentDistance + scrollZoomFactor;

      if (autoRotate) {
        // Slower, calmer cinematic drift with scroll influence
        const driftAmount = 1 - scrollProgress * 0.5; // Reduce drift as scrolling
        const driftX = Math.sin(elapsed * 0.03) * 1.5 * driftAmount;
        const driftZ = Math.cos(elapsed * 0.02) * 1.5 * driftAmount;
        const driftY = Math.sin(elapsed * 0.04) * 0.5 * driftAmount;

        // Gentle, slow zoom breathing
        const breatheZoom = Math.sin(elapsed * 0.1) * 0.25 * (1 - scrollProgress * 0.3);

        // Mouse-reactive depth - more responsive near center
        const mouseX = mouse.x * 1.8;
        const mouseY = mouse.y * 1.0;

        // Update camera position with smooth interpolation
        const targetPos = new THREE.Vector3(
          driftX + mouseX,
          6 + driftY + mouseY + breatheZoom,
          effectiveDistance + driftZ
        );

        // Smooth camera movement
        camera.position.lerp(targetPos, 0.05);
      } else {
        // Static view with zoom control
        camera.position.z = effectiveDistance;
      }

      camera.lookAt(0, 0, 0);
    }
  });

  return (
    <CameraControls
      ref={cameraControlsRef}
      minDistance={8}
      maxDistance={50}
    />
  );
};

/**
 * Reduced, elegant center core - the emotional heart
 */
const EmotionalCore = ({
  emotionalState,
  burnoutRisk,
}: {
  emotionalState: string;
  burnoutRisk: number;
}) => {
  const coreRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const checkIns = useWellnessStore((state) => state.checkIns);
  const { user } = useAppStore();
  const isEmpty = checkIns.length === 0;

  // Core color based on emotional state
  const getCoreColor = () => {
    if (isEmpty) return '#6E6E73';
    if (emotionalState === 'thriving') return '#B8D8C0';
    if (emotionalState === 'struggling') return '#FFD98E';
    if (emotionalState === 'critical') return '#FFC6B8';
    return '#6E6E73';
  };

  const initials = useMemo(() => {
    if (!user?.name) return 'U';
    return user.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [user]);

  // Particle system for ambient glow
  const particles = useMemo(() => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(-1 + (2 * i) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      const r = 1 + Math.random() * 0.8;
      positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      positions[i * 3 + 1] = Math.sin(theta) * Math.sin(phi) * r;
      positions[i * 3 + 2] = Math.cos(phi) * r;
    }
    return positions;
  }, []);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const burnoutFactor = burnoutRisk / 100;

    if (coreRef.current) {
      // Gentle pulsing breathing
      const pulse = isEmpty ? 1.0 : (1 + Math.sin(elapsed * 1.5) * 0.12);
      coreRef.current.scale.set(pulse, pulse, pulse);

      // Subtle rotation
      coreRef.current.rotation.x += isEmpty ? 0.00005 : 0.0003;
      coreRef.current.rotation.y += isEmpty ? 0.00008 : 0.0005;
    }

    if (auraRef.current) {
      // Aura breathing sync
      const auraPulse = isEmpty ? 1.05 : (1.2 + Math.sin(elapsed * 0.8) * 0.12);
      auraRef.current.scale.set(auraPulse, auraPulse, auraPulse);

      const material = auraRef.current.material as THREE.MeshBasicMaterial;
      const baseOpacity = isEmpty ? 0.08 : (0.24 - burnoutFactor * 0.08);
      material.opacity = isEmpty ? 0.08 : (baseOpacity + Math.sin(elapsed * 1.2) * 0.06);
    }
  });

  const coreColor = getCoreColor();

  const gradientStyle = {
    background: isEmpty 
      ? 'radial-gradient(circle at center, #6E6E73D0, #A7A7AB90)'
      : `radial-gradient(circle at center, ${coreColor}DD, #C8B6FFA0)`,
    boxShadow: isEmpty 
      ? '0 0 25px rgba(110, 110, 115, 0.3), inset 0 0 10px rgba(255,255,255,0.4)'
      : `0 0 35px ${coreColor}88, inset 0 0 12px rgba(255,255,255,0.6)`,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  };

  return (
    <group>
      {/* 3D User Core via Html Overlay */}
      <Html position={[0, 0, 0]} center className="pointer-events-none select-none z-20">
        <div className="flex flex-col items-center">
          {/* Pulsing avatar */}
          <div 
            className="w-[68px] h-[68px] rounded-full text-white flex items-center justify-center font-bold text-lg border-2 shadow-lg animate-breathing cursor-pointer"
            style={gradientStyle}
          >
            {initials}
          </div>
          {user?.name && (
            <span className="text-[10px] font-bold text-[#1F1F1F] mt-2 whitespace-nowrap bg-white/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-black/5 tracking-tight shadow-sm">
              {user.name.toUpperCase()}
            </span>
          )}
        </div>
      </Html>

      {/* Anchor core geometry */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color={coreColor} transparent opacity={0} />
      </mesh>

      {/* Breathing aura */}
      <mesh ref={auraRef}>
        <sphereGeometry args={[0.55, 24, 24]} />
        <meshBasicMaterial
          color={coreColor}
          transparent
          opacity={0.16}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Ambient particles - reduced visual noise */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particles, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color={coreColor}
          size={0.03}
          transparent
          opacity={0.15}
          sizeAttenuation
        />
      </points>

      {/* Soft glow light */}
      <pointLight
        position={[0, 0, 0]}
        intensity={isEmpty ? 0 : 0.5}
        color="#7C8CFF"
        distance={8}
        decay={2}
      />
    </group>
  );
};


const LifeNode = ({
  category,
  orbitRadius,
  currentValue,
  speed,
  glow,
  wobble,
  color,
  idx,
  isHovered,
  onHover,
  hoveredCategory,
}: {
  category: string;
  orbitRadius: number;
  currentValue: number;
  speed: number;
  glow: number;
  wobble: number;
  color: string;
  idx: number;
  isHovered: boolean;
  onHover: (category: string | null) => void;
  hoveredCategory: string | null;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const nodeRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const arcGeometryRef = useRef<THREE.BufferGeometry>(null);
  const outerRingMaterialRef = useRef<THREE.LineBasicMaterial>(null);
  const innerRingMaterialRef = useRef<THREE.LineBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const { resolvedTheme } = useTheme();
  const checkIns = useWellnessStore((state) => state.checkIns);
  const isEmpty = checkIns.length === 0;

  // Angle ref to keep track of persistent orbital angle
  const angleRef = useRef((idx * Math.PI * 2) / 6);

  const getCategoryIcon = () => {
    switch (category) {
      case 'work': return '💼';
      case 'exercise': return '🏃';
      case 'family': return '👨‍👩‍👧';
      case 'friends': return '👥';
      case 'mental': return '🧘';
      case 'sleep': return '😴';
      default: return '●';
    }
  };

  const getCategoryDisplayName = () => {
    switch (category) {
      case 'work': return 'Work';
      case 'exercise': return 'Exercise';
      case 'family': return 'Family';
      case 'friends': return 'Friends';
      case 'mental': return 'Mental Peace';
      case 'sleep': return 'Sleep & Recovery';
      default: return category;
    }
  };

  const getCategoryHours = () => {
    // 0-100 value mapped to typical daily hours allocation
    const maxHrs = category === 'sleep' ? 8 : category === 'work' ? 12 : 4;
    return (currentValue / 100) * maxHrs;
  };

  const getTooltipData = () => {
    if (isEmpty) {
      return {
        hours: 0,
        interpretation: 'No data yet',
        suggestion: 'Complete your first check-in to activate this node.'
      };
    }
    const hours = getCategoryHours();
    let interpretation = 'Moderate alignment';
    let suggestion = 'Maintain current healthy routines.';
    
    if (category === 'work') {
      if (hours < 4) {
        interpretation = 'Low focus';
        suggestion = 'Allocate dedicated focus blocks for professional projects.';
      } else if (hours > 9) {
        interpretation = 'Burnout risk';
        suggestion = 'Set clear work boundaries. Shut down screens by 7 PM.';
      } else {
        interpretation = 'Balanced productivity';
        suggestion = 'Steady pacing is supporting cognitive stamina.';
      }
    } else if (category === 'exercise') {
      if (hours < 1.0) {
        interpretation = 'Sedentary state';
        suggestion = 'Aim for 15 minutes of low-intensity movement or stretching.';
      } else {
        interpretation = 'Active resilience';
        suggestion = 'Keep up the routine to bolster physical energy.';
      }
    } else if (category === 'family') {
      if (hours < 1.5) {
        interpretation = 'Socially distant';
        suggestion = 'Reach out for a quick evening check-in or shared dinner.';
      } else {
        interpretation = 'Nurtured bonds';
        suggestion = 'Deep connections are shielding you from daily stress.';
      }
    } else if (category === 'friends') {
      if (hours < 1.0) {
        interpretation = 'Isolated focus';
        suggestion = 'Plan a brief coffee chat or social message to reconnect.';
      } else {
        interpretation = 'Connected spirit';
        suggestion = 'Friendships are providing valuable emotional recovery.';
      }
    } else if (category === 'mental') {
      if (hours < 0.8) {
        interpretation = 'Cognitive fatigue';
        suggestion = 'Practice 5 minutes of deep box breathing or journaling.';
      } else {
        interpretation = 'Mindful clarity';
        suggestion = 'Stillness is fortifying your nervous system.';
      }
    } else if (category === 'sleep') {
      if (hours < 6.5) {
        interpretation = 'Sleep deficit';
        suggestion = 'Wind down 30 mins early with a book or warm bath.';
      } else {
        interpretation = 'Restful recovery';
        suggestion = 'Adequate sleep is enabling cellular and mental repair.';
      }
    }
    
    return { hours, interpretation, suggestion };
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.cursor = hovered ? 'pointer' : 'auto';
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hovered]);

  // True 1:1 dynamic radius representing user input
  // base range from 3.2 to 11.2, with index offset to guarantee ring separation
  const baseRadius = 3.2 + (currentValue / 100) * 8.0;
  const dynamicRadius = baseRadius + idx * 0.45;

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    // Pulse outer and inner ring opacities to avoid react renders
    if (outerRingMaterialRef.current) {
      const baseOuterOpacity = isHovered ? 0.35 : 0.12;
      outerRingMaterialRef.current.opacity = baseOuterOpacity + Math.sin(elapsed * 1.5) * 0.04;
    }
    if (innerRingMaterialRef.current) {
      const baseInnerOpacity = isHovered ? 0.50 : 0.22;
      innerRingMaterialRef.current.opacity = baseInnerOpacity + Math.cos(elapsed * 1.2) * 0.05;
    }

    // 1. Orbital revolving math
    const isOrbitPaused = isEmpty || isHovered || (hoveredCategory !== null && hoveredCategory !== category);
    if (!isOrbitPaused) {
      // revolve slower if category is neglected/low currentValue
      const baseSpeed = 0.005 + (currentValue / 100) * 0.012;
      angleRef.current += baseSpeed * speed;
    }
    const timeAngle = angleRef.current;

    // 2. Planet physics & wobble based on stress (wobble) and recovery (sleep)
    let wobbleAngle = 0;
    let wobbleY = 0;

    const isStressed = !isEmpty && wobble > 40;
    const isNeglected = !isEmpty && currentValue < 35;

    if (isStressed) {
      const stressFactor = wobble / 100;
      // High stress = fast unstable shaking along the path, plus vertical vibration
      wobbleAngle = Math.sin(elapsed * 25 + idx) * stressFactor * 0.025;
      wobbleY = Math.sin(elapsed * 18 + idx) * stressFactor * 0.06;
    } else {
      // Good sleep / Balanced state = calm slow breathing on Y axis
      const wobbleFreq = 0.8 + idx * 0.1;
      wobbleY = Math.sin(elapsed * wobbleFreq + idx) * 0.04;
    }

    const finalAngle = timeAngle + wobbleAngle;
    const targetX = Math.cos(finalAngle) * dynamicRadius;
    const targetZ = Math.sin(finalAngle) * dynamicRadius;
    const targetY = wobbleY;

    if (groupRef.current) {
      groupRef.current.position.set(targetX, targetY, targetZ);
      groupRef.current.rotation.y += 0.004;
    }

    // 3. Planet mesh pulsing
    if (nodeRef.current) {
      const pulseSpeed = isStressed ? 5.0 : isNeglected ? 0.6 : 1.2;
      const pulseAmp = isStressed ? 0.08 : isNeglected ? 0.015 : 0.04;
      const pulse = 1.0 + Math.sin(elapsed * pulseSpeed) * pulseAmp;
      const targetScale = isHovered ? 1.45 : (1 + (currentValue / 100) * 0.1) * pulse;
      nodeRef.current.scale.set(targetScale, targetScale, targetScale);
    }

    // 4. Glow Atmosphere mesh pulsing & unstable glow modulation
    if (glowRef.current) {
      const glowScale = (isHovered ? 1.85 : 1.25) + Math.sin(elapsed * 2.0) * (isHovered ? 0.15 : 0.08);
      glowRef.current.scale.set(glowScale, glowScale, glowScale);

      const material = glowRef.current.material as THREE.MeshBasicMaterial;
      const baseOpacity = isEmpty ? 0 : (isNeglected ? 0.05 : isHovered ? 0.65 : 0.22);
      const glowMod = isStressed 
        ? Math.sin(elapsed * 30) * 0.15 // rapid glow flicker for stress
        : Math.sin(elapsed * 2) * 0.05; // calm wave
      material.opacity = isEmpty ? 0 : Math.max(0.01, baseOpacity + glowMod);
    }

    // 5. Update dynamic glowing arc coordinates centering exactly on planet
    if (arcGeometryRef.current) {
      const arcPts = [];
      const segments = 32;
      const arcWidth = Math.PI / 4; // 45 degrees width
      for (let i = 0; i <= segments; i++) {
        const pct = i / segments;
        const angleOffset = (pct - 0.5) * arcWidth;
        const ptAngle = finalAngle + angleOffset;
        arcPts.push(Math.cos(ptAngle) * dynamicRadius, 0, Math.sin(ptAngle) * dynamicRadius);
      }
      arcGeometryRef.current.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(arcPts, 3)
      );
      arcGeometryRef.current.attributes.position.needsUpdate = true;
    }
  });

  const displayTheme = resolvedTheme || 'dark';

  // 6. Generate the static base ring points
  const ringPoints = useMemo(() => {
    const pts = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(angle) * dynamicRadius, 0, Math.sin(angle) * dynamicRadius));
    }
    return pts;
  }, [dynamicRadius]);

  const ringGeometry = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(ringPoints);
  }, [ringPoints]);

  const { hours, interpretation, suggestion } = getTooltipData();
  const displayName = getCategoryDisplayName();

  return (
    <group>
      {/* Thicker/Outer Lavender Ring (scale slightly offset for separation) */}
      {/* @ts-ignore */}
      <line geometry={ringGeometry} scale={[1.006, 1, 1.006]}>
        <lineBasicMaterial
          ref={outerRingMaterialRef}
          color="#C8B6FF"
          transparent
          opacity={isHovered ? 0.35 : 0.12}
          linewidth={2.5}
        />
      </line>

      {/* Thin Inner Precise Ring */}
      {/* @ts-ignore */}
      <line geometry={ringGeometry}>
        <lineBasicMaterial
          ref={innerRingMaterialRef}
          color={color}
          transparent
          opacity={isHovered ? 0.50 : 0.22}
          linewidth={1.2}
        />
      </line>

      {/* Active glowing arc segment that follows the planet */}
      <line>
        <bufferGeometry ref={arcGeometryRef} />
        <lineBasicMaterial
          color={color}
          transparent
          opacity={isEmpty ? 0 : (isHovered ? 0.7 : 0.35)}
          linewidth={2.2}
        />
      </line>

      {/* Planet node and overlays */}
      <group ref={groupRef} userData={{ category }}>
        {/* Soft casting 3D shadow mesh slightly offset below/behind the planet core node */}
        <mesh position={[0.04, -0.32, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 16]} />
          <meshBasicMaterial
            color="#2E2E38"
            transparent
            opacity={isEmpty ? 0 : (isHovered ? 0.25 : 0.12)}
          />
        </mesh>

        {/* Glow halo */}
        <mesh ref={glowRef}>
          <sphereGeometry args={[0.38, 16, 16]} />
          <meshBasicMaterial
            color={color}
            transparent
            side={THREE.BackSide}
          />
        </mesh>

        {/* Planet core node */}
        <mesh 
          ref={nodeRef}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            onHover(category);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
            onHover(null);
          }}
        >
          <icosahedronGeometry args={[0.22, 2]} />
          <meshBasicMaterial color={color} transparent />
        </mesh>

        {/* Floating Label */}
        <Html
          distanceFactor={10}
          position={[0, 0.48, 0]}
          center
          className="pointer-events-none select-none z-30"
        >
          <div 
            className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider backdrop-blur-md border shadow-sm transition-all duration-300 whitespace-nowrap"
            style={{
              color: isHovered ? '#FFFFFF' : color,
              borderColor: isHovered ? color : 'var(--life-border)',
              background: isHovered 
                ? color 
                : (displayTheme === 'dark' ? 'rgba(10, 11, 15, 0.75)' : 'rgba(248, 247, 245, 0.85)'),
            }}
          >
            {getCategoryIcon()} {displayName}
          </div>
        </Html>

        {/* Dynamic Tooltip */}
        {isHovered && (
          <Html
            distanceFactor={10}
            position={[0, -0.75, 0]}
            center
            className="pointer-events-none select-none z-50 animate-fade-in"
          >
            <div 
              className="border p-4 rounded-xl shadow-2xl backdrop-blur-xl flex flex-col gap-2 w-56 transition-all duration-300 border-white/[0.08] dark:border-black/20"
              style={{
                background: displayTheme === 'dark' ? 'rgba(10, 11, 15, 0.94)' : 'rgba(255, 255, 255, 0.96)',
                color: 'var(--life-text-primary)'
              }}
            >
              <div className="flex justify-between items-center pb-1.5 border-b border-[var(--life-border)]/40">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--life-text-primary)]">
                  {getCategoryIcon()} {displayName}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ backgroundColor: `${color}18`, color }}>
                  {hours.toFixed(1)} hrs
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold" style={{ color }}>
                  {interpretation}
                </span>
                <p className="text-[9px] leading-relaxed text-[var(--life-text-secondary)]">
                  {suggestion}
                </p>
              </div>
            </div>
          </Html>
        )}

        {/* Soft point light */}
        <pointLight
          position={[0, 0, 0]}
          intensity={isEmpty ? 0 : (currentValue < 35 ? 0.2 : glow / 100 * 1.2)}
          color={color}
          distance={5}
          decay={2}
        />
      </group>
    </group>
  );
};

/**
 * Advanced Cinematic Orbit - Living Emotional Operating System
 */
export function AdvancedCinematicOrbit3D({
  className = '',
  hideControls = false,
  autoRotate = true,
  cameraDistance = 16,
  hoveredCategory = null,
  onHoverCategoryChange,
}: AdvancedCinematicOrbit3DProps) {
  const orbitState = useOrbitStore((state) => state.orbitState);
  const orbitBodies = useOrbitStore((state) => state.orbitBodies);
  const checkIns = useWellnessStore((state) => state.checkIns);
  const isEmpty = checkIns.length === 0;

  // Create demo data for visualization when no data exists
  let displayMetrics = {
    moodAverage: 6.5,
    energyAverage: 6,
    stressAverage: 5,
    sleepAverage: 7,
    exerciseTotal: 150,
    nutritionScore: 6,
    socialScore: 6,
    burnoutRisk: 35,
    emotionalState: 'balanced' as const,
    lastUpdated: new Date(),
    overallScore: 68,
    trend: 'stable' as const,
    components: {
      sleep: 70,
      stress: 60,
      exercise: 65,
      nutrition: 60,
      mindfulness: 55,
      socialConnection: 60,
    },
  };

  // Improved demo orbit bodies with perfect angular distribution (6 planets = 60° apart)
  let displayBodies = [
    {
      id: 'work',
      category: 'work',
      label: 'Work',
      color: '#A7D8FF',
      orbitRadius: 4,
      currentValue: 65,
      targetValue: 70,
      speed: 1.2,
      glow: 70,
      wobble: 20,
      particleCount: 15,
      angle: 0,
    },
    {
      id: 'exercise',
      category: 'exercise',
      label: 'Exercise',
      color: '#FFC6B8',
      orbitRadius: 5.5,
      currentValue: 60,
      targetValue: 75,
      speed: 1.0,
      glow: 65,
      wobble: 22,
      particleCount: 16,
      angle: Math.PI / 3, // 60°
    },
    {
      id: 'family',
      category: 'family',
      label: 'Family',
      color: '#FFD98E',
      orbitRadius: 7,
      currentValue: 62,
      targetValue: 70,
      speed: 0.9,
      glow: 68,
      wobble: 18,
      particleCount: 15,
      angle: (Math.PI / 3) * 2, // 120°
    },
    {
      id: 'friends',
      category: 'friends',
      label: 'Friends',
      color: '#C8B6FF',
      orbitRadius: 8.5,
      currentValue: 58,
      targetValue: 65,
      speed: 0.85,
      glow: 62,
      wobble: 25,
      particleCount: 16,
      angle: Math.PI, // 180°
    },
    {
      id: 'mental',
      category: 'mental',
      label: 'Mental Peace',
      color: '#B8D8C0',
      orbitRadius: 10,
      currentValue: 65,
      targetValue: 75,
      speed: 1.1,
      glow: 72,
      wobble: 16,
      particleCount: 17,
      angle: (Math.PI / 3) * 4, // 240°
    },
    {
      id: 'sleep',
      category: 'sleep',
      label: 'Sleep',
      color: '#C8B6FF',
      orbitRadius: 11.5,
      currentValue: 70,
      targetValue: 85,
      speed: 0.8,
      glow: 75,
      wobble: 14,
      particleCount: 16,
      angle: (Math.PI / 3) * 5, // 300°
    },
  ];

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (isEmpty) {
    displayMetrics = {
      moodAverage: 0,
      energyAverage: 0,
      stressAverage: 0,
      sleepAverage: 0,
      exerciseTotal: 0,
      nutritionScore: 0,
      socialScore: 0,
      burnoutRisk: 0,
      emotionalState: 'neutral' as any,
      lastUpdated: new Date(),
      overallScore: 0,
      trend: 'stable' as const,
      components: {
        sleep: 0,
        stress: 0,
        exercise: 0,
        nutrition: 0,
        mindfulness: 0,
        socialConnection: 0,
      },
    };

    displayBodies = [
      { id: 'work', category: 'work', label: 'Work', color: '#D1D1D6', orbitRadius: 4.5, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: 0 },
      { id: 'exercise', category: 'exercise', label: 'Exercise', color: '#D1D1D6', orbitRadius: 6.0, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: Math.PI / 3 },
      { id: 'family', category: 'family', label: 'Family', color: '#D1D1D6', orbitRadius: 7.5, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: (Math.PI / 3) * 2 },
      { id: 'friends', category: 'friends', label: 'Friends', color: '#D1D1D6', orbitRadius: 9.0, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: Math.PI },
      { id: 'mental', category: 'mental', label: 'Mental Peace', color: '#D1D1D6', orbitRadius: 10.5, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: (Math.PI / 3) * 4 },
      { id: 'sleep', category: 'sleep', label: 'Sleep', color: '#D1D1D6', orbitRadius: 12.0, currentValue: 0, targetValue: 0, speed: 0, glow: 0, wobble: 0, particleCount: 0, angle: (Math.PI / 3) * 5 },
    ];
  } else if (orbitState !== null && orbitBodies.length > 0) {
    displayMetrics = {
      ...displayMetrics,
      emotionalState: orbitState.emotionalState as any,
      burnoutRisk: orbitState.instability * 100,
    };
    displayBodies = orbitBodies.map((body, idx) => ({
      ...body,
      angle: (Math.PI / 3) * idx, // Evenly distribute
    }));
  }

  const bgStyle = 'radial-gradient(ellipse at center, #FFFFFF 0%, #F7F7F5 70%, #EEECE7 100%)';
  const fogColor = '#F7F7F5';

  return (
    <Canvas
      className={className}
      camera={{ position: [0, 9, cameraDistance], fov: 46 }}
      style={{
        background: bgStyle,
      }}
      dpr={[1, 2]}
      performance={{ min: 0.5 }}
    >
      {/* Ambient and directional lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={0.5} />

      {/* Advanced interactive cinematic camera with zoom and scroll parallax */}
      <InteractiveCinematicCamera 
        autoRotate={autoRotate} 
        initialDistance={cameraDistance}
        onDistanceChange={(distance) => {
          // Camera distance changed for optimization
        }}
      />

      {/* Emotional core - reduced visual mass */}
      <EmotionalCore
        emotionalState={displayMetrics.emotionalState}
        burnoutRisk={displayMetrics.burnoutRisk}
      />

      {/* 6 perfectly distributed life nodes with their own orbits */}
      {displayBodies.map((body, idx) => (
        <LifeNode
          key={body.id}
          category={body.category}
          orbitRadius={body.orbitRadius}
          currentValue={body.currentValue}
          speed={body.speed}
          glow={body.glow}
          wobble={body.wobble}
          color={body.color}
          idx={idx}
          isHovered={hoveredCategory === body.id}
          onHover={onHoverCategoryChange || (() => {})}
          hoveredCategory={hoveredCategory}
        />
      ))}

      {/* Atmosphere fog for depth */}
      <fog attach="fog" args={[fogColor, 15, 80]} />
    </Canvas>
  );
}

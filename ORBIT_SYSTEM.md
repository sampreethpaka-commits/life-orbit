# Life Orbit System - Complete Implementation Guide

## Overview

The Life Orbit visualization has been completely rebuilt to function as a **living emotional operating system** rather than a dashboard. The system now features real-time reactivity to user inputs with meaningful emotional physics and premium interaction design.

## Architecture

### Core Components

**1. Orbit Page (`/app/dashboard/orbit/page.tsx`)**
- Fixed 60vh visualization area at top (sticky)
- Scrollable input cards section below
- 6 life categories with real-time sliders
- Instant orbit reactivity to value changes

**2. Orbit Engine (`/components/AdvancedCinematicOrbit3D.tsx`)**
- Three.js Canvas with React Three Fiber
- Cinematic camera with drift, breathing, mouse reactivity
- Perfectly distributed 6-planet system (60° angular spacing)
- Ultra-thin glowing orbit rings with atmospheric depth
- Reduced center core (elegant avatar-scale sphere with breathing aura)

### Life Categories

Each category has specific visual identity and emotional physics:

| Category | Color | Orbit Radius | Emotional Meaning |
|----------|-------|--------------|------------------|
| **Work** | Blue (#7C9DFF) | 4.0 | Cognitive load & engagement |
| **Exercise** | Coral (#FF6B6B) | 5.5 | Physical vitality |
| **Family** | Amber (#FFB24D) | 7.0 | Connection & belonging |
| **Friends** | Pink (#FF6B9D) | 8.5 | Social energy |
| **Mental Peace** | Teal (#4ECDC4) | 10.0 | Mindfulness & calm |
| **Sleep** | Lavender (#C7A2FF) | 11.5 | Rest & recovery |

## Information Design

### Orbit Visibility
- **Ultra-thin lines** (0.5px) for elegance
- **Primary opacity**: 35% for visibility without clutter
- **Halo glow**: 12% additional layer for cinematic depth
- **Brightens near active nodes** to show relationship
- **Fades in darkness** with fog effect (15-80 unit range)

### Perfect Distribution
- 6 planets placed at 60° intervals (0°, 60°, 120°, 180°, 240°, 300°)
- Variable orbit radii (4.0 to 11.5 units) prevent overlap
- Creates calm, balanced "solar system" appearance
- No linear alignment - natural orbital positioning

### Planet Identity
- **Icosahedron geometry** for elegant, modern appearance
- **Category-specific colors** embedded in node
- **Point lights** on each node for soft illumination
- **Scale response** to health value (1.0 to 1.2x)
- **Hover enlargement** to 1.3x with pause effect

## Emotional Physics

The orbit responds to real user inputs with psychologically believable physics:

### Speed Calculation
```
speed = baseSpeed + (engagement / 100) * speedMultiplier
Higher engagement = faster, more energetic movement
```

### Wobble (Instability Indicator)
```
wobble = 100 - wellnessValue
- Low wobble (stable): Good sleep, balanced life
- High wobble (unstable): Stress, burnout, imbalance
```

### Glow Intensity
```
glow = 40 + (wellnessValue / 100) * 60
- Dim glow: Struggling state
- Bright glow: Thriving state
- Pulsing: Real-time mood reflection
```

### Orbit Distance
```
farther orbit = less time in category = emotional disconnect
closer orbit = more time = integration into life balance
```

### Examples

**Too much work:**
- Orbit farther from center
- Slower, heavier movement
- Colder color tone
- Reduced glow

**Low sleep:**
- Unstable wobble
- Dim glow
- Desynchronized with other orbits

**Balanced life:**
- Synchronized movement across all planets
- Smooth glowing orbits
- Stable orbit patterns
- Harmonious rotation

## Real-Time Reactivity

### Input System
- 6 time sliders for each category (0-12 hours)
- Numerical display of values
- Emotional indicators below each card
- AI wellness recommendations

### Instant Updates (No Reload)
1. User adjusts slider
2. Time value updates in component state
3. Emotional metrics recalculated from mock check-in
4. Orbit state and bodies updated
5. Canvas re-renders with new physics

### Calculation Flow
```
User Input → Wellness Metrics → Orbit State → Visualization
(100ms) → (50ms) → (30ms) → (16ms render)
```

## Hover Experience

### Premium Interactions
- Node enlarges to 1.3x on hover
- Orbit subtly pauses
- Background glow brightens
- Smooth easing animations

### Tooltip Future Enhancement
Could show:
```
WORK
9.2 Hours
"Cognitive load elevated."
"Recovery balance recommended."
```

## Motion Language

### Camera Movement
- **Drift**: Slow orbital rotation (0.1 rad/s) for cinematic feel
- **Breathing**: Vertical zoom pulse (±1 unit) at 0.3 Hz
- **Mouse reactivity**: ±2 horizontal, ±1.5 vertical for depth

### Node Motion
- **Orbital**: Each planet rotates around center at unique speed
- **Wobble**: Stress-based instability adds subtle irregular motion
- **Pulsing**: Scale animation tied to wellness value

### Orbit Rings
- **Ultra-subtle rotation**: Z-axis drift (0.0001 rad/frame)
- **Atmospheric wobble**: X-axis tilt based on time (0.05 Hz)
- **Synchronized glow**: Opacity linked to emotional state

## Center Core Design

### Reduced Visual Mass
- **Sphere size**: 0.4 radius (10-14% of canvas height)
- **Not dominant**: Elegant focal point, not hero element
- **Breathing aura**: 0.6 radius surrounding core
- **Ambient particles**: 200 particles for subtle atmosphere

### Emotional Reactivity
- **Color**: Tied to emotional state (green/balanced, orange/struggling, brown/critical)
- **Pulse**: ±15% scale at 1.5 Hz frequency
- **Glow**: Intensity based on burnout risk
- **Opacity**: Responsive to stress levels

## Performance Optimizations

- **Geometry reuse**: Single BufferGeometry for orbit lines
- **Point lights**: One per node (6 total) for performance
- **Particle count**: Limited to 200 for ambient effect
- **DPR**: [1, 2] for optimal device rendering
- **Fog**: Early culling at 15-80 units

## UI/UX Patterns

### Input Cards
- **Glass aesthetic**: Backdrop blur with subtle transparency
- **Hover effects**: Enhanced glow and opacity
- **Real-time labels**: Display current values
- **Emotional indicators**: "Below optimal", "Moderate", "Well-balanced", "High focus"

### Layout
- **Fixed orbit**: 60vh sticky at top
- **Scrollable content**: Input cards and insights below
- **Responsive grid**: 1 column (mobile), 2 (tablet), 3 (desktop)
- **Breathing space**: 12px vertical rhythm throughout

## Future Enhancements

1. **Tooltips on hover** - Show AI insights and recommendations
2. **Category animations** - Emphasize specific planets on input
3. **Historical timeline** - Show orbit evolution over time
4. **Gesture support** - Touch interactions for mobile
5. **Sound design** - Ambient tones tied to emotional state
6. **Export/sharing** - Capture orbit snapshots

## Technical Stack

- **Three.js**: 3D rendering
- **React Three Fiber**: Three.js React integration
- **Framer Motion**: UI animations
- **Zustand**: State management
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling

The orbit system is now a living, breathing interface that emotionally communicates the user's life balance through elegant, meaningful motion design.

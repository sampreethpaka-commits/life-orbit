# Life Balance Map - Complete Documentation

## Overview

The **Life Balance Map** is a complementary visualization to the cinematic orbit system. It provides a premium minimal, Apple-like interface for understanding life balance at a glance.

Unlike the cinematic, immersive orbit, the balance map is:
- **Instantly readable** - What areas are getting attention vs. shrinking?
- **Emotionally intelligent** - Nodes move based on actual time investment
- **Clean & minimal** - Apple Health-inspired design language
- **Calming** - Soft motion and elegant transitions

## Core Concept

**The Map shows: Time invested = Distance from center**

- **More time on Work** → Work node positioned farther from center
- **Less time on Mental Peace** → Mental Peace node moves inward toward you
- **Balanced Sleep** → Sleep node stays at moderate distance

This instantly communicates: **"What parts of my life are expanding vs. collapsing?"**

## Technical Architecture

### Component: `/components/orbit/life-balance-map.tsx`

**Props:**
```typescript
interface LifeBalanceMapProps {
  className?: string;
  showLabels?: boolean;
  interactive?: boolean;
}
```

**Core Features:**
- SVG-based rendering for crisp, scalable graphics
- Framer Motion for smooth animations and interactions
- Responsive sizing (300px mobile → 480px desktop)
- Real-time updates from orbit store

### Life Categories

Six core life dimensions with unique identities:

1. **Work** (💼) - Cool blue (#7C9DFF)
2. **Physical Exercise** (🏃) - Energetic coral (#FF8B6B)
3. **Family** (👨‍👩‍👧) - Warm amber (#FFB454)
4. **Friends & Social** (👥) - Vibrant pink (#F9A8D4)
5. **Mental Peace** (🧘) - Soft teal (#7DD3FC)
6. **Sleep & Recovery** (😴) - Lavender (#A78BFA)

### Visual Design Language

**Premium Minimal Approach:**
- Elegant thin SVG strokes (0.5-1px)
- Soft glow effects on hover (4-12px blur)
- Subtle opacity transitions (0.15-0.9 range)
- Connection lines form smooth bezier curves
- Center avatar shows emotional state via color

**Responsive Behavior:**
- Desktop: Full circular layout with labels (480px canvas)
- Mobile: Compact radial layout, labels on hover (300px canvas)
- Touch-friendly node sizing (16px + 28px hover glow)

## Features

### 1. Radial Distance Algorithm

```
normalizedValue = Math.min(value / maxValue, 1)
distance = baseRadius * (0.3 + normalizedValue * 0.7)
```

- **0 hours** → node at 30% baseRadius (collapsed)
- **12 hours** → node at 100% baseRadius (expanded)
- **Smooth scaling** prevents extreme compression

### 2. Connection System

Six elegant curved lines connect nodes in a circle:
- **Bezier curves** with control point at center
- **Soft glow animation** with 1.2s stagger
- **Dynamic opacity** based on balance state
- **Visual polygon** forms your unique life shape

### 3. Hover Interactions

When hovering a node:
- Node enlarges smoothly (16px → ~28px glow)
- Tooltip appears with 4 key insights:
  - **Category name & icon**
  - **Time value** (hours, formatted to 1 decimal)
  - **Emotional interpretation** (5-level scale: Critically low → Abundant)
  - **AI recommendation** (contextual wellness suggestion)

**Example Tooltip:**
```
SLEEP
4.2 Hours
"Recovery quality below optimal."
"Increase sleep for better recovery."
```

### 4. Emotional Interpretations

Five-level scale based on time investment:

| Percent | Label | Message |
|---------|-------|---------|
| < 20% | Critically low | Needs immediate attention |
| 20-40% | Below optimal | Consider increasing |
| 40-60% | Moderate | Acceptable balance |
| 60-80% | Well-balanced | Strong commitment |
| > 80% | Abundant | Excellent investment |

### 5. AI Recommendations

Context-aware suggestions for each category at different levels:

**Work (3 levels):**
- Low: "Consider taking on meaningful projects."
- Mid: "Balance work focus with recovery time."
- High: "Maintain steady productivity pace."

**Exercise (3 levels):**
- Low: "Even 10 minutes daily improves wellbeing."
- Mid: "Increase movement to boost energy."
- High: "Consistent routine supports resilience."

Similar patterns for Family, Friends, Mental Peace, Sleep.

## Page Integration

### Route: `/dashboard/balance`

**Layout:**
- **Header** with page title "Life Balance Map"
- **3-column layout** (responsive):
  - Left/Center: Large balance visualization (2/3 width)
  - Right: Sidebar insights (1/3 width)
  
**Sidebar includes:**
1. Overall Balance card - explanation of dimensions
2. Optimize Balance tips - actionable wellness guidance
3. Daily Check-in CTA - link to update values

**Sticky header** with smooth blur backdrop

## Animation Timeline

All animations follow a staggered reveal pattern:

```
0.0s - Initial mount
0.1s - Connection lines begin
0.3s - Center avatar appears
0.5s - Center avatar text reveals
0.1-0.5s - Category nodes stagger (0.05s delay each)
0.6s - Legend text fades in
0.2-0.3s - On hover: tooltip and glow animations
```

## Responsive Behavior

### Desktop (> 768px)
- 480x480px canvas
- All labels visible
- Full connection line animation
- Hover interactions fully enabled
- Legend text shown

### Mobile (< 768px)
- 300x300px canvas
- Labels hidden (shown only on hover)
- Compact node sizing
- Touch-friendly interaction
- Legend hidden to save space

## Data Flow

```
useOrbitStore (orbitBodies) → 
  LifeBalanceMap (memoized calculations) → 
    SVG nodes positioned by distance → 
      Real-time value updates trigger re-render
```

**Performance Optimizations:**
- `useMemo` for node calculations (recomputes only when orbitBodies change)
- `useCallback` prevents unnecessary re-renders
- SVG rendering is efficient for 6 nodes
- Connection paths memoized to prevent recalculation

## Styling Integration

Uses CSS variables for full theme support:
- `var(--life-border)` - subtle boundary lines
- `var(--life-surface)` - tooltip background
- `var(--life-text-primary/secondary/tertiary)` - text hierarchy
- Category-specific colors are inline (not CSS variables) for visual distinction

Automatically adapts to light/dark theme:
- Light mode: Soft warm palette, lower opacity glows
- Dark mode: Vibrant accents, higher contrast

## Accessibility Features

- SVG uses semantic title elements for screen readers
- Clear visual hierarchy with size and color
- Hover states provide additional context
- Touch-friendly node sizing (16px minimum)
- Color coding complemented by icons and labels
- Tooltip content is semantic and descriptive

## Future Enhancements

Potential additions without changing core concept:

1. **Historical tracking** - Show balance over time (weekly sparklines)
2. **Predictions** - AI forecasts tomorrow's likely balance
3. **Comparisons** - "How does my balance compare to healthy ranges?"
4. **Custom goals** - Users set target hours per category
5. **Export** - Save balance snapshots for reflection
6. **Animations on update** - Nodes smoothly transition to new positions when values change

## Summary

The Life Balance Map transforms raw data (hours per category) into an emotionally resonant visual metaphor. It answers the critical question: **"What am I neglecting?"** with elegance and clarity.

The premium minimal design ensures users instantly understand their situation without cognitive load, making it a perfect complement to the immersive cinematic orbit system.

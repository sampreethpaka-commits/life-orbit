# Life Orbit - Premium Wellness Platform

A cinematic, AI-driven wellness OS built with Next.js 16, Framer Motion, Zustand, and Three.js.

## 🌟 Features

### Core Architecture
- **Premium Dark Theme**: Custom CSS with glassmorphism effects and glowing accent colors (#00ff88)
- **Orbital Animations**: Canvas-based animated orbital background with particles
- **State Management**: Zustand for global app state (user, onboarding, theme, metrics)
- **Type Safety**: Full TypeScript support with custom types

### Pages & Flows
1. **Landing Page** (`/`)
   - Animated hero section with orbital background
   - Feature showcase grid
   - CTA sections with button variants

2. **Authentication** (`/signin`, `/signup`)
   - Beautiful form layouts with glass panels
   - Client-side validation
   - Smooth transitions and error handling

3. **Onboarding** (`/onboarding`)
   - 8-step progressive wizard
   - Step progress tracking with animated progress ring
   - Left sidebar navigation with completed step indicators
   - Context-aware form inputs for each step

4. **Dashboard** (`/dashboard`)
   - Animated welcome message with current date
   - 4 key metrics with animated progress rings
   - Recent activity feed with icons and times
   - Quick stats with glowing badges
   - Weekly overview chart with animated bars
   - AI recommendations grid

5. **Analytics** (`/dashboard/analytics`)
   - Advanced metrics visualization
   - Animated bar charts
   - Monthly metrics display with change indicators

6. **Health Metrics** (`/dashboard/health`)
   - Vital signs display (heart rate, temperature, oxygen, blood pressure)
   - Health category tabs (vital signs, body composition, immunity, conditions)
   - Tabbed content with smooth transitions

### Components

**Premium Custom Components**
- `GlassPanel` - Glassmorphism container with optional glow effect
- `AnimatedCard` - Motion-wrapped card with hover animations
- `ProgressRing` - Animated circular progress indicator with SVG
- `GlowingBadge` - Glowing status badge with pulse animation variants
- `OrbitalBackground` - Canvas-rendered animated orbital system
- `OnboardingCard` - Step card with icon animation and completion indicator
- `Sidebar` - Collapsible navigation with smooth width transitions
- `Topbar` - Header with notifications and user profile

### Animations & Effects
- Framer Motion stagger animations
- Canvas-based orbital background system
- Smooth page transitions and scroll reveals
- Floating and pulsing animations
- Glow shadow effects using CSS custom properties

### Theme System
**Color Palette**
- Primary: `#0a0e27` (dark navy)
- Secondary: `#1a1f3a` (lighter navy)
- Accent: `#00ff88` (neon green)
- Text Primary: `#ffffff`
- Text Secondary: `#b0b5c0`
- Border: `#2a2f42`

**Global Styles**
- Custom animations (float, pulse-glow, orbit)
- Glass panel styling with backdrop blur
- Button variants with hover states
- Responsive design with Tailwind

## 🛠️ Tech Stack

- **Framework**: Next.js 16 with App Router
- **UI**: React 19.2 with Framer Motion 12.38
- **State**: Zustand 5.0
- **3D**: Three.js & React Three Fiber (ready for expansion)
- **Styling**: Tailwind CSS v4 with custom CSS variables
- **Animations**: Framer Motion with SVG animations

## 📁 Project Structure

```
/app
  /dashboard
    /analytics - Advanced analytics page
    /health - Health metrics page
    layout.tsx - Dashboard layout with sidebar & topbar
    page.tsx - Main dashboard
  /onboarding - 8-step onboarding wizard
  /signin - Sign in page
  /signup - Sign up page
  page.tsx - Landing page
  layout.tsx - Root layout

/components
  AnimatedCard.tsx
  GlassPanel.tsx
  GlowingBadge.tsx
  OnboardingCard.tsx
  OrbitalBackground.tsx
  ProgressRing.tsx
  Sidebar.tsx
  Topbar.tsx

/hooks
  useAnimations.ts - Animation variants & hooks

/store
  index.ts - Zustand store with app state

/types
  index.ts - TypeScript type definitions

/app
  globals.css - Custom theme & animations
  layout.tsx - Root layout
```

## 🎨 Design System

### Glassmorphism
Uses backdrop-filter blur with semi-transparent backgrounds for depth and premium feel.

### Color System
- 3-5 color palette (primary, secondary, accent, text colors)
- CSS custom properties for theme consistency
- Dark mode optimized

### Typography
- Maximum 2 font families (Geist Sans, Geist Mono)
- Semantic sizing and spacing using Tailwind scale

### Layout
- Mobile-first responsive design
- Flexbox for most layouts
- CSS Grid for complex 2D layouts
- Tailwind spacing scale (no arbitrary values)

## 🚀 Getting Started

```bash
# Install dependencies
pnpm install

# Run dev server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

## 📋 Features for Future Enhancement

- [ ] Real AI integration for health recommendations
- [ ] Database connection for user data persistence
- [ ] Real-time health metrics from wearables
- [ ] Advanced charts with Recharts
- [ ] Dark/Light theme toggle
- [ ] User settings customization
- [ ] Notification system
- [ ] Social sharing features
- [ ] Export health reports
- [ ] Integration with health APIs

## 🎯 Next Steps

1. **Backend Setup**: Connect to Supabase or database of choice
2. **Authentication**: Implement real auth with secure sessions
3. **Data Persistence**: Store onboarding progress and metrics
4. **Wearable Integration**: Connect to Fitbit, Apple Health, etc.
5. **AI Features**: Integrate AI for personalized recommendations
6. **Push Notifications**: Set up notification system

## ✨ Premium Design Elements

- Cinematic orbital background animations
- Glassmorphism cards with blur effects
- Neon glow accents (#00ff88)
- Smooth Framer Motion animations
- Animated progress indicators
- Responsive grid layouts
- Icon-based navigation
- Premium typography with Geist font
- Dark theme optimization
- Micro-interactions on hover/click

---

Built with v0 by Vercel. A premium wellness platform combining cinematic design with functional UI components.

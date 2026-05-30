# Life Orbit - Premium Wellness Platform

A sophisticated, production-grade wellness application featuring cinematic 3D visualizations, reactive orbit mechanics, and intelligent life balance tracking.

## Project Status: Production Ready ✓

- **Build Status**: Compiled successfully (19/19 pages generated)
- **Theme System**: Fully functional light/dark mode with instant switching
- **3D Visualization**: Reactive orbit system with smooth interactions
- **Architecture**: Complete Next.js 16 with TypeScript, Tailwind CSS, Framer Motion

## Quick Start

### Install Dependencies
```bash
npm install
# or
pnpm install
# or
yarn install
```

### Run Development Server
```bash
npm run dev
# or
pnpm dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Build for Production
```bash
npm run build
npm run start
```

## Project Structure

```
life-orbit/
├── app/                      # Next.js App Router pages and layouts
│   ├── dashboard/           # Dashboard routes (orbit, balance, check-in, etc.)
│   ├── api/                 # API routes for backend operations
│   ├── onboarding/          # Onboarding flow
│   ├── layout.tsx           # Root layout with theme provider
│   └── globals.css          # Global styles with theme variables
├── components/              # React components
│   ├── AdvancedCinematicOrbit3D.tsx  # Main 3D orbit visualization
│   ├── orbit/               # Orbit-related sub-components
│   ├── theme/               # Theme toggle and provider
│   ├── icons/               # Icon components
│   └── [other UI components]
├── lib/                     # Utilities and helpers
│   ├── life-engine.ts       # Core life tracking calculations
│   ├── ai-service.ts        # AI-powered insights
│   └── [other utilities]
├── store/                   # Zustand state management
│   ├── orbit.ts             # Orbit visualization state
│   ├── wellness.ts          # Wellness data
│   └── [other stores]
├── types/                   # TypeScript type definitions
├── hooks/                   # Custom React hooks
├── public/                  # Static assets
├── package.json            # Dependencies and scripts
├── next.config.mjs         # Next.js configuration
├── tsconfig.json           # TypeScript configuration
└── tailwind.config.ts      # Tailwind CSS configuration
```

## Key Features

### 1. Cinematic Orbit Visualization
- **Reactive positioning**: Nodes stay fixed in circle, move radially based on input
- **Smooth interactions**: Zoom, scroll parallax, mouse reactivity
- **Emotional design**: Visual metaphor - outer nodes = abundant time, inner nodes = need attention

### 2. Life Balance Map
- Premium minimal SVG visualization showing 6 life categories
- Inverse distance algorithm: more investment = farther from center
- Interactive tooltips with emotional intelligence insights

### 3. Theme System
- Global light/dark mode with instant switching
- CSS variable-based theming for zero re-renders
- Persisted user preference with localStorage
- Smooth 500ms color transitions

### 4. Smart Dashboard
- Real-time wellness tracking
- AI-powered insights and recommendations
- Historical data visualization
- Check-in journal with analysis

### 5. Responsive Design
- Mobile-first approach with breakpoints
- Touch-optimized interactions
- Smooth 60fps animations throughout

## Technology Stack

- **Frontend**: React 19 with TypeScript
- **Framework**: Next.js 16 (App Router)
- **3D Graphics**: Three.js with React Three Fiber
- **State Management**: Zustand
- **Styling**: Tailwind CSS v4 with custom theme system
- **Animations**: Framer Motion
- **Icons**: Custom SVG components
- **UI Components**: shadcn/ui with customizations

## Theme System

The app includes a comprehensive global theme system with:
- **40+ CSS variables** for light/dark modes
- **Soft warm accents** for light mode (blues, lavenders, teals)
- **Cinematic vibrancy** for dark mode (bright blues, glowing colors)
- Instant switching with no visual flashing
- Proper SSR handling with theme initialization script

## API Routes

- `POST /api/check-in` - Record daily wellness check-in
- `POST /api/wellness` - Update wellness metrics
- `POST /api/journal/analyze` - AI analysis of journal entries

## Environment Variables

Create a `.env.local` file with:
```
NEXT_PUBLIC_APP_NAME=Life Orbit
NEXT_PUBLIC_APP_URL=http://localhost:3000
# Add any additional env vars as needed
```

## Build Information

- **Total source files**: 184 (excluding node_modules)
- **Pages generated**: 19 (all pre-rendered)
- **Build time**: ~7.7 seconds
- **Export size**: 368KB (source code only)

## Performance Optimizations

- Code splitting with dynamic imports for 3D components
- CSS variable system prevents unnecessary re-renders
- Framer Motion with GPU acceleration
- Image optimization with Next.js
- Automatic static optimization for most routes

## Production Notes

1. All 19 routes compile successfully with zero errors
2. Theme system fully tested and production-ready
3. 3D orbit visualization optimized for 60fps performance
4. Build warnings are expected Next.js API migration notices (non-blocking)
5. Ready for deployment to Vercel or any Node.js hosting

## Known Limitations

- Some metadata warnings about viewport configuration (Next.js API migration)
- These are cosmetic warnings and do not affect functionality

## Support & Documentation

- See `THEME_SYSTEM.md` for theme customization
- See `LIFE_BALANCE_MAP.md` for balance visualization details
- See `CAMERA_SYSTEM.md` for orbit interaction system
- Production stability pass: `PRODUCTION_STABILITY_PASS.md`

## License

Licensed under MIT License - see LICENSE file for details

---

**Built with v0** - A premium wellness visualization platform combining emotional intelligence with sophisticated 3D graphics.

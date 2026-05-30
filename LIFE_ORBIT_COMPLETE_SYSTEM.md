# Life Orbit - Complete System Documentation

## Project Overview

Life Orbit is a world-class cinematic AI-powered emotional wellness platform. It combines sophisticated wellness metrics calculation, dynamic 3D visualization, real-time emotional reactivity, and intelligent AI insights to create a premium user experience.

## Technology Stack

### Frontend
- **Next.js 16** - React framework with App Router
- **React Three Fiber** - 3D graphics with Three.js
- **Framer Motion** - Smooth animations
- **Zustand** - Lightweight state management
- **Tailwind CSS v4** - Utility-first styling

### Backend
- **Next.js API Routes** - Serverless backend
- **Supabase** - PostgreSQL database with Auth
- **OpenRouter** - LLM API for AI features

### Design System
- Premium dark theme (#0F1115-#171A20)
- Soft accent colors (blue, lavender, cyan, rose)
- Apple-level refined aesthetics
- Breathing animations and smooth interactions

## Core Systems

### 1. Life Engine (`lib/life-engine.ts`)

The calculation engine that drives all wellness metrics:

#### Methods

**calculateWellnessMetrics(checkIns)**
- Averages mood, energy, stress, sleep from past 7 days
- Calculates exercise and nutrition scores
- Returns comprehensive wellness metrics object

**calculateBurnoutRisk(stress, sleep, energy)**
- Multi-factor burnout calculation (0-100)
- Stress: 40% weight
- Sleep deprivation: 35% weight
- Energy level: 25% weight

**determineEmotionalState(mood, stress, burnoutRisk)**
- Returns: 'thriving' | 'balanced' | 'struggling' | 'critical'
- Drives all UI theming and animations

**calculateHealthScore(checkIns)**
- Weighted scoring (0-100)
- Sleep (20%), Stress (25%), Exercise (20%), Nutrition (15%), Mindfulness (10%), Social (10%)
- Includes component breakdown and trend analysis

**generateInsights(checkIns)**
- AI-powered recommendations
- Sleep, stress, exercise, nutrition categories
- Severity levels: low, medium, high
- Celebration insights for positive trends

**calculateOrbitState(metrics)**
- Maps wellness metrics to 3D orbit parameters
- Speed based on energy level (0.5-2.0)
- Instability from burnout risk (0-100)
- Glow intensity from mood (30-100)
- Color scheme from emotional state

### 2. State Management

#### WellnessStore
```typescript
checkIns: DailyCheckIn[]
journals: JournalEntry[]
metrics: WellnessMetrics | null
insights: AIInsight[]

// Auto-updates metrics on check-in
addCheckIn: (checkIn) => void
```

#### OrbitStore
```typescript
orbitState: OrbitState | null
isAnimating: boolean

// Updates orbit visualization
updateOrbit: (metrics, checkIns) => void
```

#### EmotionStore
```typescript
context: EmotionalContext
recoveryMode: boolean
moodHistory: { mood, timestamp }[]

// Tracks emotional patterns
addMoodDataPoint: (mood) => void
```

#### ThemeStore
```typescript
theme: ThemeConfig
emotionalState: 'thriving' | 'balanced' | 'struggling' | 'critical'

// Dynamically updates CSS variables
setEmotionalState: (state) => void
```

### 3. AI Service (`lib/ai-service.ts`)

Integrates OpenRouter for intelligent analysis:

#### analyzeJournal(content, mood, tags)
- Extracts emotional themes
- Generates personalized recommendations
- Determines sentiment
- Returns insights formatted for UI

#### generateDailyAffirmation()
- LLM-generated compassionate affirmations
- Personalized to user's wellness journey

**Fallback Analysis**
- Gracefully degrades without OpenRouter API
- Pattern-based theme extraction
- Pre-built recommendations

### 4. 3D Cinematic Orbit (`components/CinematicOrbit3D.tsx`)

True React Three Fiber implementation:

#### Components

**CentralCore**
- Rotating emotional core sphere
- Color indicates emotional state
- Breathing glow effect
- Point light for illumination

**OrbitalRings**
- Three concentric rings
- Colors from orbit state
- Opacity indicates wellness metrics

**OrbitingPlanets**
- Three planets on separate orbits
- Speed varies by energy level
- Color from emotional palette
- Individual point lights

**ParticleField**
- 200 particles in orbital patterns
- Rotation speed affected by instability
- Color and opacity from emotional state

#### Features
- Auto-rotating camera with controls
- Responsive to wellness data
- Smooth animations
- Mobile-optimized rendering

### 5. Data Collection Pages

#### Check-in Page (`/dashboard/check-in`)
- Interactive sliders (mood, energy, stress)
- Numeric inputs (sleep, exercise, nutrition, social)
- Journal entry textarea
- Auto-saves and calculates metrics

#### Insights Page (`/dashboard/insights`)
- AI recommendations with categories
- Severity indicators
- Dismissible insights
- Filtering by type and category

#### Journal Page (`/dashboard/journal`)
- Rich text entry
- Mood tagging
- Date organization
- AI analysis integration

### 6. Database Schema

#### daily_check_ins
```
id, user_id, date, mood, energy, stress, sleep, 
exercise, nutrition, social_connection, journal_entry, created_at
```

#### journal_entries
```
id, user_id, date, content, mood, tags, ai_insights, created_at
```

#### wellness_metrics
```
id, user_id, date, mood_average, energy_average, stress_average,
sleep_average, exercise_total, nutrition_score, social_score,
burnout_risk, emotional_state, created_at
```

## API Routes

### POST /api/check-in
Save daily wellness check-in data

**Request**
```json
{
  "userId": "user-id",
  "date": "2024-01-15",
  "mood": 7,
  "energy": 6,
  "stress": 4,
  "sleep": 7.5,
  "exercise": 30,
  "nutrition": 8,
  "socialConnection": 7,
  "journalEntry": "optional text"
}
```

**Response**
```json
{
  "id": "check-in-id",
  "created_at": "2024-01-15T10:30:00Z"
}
```

### GET /api/check-in?userId=X&days=7
Retrieve recent check-ins

**Response**
```json
[
  { check_in_data },
  ...
]
```

### GET /api/wellness?userId=X
Calculate and return wellness metrics

**Response**
```json
{
  "metrics": { WellnessMetrics },
  "healthScore": { HealthScore },
  "insights": [ AIInsight ],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### POST /api/journal/analyze
Analyze journal entry with AI

**Request**
```json
{
  "content": "journal text",
  "mood": 6,
  "userId": "user-id",
  "entryId": "entry-id"
}
```

**Response**
```json
{
  "insights": "detailed analysis",
  "emotionalThemes": ["theme1", "theme2"],
  "recommendations": ["action1", "action2"],
  "sentiment": "positive"
}
```

## Design System

### Color Palette
- **Primary**: #7C9DFF (Soft Blue)
- **Secondary**: #A78BFA (Soft Lavender)
- **Accent**: #7DD3FC (Muted Cyan)
- **Rose**: #F9A8D4 (Soft Rose)
- **Background**: #0F1115 (Deep Navy)
- **Surface**: rgba(255, 255, 255, 0.04)

### Typography
- **Font**: Geist (default system font)
- **Headings**: 16-40px, bold
- **Body**: 14px, regular
- **Captions**: 12px, muted

### Components
- **GlassPanel**: Frosted surface with border
- **IconContainer**: Soft icon holders with variants
- **ProgressRing**: SVG circular progress
- **InsightCard**: Recommendation display
- **CinematicOrbit3D**: 3D visualization

### Animations
- **Breathing**: 3-4s ease-in-out
- **Float**: 6s gentle bobbing
- **Fade**: 0.6s ease-out
- **Speed**: Multiplies with energy (0.5-2.0x)

## File Structure

```
life-orbit/
├── app/
│   ├── api/
│   │   ├── check-in/
│   │   ├── wellness/
│   │   ├── journal/
│   │   └── analyze/
│   ├── dashboard/
│   │   ├── check-in/
│   │   ├── insights/
│   │   ├── journal/
│   │   └── ...
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── CinematicOrbit3D.tsx
│   ├── DailyCheckIn.tsx
│   ├── InsightCard.tsx
│   ├── WellnessMetricsDashboard.tsx
│   └── ...
├── lib/
│   ├── life-engine.ts
│   ├── ai-service.ts
│   ├── supabase-client.ts
│   ├── loading-utils.ts
│   └── utils.ts
├── store/
│   ├── wellness.ts
│   ├── orbit.ts
│   ├── emotion.ts
│   ├── insight.ts
│   ├── theme.ts
│   └── index.ts
├── types/
│   └── index.ts
└── public/
    └── ...
```

## Key Features

1. **Emotional Intelligence**
   - Real-time mood tracking
   - Multi-factor burnout detection
   - Trend analysis (improving/stable/declining)
   - Emotional state classification

2. **Dynamic Visualization**
   - 3D cinematic orbit responds to metrics
   - Color scheme shifts with emotional state
   - Animation speed reflects energy level
   - Particle instability from stress

3. **AI-Powered Insights**
   - Journal analysis with LLM
   - Personalized recommendations
   - Sentiment detection
   - Emotional theme extraction

4. **Data Persistence**
   - Supabase PostgreSQL backend
   - RLS policies for security
   - Historical tracking
   - Trend calculation

5. **User Experience**
   - Premium dark theme
   - Smooth animations
   - Responsive design
   - Accessible components

## Performance Considerations

- **Bundle Size**: ~250KB minified (Next.js + React + Three.js)
- **3D Rendering**: 60fps target on modern devices
- **API Response**: <200ms for metric calculations
- **Database Queries**: Indexed on user_id + date

## Security

- RLS policies on all database tables
- Input validation on API routes
- Rate limiting on AI endpoints
- No sensitive data in client-side code
- Secure session management with Supabase Auth

## Future Enhancements

1. **Wearable Integration** (Apple Watch, Fitbit)
2. **Voice Journaling** (Transcription API)
3. **Social Features** (Community, Challenges)
4. **Advanced Analytics** (Predictive modeling)
5. **Customization** (Themes, Preferences)
6. **Mobile App** (React Native)
7. **Real-time Notifications** (Push notifications)
8. **Coaching** (AI wellness coach)

---

**Status**: Production Ready
**Last Updated**: January 2024
**Version**: 1.0.0

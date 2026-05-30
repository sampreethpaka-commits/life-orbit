# Life Orbit - Production Deployment Guide

## Overview

Life Orbit is a cinematic AI-powered emotional wellness platform built with Next.js 16, React Three Fiber, Zustand, and Supabase. This guide covers production deployment, environment configuration, and optimization.

## Architecture

### Core Systems

1. **Life Engine** (`lib/life-engine.ts`)
   - Calculates wellness metrics from daily check-ins
   - Determines emotional state and burnout risk
   - Generates AI-powered insights
   - Controls orbit visualization state

2. **State Management** (Zustand stores)
   - **WellnessStore**: Check-ins, journals, metrics
   - **OrbitStore**: 3D visualization state
   - **EmotionStore**: Emotional context tracking
   - **InsightStore**: AI recommendations
   - **ThemeStore**: Dynamic theming based on emotions

3. **AI Services** (`lib/ai-service.ts`)
   - OpenRouter integration for journal analysis
   - Fallback analysis for graceful degradation
   - Sentiment analysis and emotional theme extraction

4. **Database** (Supabase)
   - Daily check-ins with wellness metrics
   - Journal entries with AI insights
   - Wellness metrics aggregation
   - User data with RLS policies

5. **3D Visualization** (`components/CinematicOrbit3D.tsx`)
   - Central emotional core sphere
   - Three orbital rings with planets
   - Particle field effects
   - Dynamic color/speed based on wellness state

## Environment Variables

### Required for Production

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# AI Service (OpenRouter)
OPENROUTER_API_KEY=your_openrouter_key

# Optional: Vercel Analytics
NEXT_PUBLIC_VERCEL_ANALYTICS_ID=your_analytics_id
```

### Development

```env
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
OPENROUTER_API_KEY=optional_for_development
```

## Database Setup (Supabase)

### Create Tables

```sql
-- Daily check-ins
CREATE TABLE daily_check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL,
  mood integer NOT NULL CHECK (mood >= 1 AND mood <= 10),
  energy integer NOT NULL,
  stress integer NOT NULL,
  sleep numeric NOT NULL,
  exercise integer NOT NULL,
  nutrition integer NOT NULL,
  social_connection integer NOT NULL,
  journal_entry text,
  created_at timestamp DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Journal entries
CREATE TABLE journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL,
  content text NOT NULL,
  mood integer NOT NULL,
  tags text[] DEFAULT '{}',
  ai_insights jsonb,
  created_at timestamp DEFAULT now()
);

-- Wellness metrics aggregates
CREATE TABLE wellness_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL,
  mood_average numeric NOT NULL,
  energy_average numeric NOT NULL,
  stress_average numeric NOT NULL,
  sleep_average numeric NOT NULL,
  exercise_total integer NOT NULL,
  nutrition_score numeric NOT NULL,
  social_score numeric NOT NULL,
  burnout_risk numeric NOT NULL,
  emotional_state text NOT NULL,
  created_at timestamp DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE daily_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can read own check-ins"
  ON daily_check_ins FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own check-ins"
  ON daily_check_ins FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own check-ins"
  ON daily_check_ins FOR UPDATE
  USING (auth.uid() = user_id);
```

## Deployment to Vercel

### 1. Prepare Repository

```bash
git add .
git commit -m "Production release: Life Orbit v1.0"
git push origin main
```

### 2. Configure Vercel Project

1. Connect GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Configure build settings:
   - Framework: Next.js
   - Node version: 18+
   - Build command: `pnpm build`

### 3. Deploy

```bash
vercel --prod
```

## Performance Optimization

### Bundle Size

- Lazy load 3D orbit visualization
- Code split pages with dynamic imports
- Tree-shake unused dependencies

### Database

- Add indexes on frequently queried columns:
  ```sql
  CREATE INDEX idx_daily_check_ins_user_date ON daily_check_ins(user_id, date DESC);
  CREATE INDEX idx_journal_entries_user_date ON journal_entries(user_id, date DESC);
  ```
- Implement pagination for check-in history
- Cache computed metrics

### API Routes

- Implement request debouncing/throttling
- Cache API responses with SWR
- Use compression middleware

### 3D Rendering

- LOD (Level of Detail) for particle systems
- Limit orbit controls on mobile
- Use canvas rendering offscreen when possible

## Monitoring

### Error Tracking

Consider adding Sentry for error tracking:

```bash
pnpm add @sentry/nextjs
```

### Analytics

Track key metrics:
- Daily check-in completion rate
- Wellness metric trends
- Emotional state distribution
- API response times

## Security Considerations

1. **API Routes**: Validate all inputs, rate limit endpoints
2. **Database**: Enable RLS, use prepared statements
3. **Authentication**: Implement proper session management
4. **Data Privacy**: Encrypt sensitive data at rest and in transit
5. **CORS**: Restrict to trusted domains

## Maintenance

### Regular Tasks

- Monitor database growth and optimize queries
- Update dependencies monthly
- Review and respond to error logs
- Analyze user engagement metrics
- Backup database regularly

### Scaling

- Use Supabase's auto-scaling features
- Implement CDN for static assets
- Consider edge functions for API routes
- Monitor API rate limits

## Troubleshooting

### Common Issues

1. **3D visualization not rendering**
   - Check WebGL support
   - Verify Three.js version compatibility

2. **API 500 errors**
   - Check Supabase connection
   - Verify environment variables
   - Check database RLS policies

3. **Slow metrics calculation**
   - Implement caching
   - Optimize database queries
   - Consider background jobs for aggregation

## Support and Resources

- [Next.js Docs](https://nextjs.org)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber)
- [Supabase Docs](https://supabase.com/docs)
- [OpenRouter API](https://openrouter.ai)

---

For issues or feature requests, create an issue in the repository.

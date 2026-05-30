import { NextRequest, NextResponse } from 'next/server';
import { AIService } from '@/lib/ai-service';
import { getSupabaseUserClient } from '@/lib/supabase-client';
import { LifeEngine } from '@/lib/life-engine';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
    }

    const token = request.cookies.get('sb-access-token')?.value || '';
    if (!token) {
      console.log('[Insights API Route] GET: No access token found, returning null');
      return NextResponse.json(null);
    }
    const userClient = getSupabaseUserClient(token);

    console.log(`[Insights API Route] Fetching insights for user: ${userId}`);
    const { data, error } = await userClient
      .from('ai_insights')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116' || error.code === '42501') { // Ignore "no rows" and "permission denied" error
        console.log(`[Insights API Route] GET: Database returned error code ${error.code}, returning null`);
        return NextResponse.json(null);
      }
      throw error;
    }

    if (!data) {
      return NextResponse.json(null);
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to fetch AI insights:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, checkIns } = body;

    if (!userId || !checkIns || !Array.isArray(checkIns)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    if (checkIns.length === 0) {
      return NextResponse.json({ error: 'Complete your first reflection to unlock AI insights.' }, { status: 400 });
    }

    const token = request.cookies.get('sb-access-token')?.value || '';
    if (!token) {
      console.log('[Insights API Route] POST: No access token found, returning unauthorized 401');
      return NextResponse.json({ error: 'Unauthorized: Missing token' }, { status: 401 });
    }
    const userClient = getSupabaseUserClient(token);

    console.log(`[Insights API Route] Generating insights for user: ${userId}`);
    console.log(`[Insights API Route] Incoming metrics data count: ${checkIns.length}`);

    // Sort checkins by date descending
    const sortedCheckIns = [...checkIns].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Calculate orbit metrics based on recent check-ins
    const metrics = LifeEngine.calculateWellnessMetrics(sortedCheckIns);
    
    // Fetch onboarding profile from Supabase if available
    console.log(`[Insights API Route] Querying onboarding table for user: ${userId}`);
    const { data: onboarding, error: onboardingError } = await userClient
      .from('onboarding')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (onboardingError && onboardingError.code !== 'PGRST116') {
      console.warn('[Insights API Route] Failed to fetch onboarding data:', onboardingError.message);
    }

    // Fetch recent journal entries from Supabase
    console.log(`[Insights API Route] Querying journal entries for user: ${userId}`);
    const { data: journals, error: journalsError } = await userClient
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (journalsError) {
      console.warn('[Insights API Route] Failed to fetch journal entries:', journalsError.message);
    }

    // Generate AI Insights via Gemini
    console.log(`[Insights API Route] Invoking AIService.generateComprehensiveInsights...`);
    const insights = await AIService.generateComprehensiveInsights({
      recentCheckIns: sortedCheckIns,
      orbitMetrics: metrics,
      onboardingProfile: onboarding,
      journalEntries: journals || [],
    });

    console.log(`[Insights API Route] Successfully generated insights:`, insights);

    // Save to Database
    console.log(`[Insights API Route] Persisting insights to DB...`);
    const { data, error } = await userClient
      .from('ai_insights')
      .insert({
        user_id: userId,
        summary: insights.summary,
        recommendations: insights.recommendations,
        behavioral_trends: insights.behavioralTrends,
        balance_analysis: insights.balanceAnalysis,
        emotional_state: insights.emotionalState,
      })
      .select()
      .single();

    if (error) {
      console.warn('[Insights API Route] Failed to save AI insights to database, returning generated data anyway:', error);
      return NextResponse.json(insights);
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('[Insights API Route] Failed to generate AI insights:', error);
    const isQuota = error?.message === 'Gemini API quota exceeded.';
    const status = isQuota ? 429 : 500;
    // Return actual error message so the client can render it
    return NextResponse.json({ 
      error: error?.message || 'Internal Server Error',
      details: error?.stack || ''
    }, { status });
  }
}

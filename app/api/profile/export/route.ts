import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (!isSupabaseConfigured) {
      // Mock export if Supabase is not configured
      return NextResponse.json({
        export_timestamp: new Date().toISOString(),
        user_id: userId,
        profiles: { id: userId, email: 'user@example.com', full_name: 'Explorer', timezone: 'UTC' },
        onboarding: null,
        checkins: [],
        journal_entries: [],
        ai_insights: [],
        orbit_memory: [],
        reflection_sessions: [],
        user_preferences: { theme: 'light', orbit_speed: 'Normal' },
      });
    }

    const token = request.cookies.get('sb-access-token')?.value || '';
    const userClient = getSupabaseUserClient(token);

    // Fetch all user-scoped data in parallel
    const [
      profileRes,
      onboardingRes,
      checkinsRes,
      journalRes,
      aiInsightsRes,
      orbitMemoryRes,
      reflectionSessionsRes,
      prefsRes,
    ] = await Promise.all([
      userClient.from('profiles').select('*').eq('id', userId).maybeSingle(),
      userClient.from('onboarding').select('*').eq('user_id', userId).maybeSingle(),
      userClient.from('checkins').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('journal_entries').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('ai_insights').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('orbit_memory').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('reflection_sessions').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
      userClient.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const exportData = {
      export_timestamp: new Date().toISOString(),
      user_id: userId,
      profiles: profileRes.data || null,
      onboarding: onboardingRes.data || null,
      checkins: checkinsRes.data || [],
      journal_entries: journalRes.data || [],
      ai_insights: aiInsightsRes.data || [],
      orbit_memory: orbitMemoryRes.data || [],
      reflection_sessions: reflectionSessionsRes.data || [],
      user_preferences: prefsRes.data || null,
    };

    return NextResponse.json(exportData);
  } catch (error: any) {
    console.error('[Export API] Error gathering user data:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';
import { LifeEngine } from '@/lib/life-engine';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      // 1. Fetch check-ins from the 'checkins' table
      const { data: checkIns, error: checkInError } = await userClient
        .from('checkins')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (checkInError) {
        console.error('Failed to query checkins:', checkInError);
        return NextResponse.json({ error: 'Database check-in fetch error' }, { status: 500 });
      }

      // If no checkins exist, return an empty/uninitialized state to respect empty onboarding states
      if (!checkIns || checkIns.length === 0) {
        return NextResponse.json({
          metrics: null,
          healthScore: null,
          insights: [],
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Convert database format to application format
      const formattedCheckIns = checkIns.map((c: any) => ({
        id: c.id,
        userId: c.user_id,
        date: new Date(c.created_at),
        mood: c.mood,
        energy: c.energy,
        stress: c.stress,
        sleep: Number(c.sleep_hours),
        exercise: c.exercise,
        nutrition: 7, // Baseline default placeholder for non-tracked values
        socialConnection: c.social,
        workHours: Number(c.work_hours || 0),
        familyTime: Number(c.family_time || 0),
        friendsTime: Number(c.friends_time || 0),
        hobbyTime: Number(c.hobby_time || 0),
        timestamp: new Date(c.created_at || Date.now()),
      }));

      // 3. Calculate metrics using the Life Engine
      const metrics = LifeEngine.calculateWellnessMetrics(formattedCheckIns);
      const healthScore = LifeEngine.calculateHealthScore(formattedCheckIns);

      // 4. Fetch insights from the database
      const { data: dbInsights } = await userClient
        .from('insights')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      const formattedInsights = (dbInsights || []).map((ins: any) => ({
        id: ins.id,
        userId: ins.user_id,
        type: ins.type,
        category: 'mental' as any,
        title: ins.type.toUpperCase(),
        content: ins.message,
        actionItem: '',
        severity: ins.severity,
        timestamp: new Date(ins.created_at),
      }));

      return NextResponse.json({
        metrics,
        healthScore,
        insights: formattedInsights,
        timestamp: new Date().toISOString(),
      });
    } else {
      // Offline mode returns empty state as well
      return NextResponse.json({
        metrics: null,
        healthScore: null,
        insights: [],
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('Wellness GET API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

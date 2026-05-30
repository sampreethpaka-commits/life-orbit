import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      const { data, error } = await userClient
        .from('orbit_metrics')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Database query orbit_metrics error:', error);
        return NextResponse.json({ error: 'Failed to query orbit metrics' }, { status: 500 });
      }

      return NextResponse.json(data || null);
    } else {
      return NextResponse.json(null);
    }
  } catch (error: any) {
    console.error('Orbit metrics API GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, workScore, familyScore, sleepScore, mentalScore, exerciseScore, socialScore, balanceScore } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      const { data, error } = await userClient
        .from('orbit_metrics')
        .upsert({
          user_id: userId,
          work_score: workScore || 50,
          family_score: familyScore || 50,
          sleep_score: sleepScore || 50,
          mental_score: mentalScore || 50,
          exercise_score: exerciseScore || 50,
          social_score: socialScore || 50,
          balance_score: balanceScore || 50,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) {
        console.error('Database orbit_metrics upsert error:', error);
        return NextResponse.json({ error: 'Failed to save orbit metrics' }, { status: 500 });
      }
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json({ success: true, simulated: true });
    }
  } catch (error: any) {
    console.error('Orbit metrics API POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

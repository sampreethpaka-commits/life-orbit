import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (!isSupabaseConfigured) {
      return NextResponse.json({ success: true, simulated: true });
    }

    const token = request.cookies.get('sb-access-token')?.value || '';
    const userClient = getSupabaseUserClient(token);

    // Delete all wellness data for the user in parallel
    const deletePromises = [
      userClient.from('checkins').delete().eq('user_id', userId),
      userClient.from('journal_entries').delete().eq('user_id', userId),
      userClient.from('ai_insights').delete().eq('user_id', userId),
      userClient.from('orbit_memory').delete().eq('user_id', userId),
      userClient.from('reflection_sessions').delete().eq('user_id', userId),
      userClient.from('onboarding').delete().eq('user_id', userId),
      userClient.from('orbit_metrics').delete().eq('user_id', userId),
      userClient.from('notifications').delete().eq('user_id', userId),
      userClient.from('insights').delete().eq('user_id', userId),
    ];

    await Promise.all(deletePromises);

    // Reset onboarding_completed flag on profiles
    const { error: profileError } = await userClient
      .from('profiles')
      .update({ onboarding_completed: false })
      .eq('id', userId);

    if (profileError) {
      console.error('[Reset API] Failed to update profile onboarding_completed:', profileError);
      return NextResponse.json({ error: 'Failed to reset profile state' }, { status: 500 });
    }

    console.log('[Reset API] Successfully reset user data for userId:', userId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Reset API] Unexpected error resetting user data:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

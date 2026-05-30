import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseUserClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('sb-access-token')?.value || '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { userId, checkinId, content, mood } = body;

    if (!userId || !content || mood === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const userClient = getSupabaseUserClient(token);
    
    console.log(`[API Journal] Creating journal entry for user: ${userId}, checkin: ${checkinId}`);

    const { data, error } = await userClient
      .from('journal_entries')
      .insert({
        user_id: userId,
        checkin_id: checkinId,
        content: content,
        mood: mood,
      })
      .select()
      .single();

    if (error) {
      console.error('[API Journal] Supabase insert error:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[API Journal] Request processing error:', error);
    return NextResponse.json({ error: error.message || 'Failed to save journal reflection' }, { status: 500 });
  }
}

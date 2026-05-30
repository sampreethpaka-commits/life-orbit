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
        .from('insights')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Database query insights error:', error);
        return NextResponse.json({ error: 'Failed to fetch insights' }, { status: 500 });
      }

      return NextResponse.json(data);
    } else {
      return NextResponse.json([]);
    }
  } catch (error: any) {
    console.error('Insights API GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, type, message, severity } = body;

    if (!userId || !message) {
      return NextResponse.json({ error: 'userId and message are required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      const { data, error } = await userClient
        .from('insights')
        .insert({
          user_id: userId,
          type: type || 'recommendation',
          message,
          severity: severity || 'medium',
        })
        .select()
        .single();

      if (error) {
        console.error('Database insert insight error:', error);
        return NextResponse.json({ error: 'Failed to insert insight' }, { status: 500 });
      }
      return NextResponse.json(data, { status: 201 });
    } else {
      return NextResponse.json({ success: true, simulated: true });
    }
  } catch (error: any) {
    console.error('Insights API POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

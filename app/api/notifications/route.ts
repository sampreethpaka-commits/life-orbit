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
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Database query notifications error:', error);
        return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
      }

      return NextResponse.json(data);
    } else {
      return NextResponse.json([]);
    }
  } catch (error: any) {
    console.error('Notifications API GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id');
    const readAll = request.nextUrl.searchParams.get('readAll') === 'true';
    const userId = request.nextUrl.searchParams.get('userId');

    if (!isSupabaseConfigured) {
      return NextResponse.json({ success: true, simulated: true });
    }

    const token = request.cookies.get('sb-access-token')?.value || '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userClient = getSupabaseUserClient(token);
    const { data: { user } } = await userClient.auth.getUser(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const finalUserId = user.id || userId;
    if (!finalUserId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    let query;
    if (readAll) {
      query = userClient
        .from('notifications')
        .update({ read: true })
        .eq('user_id', finalUserId)
        .eq('read', false);
    } else {
      if (!id) {
        return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
      }
      query = userClient
        .from('notifications')
        .update({ read: true })
        .eq('user_id', finalUserId)
        .eq('id', id);
    }

    const { data, error } = await query.select();

    if (error) {
      console.error('Database notifications update error:', error);
      return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Notifications API PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    const token = request.cookies.get('sb-access-token')?.value || '';
    
    // Log user session context
    console.log('[Memory GET Debug] User Session Check:', {
      userId,
      hasToken: !!token,
      isSupabaseConfigured
    });

    if (!userId) {
      console.log('[Memory GET Debug] Returning 400: userId is required');
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const userClient = getSupabaseUserClient(token);

      console.log('[Memory GET Debug] Executing Supabase query for orbit_memory...');
      const { data, error } = await userClient
        .from('orbit_memory')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        // Log detailed Supabase error object
        console.error('[Memory GET Debug] Supabase query orbit_memory error object:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        
        // Return safe empty state instead of failing with 500
        console.log('[Memory GET Debug] API status: 200 OK (Safe empty state fallback due to DB error)');
        return NextResponse.json([]);
      }

      console.log('[Memory GET Debug] Query Success:', {
        count: data?.length || 0,
        firstRecord: data && data.length > 0 ? { id: data[0].id, created_at: data[0].created_at } : null
      });

      console.log('[Memory GET Debug] API status: 200 OK');
      return NextResponse.json(data || []);
    } else {
      console.log('[Memory GET Debug] Supabase not configured. API status: 200 OK (Returning empty array)');
      return NextResponse.json([]);
    }
  } catch (error: any) {
    console.error('[Memory GET Debug] Orbit Memory API GET error (Unexpected Exception):', error);
    console.log('[Memory GET Debug] API status: 500 Internal Server Error (Fallback safe empty array returned to prevent client crash)');
    return NextResponse.json([], { status: 200 }); // Keep frontend safe by returning 200 with []
  }
}

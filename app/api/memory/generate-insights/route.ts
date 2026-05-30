import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';
import { AIService } from '@/lib/ai-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { userId } = body;
    const token = request.cookies.get('sb-access-token')?.value || '';

    // Log user session context
    console.log('[Memory Insights POST Debug] User Session Check:', {
      userId,
      hasToken: !!token,
      isSupabaseConfigured
    });

    if (!userId) {
      console.log('[Memory Insights POST Debug] Returning 400: userId is required');
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    let memoryData: any[] = [];

    if (isSupabaseConfigured) {
      const userClient = getSupabaseUserClient(token);

      console.log('[Memory Insights POST Debug] Fetching memory history from Supabase...');
      const { data, error } = await userClient
        .from('orbit_memory')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) {
        // Log detailed Supabase error object
        console.error('[Memory Insights POST Debug] Supabase query orbit_memory error object:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        // We will proceed with memoryData = [] (empty safe state)
        console.log('[Memory Insights POST Debug] Query failed. Falling back to empty memoryData list.');
        memoryData = [];
      } else {
        memoryData = data || [];
        console.log('[Memory Insights POST Debug] Fetch successful, count =', memoryData.length);
      }
    } else {
      console.log('[Memory Insights POST Debug] Supabase not configured. Proceeding with empty memoryData.');
      memoryData = [];
    }

    // Generate insights using AIService
    console.log('[Memory Insights POST Debug] Requesting insights from AIService...');
    const insights = await AIService.generateMemoryInsights(memoryData);
    console.log('[Memory Insights POST Debug] Insights generated. API status: 200 OK');
    return NextResponse.json(insights);
  } catch (error: any) {
    console.error('[Memory Insights POST Debug] Orbit Memory Insights API POST error (Unexpected Exception):', error);
    // Proceed with fallback insights to keep page stable
    const fallbackInsights = await AIService.generateMemoryInsights([]);
    console.log('[Memory Insights POST Debug] API status: 200 OK (Unexpected error fallback insights returned)');
    return NextResponse.json(fallbackInsights);
  }
}

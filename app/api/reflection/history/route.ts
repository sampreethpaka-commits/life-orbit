import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';
import { AIService } from '@/lib/ai-service';

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    let memoryData: any[] = [];
    let initialGreeting = "Welcome to your reflection space. How are you feeling today?";

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      // 1. Fetch latest reflection session
      try {
        const { data: session, error: sessionError } = await userClient
          .from('reflection_sessions')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (sessionError) {
          // Check if relation does not exist
          if (sessionError.code === '42P01' || String(sessionError.message).includes('relation')) {
            console.warn('[Reflection History] reflection_sessions table does not exist yet. Running in fallback mode.');
          } else {
            console.error('[Reflection History] Error fetching session:', sessionError);
          }
        } else if (session) {
          return NextResponse.json(session);
        }
      } catch (err) {
        console.error('[Reflection History] Supabase query caught error:', err);
      }

      // 2. Fetch history memory snapshots to construct context-aware opening
      try {
        const { data } = await userClient
          .from('orbit_memory')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10);
        memoryData = data || [];
      } catch (err) {
        console.error('[Reflection History] Failed to fetch orbit memory data:', err);
      }

      // Generate the context-aware opening message
      const opening = await AIService.generateReflectionOpening(memoryData);

      const newSession = {
        user_id: userId,
        conversation_history: [
          {
            role: 'assistant',
            content: opening.validation,
            created_at: new Date().toISOString()
          },
          {
            role: 'assistant',
            content: opening.question,
            created_at: new Date().toISOString()
          }
        ],
        ai_context_snapshot: {
          initialized_at: new Date().toISOString(),
          record_count: memoryData.length
        },
        emotional_tags: memoryData.slice(0, 3).map(m => {
          if (m.stress_level >= 7) return 'high-stress';
          if (m.sleep_hours < 6) return 'low-sleep';
          if (m.work_hours > 8) return 'high-work';
          return 'stable';
        }).filter(Boolean)
      };

      // 3. Try to save the new session to database
      try {
        const { data: insertedSession, error: insertError } = await userClient
          .from('reflection_sessions')
          .insert(newSession)
          .select()
          .single();

        if (!insertError && insertedSession) {
          return NextResponse.json(insertedSession);
        }
        
        console.error('[Reflection History] Failed to insert new session in Supabase:', insertError);
      } catch (err) {
        console.error('[Reflection History] Caught error inserting session:', err);
      }
      
      // Fallback: Return memory-only session representation
      return NextResponse.json({
        id: 'fallback-session-id',
        user_id: userId,
        conversation_history: newSession.conversation_history,
        ai_context_snapshot: newSession.ai_context_snapshot,
        emotional_tags: newSession.emotional_tags,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    } else {
      // Supabase not configured: Return mock session representation
      return NextResponse.json({
        id: 'mock-session-id',
        user_id: userId,
        conversation_history: [
          {
            role: 'assistant',
            content: "Welcome to Reflection Space. Let's take a quiet moment together to pause and check in.",
            created_at: new Date().toISOString()
          },
          {
            role: 'assistant',
            content: "What feels most present for you right now?",
            created_at: new Date().toISOString()
          }
        ],
        ai_context_snapshot: {},
        emotional_tags: ['mock-demo'],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

  } catch (error: any) {
    console.error('[Reflection History API GET error]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

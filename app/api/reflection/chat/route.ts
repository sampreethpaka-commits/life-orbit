import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';
import { AIService } from '@/lib/ai-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, message, history = [], sessionId } = body;

    if (!userId || !message) {
      return NextResponse.json({ error: 'userId and message are required' }, { status: 400 });
    }

    let memoryData: any[] = [];

    // 1. Fetch Orbit Memory data for AI context
    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      try {
        const { data } = await userClient
          .from('orbit_memory')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10);
        memoryData = data || [];
      } catch (err) {
        console.error('[Reflection Chat] Failed to fetch orbit memory data:', err);
      }
    }

    // 2. Generate the AI response using AIService
    const userMsgObj = { role: 'user', content: message, created_at: new Date().toISOString() };
    const conversationSoFar = [...history, userMsgObj];
    
    let aiResult: { validation: string; question: string };
    try {
      aiResult = await AIService.generateReflectionResponse(memoryData, conversationSoFar, message);
    } catch (e: any) {
      console.error('[Reflection Chat] AI service failed:', e);
      aiResult = {
        validation: "I hear you, and that sounds like a lot to hold.",
        question: "What is one small step you feel you could take today to help find your balance?"
      };
    }

    const valMsgObj = { role: 'assistant', content: aiResult.validation, created_at: new Date().toISOString() };
    const qMsgObj = { role: 'assistant', content: aiResult.question, created_at: new Date().toISOString() };
    const updatedHistory = [...conversationSoFar, valMsgObj, qMsgObj];

    // 3. Save to database if configured and table exists
    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      try {
        if (sessionId && sessionId !== 'fallback-session-id' && sessionId !== 'mock-session-id') {
          // Update existing session
          const { error: updateError } = await userClient
            .from('reflection_sessions')
            .update({
              conversation_history: updatedHistory,
              updated_at: new Date().toISOString()
            })
            .eq('id', sessionId);

          if (updateError) {
            console.error('[Reflection Chat] Failed to update session in Supabase:', updateError);
          }
        } else {
          // Query latest active session ID for user to update if not provided
          const { data: activeSession } = await userClient
            .from('reflection_sessions')
            .select('id')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (activeSession && activeSession.id) {
            await userClient
              .from('reflection_sessions')
              .update({
                conversation_history: updatedHistory,
                updated_at: new Date().toISOString()
              })
              .eq('id', activeSession.id);
          }
        }
      } catch (err) {
        console.error('[Reflection Chat] Error writing conversation history to database:', err);
      }
    }

    // Return the response and the complete updated history
    return NextResponse.json({
      validation: aiResult.validation,
      question: aiResult.question,
      history: updatedHistory
    });

  } catch (error: any) {
    console.error('[Reflection Chat API POST error]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

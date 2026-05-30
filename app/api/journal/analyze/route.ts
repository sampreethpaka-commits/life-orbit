import { NextRequest, NextResponse } from 'next/server';
import { AIService } from '@/lib/ai-service';
import { supabase, getSupabaseUserClient } from '@/lib/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, mood, userId, entryId } = body;

    if (!content || mood === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Analyze journal using AI
    const analysis = await AIService.analyzeJournal({
      content,
      mood,
    });

    // Save analysis to database if database is available
    if (userId && entryId) {
      try {
        const token = request.cookies.get('sb-access-token')?.value || '';
        const userClient = getSupabaseUserClient(token);

        await userClient
          .from('journal_entries')
          .update({
            ai_insights: JSON.stringify(analysis),
          })
          .eq('id', entryId)
          .eq('user_id', userId);
      } catch (error) {
        console.warn('Could not save AI insights to database:', error);
      }
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Journal analysis error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze journal' },
      { status: 500 }
    );
  }
}

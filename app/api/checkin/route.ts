import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';
import { DailyCheckIn } from '@/types';
import { LifeEngine } from '@/lib/life-engine';
import { AIRecommendationEngine } from '@/lib/ai-recommendation-engine';

export async function POST(request: NextRequest) {
  try {
    const body: DailyCheckIn = await request.json();

    if (!body.userId || body.mood === undefined || body.sleep === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const sanitizedBody = LifeEngine.sanitizeCheckIn(body);

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      // 1. Insert into checkins table
      const { data: checkInData, error: checkInError } = await userClient
        .from('checkins')
        .insert({
          user_id: sanitizedBody.userId,
          mood: sanitizedBody.mood,
          energy: sanitizedBody.energy,
          stress: sanitizedBody.stress,
          sleep_hours: sanitizedBody.sleep,
          exercise: sanitizedBody.exercise,
          social: sanitizedBody.socialConnection,
          work_hours: sanitizedBody.workHours || 0.0,
          family_time: sanitizedBody.familyTime || 0.0,
          friends_time: sanitizedBody.friendsTime || 0.0,
          hobby_time: sanitizedBody.hobbyTime || 0.0,
        })
        .select()
        .single();

      if (checkInError) {
        console.error('Database error in checkins insert:', checkInError);
        return NextResponse.json({ error: 'Failed to save check-in' }, { status: 500 });
      }

      // 2. Fetch last 7 check-ins to run computations
      const { data: recentCheckInsRaw, error: queryError } = await userClient
        .from('checkins')
        .select('*')
        .eq('user_id', sanitizedBody.userId)
        .order('created_at', { ascending: false })
        .limit(7);

      if (queryError || !recentCheckInsRaw) {
        console.error('Failed to query checkins for metrics:', queryError);
      } else {
        // Map checkins to format expected by LifeEngine
        const formattedCheckIns: DailyCheckIn[] = recentCheckInsRaw.map(c => ({
          id: c.id,
          userId: c.user_id,
          date: new Date(c.created_at),
          timestamp: new Date(c.created_at),
          mood: c.mood,
          energy: c.energy,
          stress: c.stress,
          sleep: Number(c.sleep_hours),
          exercise: c.exercise,
          nutrition: 7, // Baseline
          socialConnection: c.social,
          workHours: Number(c.work_hours || 0),
          familyTime: Number(c.family_time || 0),
          friendsTime: Number(c.friends_time || 0),
          hobbyTime: Number(c.hobby_time || 0),
        }));

        const metrics = LifeEngine.calculateWellnessMetrics(formattedCheckIns);
        const orbitBodies = LifeEngine.calculateOrbitBodies(metrics, formattedCheckIns);
        const overallScore = LifeEngine.calculateLifeBalanceScore(orbitBodies);

        // 3. Upsert to orbit_metrics
        const workScore = orbitBodies.find(b => b.category === 'work')?.currentValue || 50;
        const sleepScore = orbitBodies.find(b => b.category === 'sleep')?.currentValue || 50;
        const mentalScore = orbitBodies.find(b => b.category === 'mental')?.currentValue || 50;
        const exerciseScore = orbitBodies.find(b => b.category === 'exercise')?.currentValue || 50;
        const familyScore = orbitBodies.find(b => b.category === 'family')?.currentValue || 50;
        const socialScore = orbitBodies.find(b => b.category === 'friends')?.currentValue || 50;

        const { error: metricsError } = await userClient
          .from('orbit_metrics')
          .upsert({
            user_id: sanitizedBody.userId,
            work_score: workScore,
            family_score: familyScore,
            sleep_score: sleepScore,
            mental_score: mentalScore,
            exercise_score: exerciseScore,
            social_score: socialScore,
            balance_score: overallScore,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });

        if (metricsError) {
          console.error('Failed to update orbit_metrics table:', metricsError);
        }

        // 3.5 Upsert into orbit_memory
        const todayStart = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setUTCHours(23, 59, 59, 999);

        const generateEmotionalSummary = (moodVal: number, stressVal: number, energyVal: number) => {
          const moodDesc = moodVal >= 8 ? 'uplifted' : moodVal >= 6 ? 'pleasant' : moodVal >= 4 ? 'neutral' : 'heavy';
          const stressDesc = stressVal >= 8 ? 'highly stressed' : stressVal >= 5 ? 'moderately active' : 'calm and at peace';
          const energyDesc = energyVal >= 8 ? 'energized' : energyVal >= 5 ? 'stable' : 'tired';
          return `You felt ${moodDesc} with a ${stressDesc} state and ${energyDesc} physical energy.`;
        };

        const emotionalSummaryStr = generateEmotionalSummary(
          sanitizedBody.mood,
          sanitizedBody.stress,
          sanitizedBody.energy
        );

        const orbitStateJson = {
          orbitBodies,
          overallScore,
          syncIndex: LifeEngine.calculateSyncIndex(orbitBodies)
        };

        try {
          const { data: existingMemory, error: existingMemoryError } = await userClient
            .from('orbit_memory')
            .select('id')
            .eq('user_id', sanitizedBody.userId)
            .gte('created_at', todayStart.toISOString())
            .lte('created_at', todayEnd.toISOString())
            .maybeSingle();

          if (existingMemoryError) {
            console.error('Failed to query existing orbit memory:', existingMemoryError);
          }

          const memoryPayload = {
            user_id: sanitizedBody.userId,
            mood: sanitizedBody.mood,
            stress_level: sanitizedBody.stress,
            energy_level: sanitizedBody.energy,
            sleep_hours: sanitizedBody.sleep,
            work_hours: sanitizedBody.workHours || 0.0,
            social_hours: (sanitizedBody.familyTime || 0.0) + (sanitizedBody.friendsTime || 0.0),
            emotional_summary: emotionalSummaryStr,
            orbit_state_json: orbitStateJson,
            created_at: new Date().toISOString()
          };

          if (existingMemory && existingMemory.id) {
            const { error: memoryUpdateError } = await userClient
              .from('orbit_memory')
              .update(memoryPayload)
              .eq('id', existingMemory.id);
            
            if (memoryUpdateError) {
              console.error('Failed to update orbit_memory:', memoryUpdateError);
            }
          } else {
            const { error: memoryInsertError } = await userClient
              .from('orbit_memory')
              .insert(memoryPayload);

            if (memoryInsertError) {
              console.error('Failed to insert orbit_memory:', memoryInsertError);
            }
          }
        } catch (memErr) {
          console.error('Unexpected error during orbit_memory save:', memErr);
        }

        // 4. Generate AI recommendations

        const recommendations = AIRecommendationEngine.generateRecommendations(metrics, orbitBodies);

        // Clear previous recommendations first
        await userClient
          .from('insights')
          .delete()
          .eq('user_id', sanitizedBody.userId);

        if (recommendations.length > 0) {
          const insertPayload = recommendations.map(rec => ({
            user_id: sanitizedBody.userId,
            type: rec.type,
            message: `${rec.title}: ${rec.content}`,
            severity: rec.severity,
          }));

          const { error: insightError } = await userClient
            .from('insights')
            .insert(insertPayload);
          
          if (insightError) {
            console.error('Failed to save AI recommendations:', insightError);
          }
        }

        // 5. Generate notifications for high stress or sleep deficits
        const notificationPayloads = [];

        if (sanitizedBody.stress > 7) {
          notificationPayloads.push({
            user_id: sanitizedBody.userId,
            title: 'High Stress Alert',
            message: `Stress spike detected at ${sanitizedBody.stress}/10. Stabilize your orbit with focus exercises.`,
            read: false,
          });
        }
        if (sanitizedBody.sleep < 6.0) {
          notificationPayloads.push({
            user_id: sanitizedBody.userId,
            title: 'Sleep Deficit Warning',
            message: `Logging ${sanitizedBody.sleep} hrs of sleep is below target. Prioritize recovery tonight.`,
            read: false,
          });
        }

        if (notificationPayloads.length > 0) {
          const { error: notifError } = await userClient
            .from('notifications')
            .insert(notificationPayloads);
          if (notifError) {
            console.error('Failed to insert alerts into notifications:', notifError);
          }
        }
      }

      return NextResponse.json(checkInData, { status: 201 });
    } else {
      return NextResponse.json([sanitizedBody], { status: 201 });
    }
  } catch (error) {
    console.error('Check-in POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    const days = parseInt(request.nextUrl.searchParams.get('days') || '7');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await userClient
        .from('checkins')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to fetch check-ins:', error);
        return NextResponse.json({ error: 'Database check-ins fetch error' }, { status: 500 });
      }

      return NextResponse.json(data);
    } else {
      return NextResponse.json([]);
    }
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

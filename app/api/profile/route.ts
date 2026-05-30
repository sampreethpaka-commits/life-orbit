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

      // Fetch all required data in parallel
      const [profileRes, onboardingRes, checkinsRes, journalRes, aiInsightsRes] = await Promise.all([
        userClient.from('profiles').select('*').eq('id', userId).single(),
        userClient.from('onboarding').select('*').eq('user_id', userId).single(),
        userClient.from('checkins').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        userClient.from('journal_entries').select('created_at').eq('user_id', userId).order('created_at', { ascending: false }),
        userClient.from('ai_insights').select('id').eq('user_id', userId),
      ]);

      if (profileRes.error) {
        if (profileRes.error.code === 'PGRST116') {
          console.warn('[Profile API] Profile row missing in database for userId:', userId, 'Attempting self-healing...');
          // Fetch authenticated user details to insert correct profile data
          const { data: { user }, error: authErr } = await userClient.auth.getUser();
          if (authErr || !user) {
            console.error('[Profile API Self-healing] Could not retrieve authenticated user details:', authErr);
            return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
          }
          
          const { data: newProfile, error: insertErr } = await userClient
            .from('profiles')
            .insert({
              id: userId,
              email: user.email || '',
              full_name: user.user_metadata?.full_name || user.user_metadata?.name || 'Explorer',
              timezone: 'UTC'
            })
            .select()
            .single();

          if (insertErr) {
            console.error('[Profile API Self-healing] Failed to insert profile row:', insertErr.message);
            return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
          }
          console.log('[Profile API Self-healing] Profile inserted successfully for userId:', userId);
          profileRes.data = newProfile;
        } else {
          console.error('Error fetching profile:', profileRes.error);
          return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
        }
      }

      // Calculate dynamic wellness statistics
      const checkinsCount = checkinsRes.data?.length || 0;
      const journalCount = journalRes.data?.length || 0;
      const insightsCount = aiInsightsRes.data?.length || 0;

      // Active days in the last 30 days
      const now = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);

      const activeDates = new Set<string>();

      checkinsRes.data?.forEach((c: any) => {
        const d = new Date(c.created_at);
        if (d >= thirtyDaysAgo) {
          activeDates.add(d.toISOString().split('T')[0]);
        }
      });

      journalRes.data?.forEach((j: any) => {
        const d = new Date(j.created_at);
        if (d >= thirtyDaysAgo) {
          activeDates.add(d.toISOString().split('T')[0]);
        }
      });

      const activeDaysCount = activeDates.size;

      // Streak calculation
      const allActivityDates = new Set<string>();
      checkinsRes.data?.forEach((c: any) => {
        allActivityDates.add(new Date(c.created_at).toISOString().split('T')[0]);
      });
      journalRes.data?.forEach((j: any) => {
        allActivityDates.add(new Date(j.created_at).toISOString().split('T')[0]);
      });

      let streak = 0;
      const todayStr = new Date().toISOString().split('T')[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      let currentCheck = '';
      if (allActivityDates.has(todayStr)) {
        currentCheck = todayStr;
      } else if (allActivityDates.has(yesterdayStr)) {
        currentCheck = yesterdayStr;
      }

      if (currentCheck) {
        let checkDate = new Date(currentCheck);
        while (true) {
          const checkStr = checkDate.toISOString().split('T')[0];
          if (allActivityDates.has(checkStr)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }

      // Wellness Score calculation
      let wellnessScore: number | null = null;
      if (checkinsCount > 0 && checkinsRes.data) {
        let totalMood = 0;
        let totalSleep = 0;
        let totalStress = 0;
        let totalExercise = 0;
        let totalSocial = 0;

        checkinsRes.data.forEach((c: any) => {
          totalMood += Number(c.mood || 5);
          totalSleep += Number(c.sleep_hours || 8);
          totalStress += Number(c.stress || 5);
          totalExercise += Number(c.exercise || 0);
          totalSocial += Number(c.social || 5);
        });

        const averageMood = totalMood / checkinsCount;
        const averageSleep = totalSleep / checkinsCount;
        const averageStress = totalStress / checkinsCount;
        const averageExercise = totalExercise / checkinsCount;
        const averageSocial = totalSocial / checkinsCount;

        const moodComponent = averageMood * 10;
        const sleepComponent = Math.min(100, Math.max(0, 100 - (Math.abs(averageSleep - 8.0) * 15)));
        const stressComponent = (10 - averageStress) * 10;
        const consistencyComponent = (activeDaysCount / 30) * 100;
        
        const exerciseScore = Math.min(100, (averageExercise / 30) * 100);
        const socialScore = averageSocial * 10;
        const recoveryComponent = (exerciseScore + socialScore) / 2;

        wellnessScore = Math.round(
          moodComponent * 0.25 +
          stressComponent * 0.25 +
          sleepComponent * 0.20 +
          consistencyComponent * 0.15 +
          recoveryComponent * 0.15
        );
      }

      return NextResponse.json({
        profile: profileRes.data,
        onboarding: onboardingRes.data || null,
        stats: {
          checkinsCount,
          journalCount,
          insightsCount,
          activeDays: `${activeDaysCount}/30`,
          streak: `${streak} day${streak === 1 ? '' : 's'}`,
          wellnessScore: wellnessScore !== null ? `${wellnessScore}/100` : null,
        }
      });
    } else {
      return NextResponse.json({
        profile: { id: userId, email: 'user@example.com', full_name: 'Explorer', timezone: 'UTC' },
        onboarding: { sleep_target: 8.0, work_target: 8.0 },
        stats: {
          checkinsCount: 0,
          journalCount: 0,
          insightsCount: 0,
          activeDays: '0/30',
          streak: '0 days',
          wellnessScore: null,
        }
      });
    }
  } catch (error: any) {
    console.error('[Profile API GET] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, fullName, timezone, avatarUrl, onboarding, onboardingProfile, onboardingCompleted } = body;

    console.log('[Profile API] onboarding submit started for userId:', userId, 'payload:', body);

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      // 1. Update Profile (if profile fields are present)
      if (fullName !== undefined || timezone !== undefined || avatarUrl !== undefined || onboardingCompleted !== undefined) {
        const updatePayload: any = {};
        if (fullName !== undefined) updatePayload.full_name = fullName;
        if (timezone !== undefined) updatePayload.timezone = timezone;
        if (avatarUrl !== undefined) updatePayload.avatar_url = avatarUrl;
        if (onboardingCompleted !== undefined) updatePayload.onboarding_completed = onboardingCompleted;

        const { error: profileError } = await userClient
          .from('profiles')
          .update(updatePayload)
          .eq('id', userId);

        if (profileError) {
          if (profileError.code === '42703' || profileError.code === 'PGRST204') {
            console.warn('onboarding_completed column does not exist on profiles table yet. Falling back.');
            const fallbackPayload = { ...updatePayload };
            delete fallbackPayload.onboarding_completed;
            if (Object.keys(fallbackPayload).length > 0) {
              const { error: retryError } = await userClient
                .from('profiles')
                .update(fallbackPayload)
                .eq('id', userId);
              if (retryError) {
                console.error('Profile update retry database error:', retryError);
                return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
              }
              console.log('[Profile API] profile updated successfully (fallback path) for userId:', userId);
            }
          } else {
            console.error('Profile update database error:', profileError);
            return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
          }
        } else {
          console.log('[Profile API] profile updated successfully for userId:', userId);
        }
      }

      // 2. Upsert Onboarding parameters
      let onboardingData = onboarding;
      if (!onboardingData && onboardingProfile) {
        onboardingData = {
          goals: [],
          priorities: onboardingProfile.lifePriorities || [],
          sleep_target: 8.0,
          work_target: 8.0,
          wellness_preferences: {
            workStyle: onboardingProfile.workStyle,
            socialEnergy: onboardingProfile.socialEnergy,
            stressResponse: onboardingProfile.stressResponse,
            recoveryStyle: onboardingProfile.recoveryStyle,
          },
        };
      }

      if (onboardingData) {
        const { error: onboardingError } = await userClient
          .from('onboarding')
          .upsert({
            user_id: userId,
            goals: onboardingData.goals || [],
            priorities: onboardingData.priorities || [],
            sleep_target: onboardingData.sleep_target || 8.0,
            work_target: onboardingData.work_target || 8.0,
            wellness_preferences: onboardingData.wellness_preferences || {},
          }, { onConflict: 'user_id' });

        if (onboardingError) {
          console.error('Onboarding upsert database error:', onboardingError);
          return NextResponse.json({ error: 'Failed to save onboarding preferences' }, { status: 500 });
        }
        console.log('[Profile API] onboarding payload saved successfully for userId:', userId);
      }

      // 3. Fetch to verify onboarding_completed value in profiles table
      const { data: profileCheck, error: checkError } = await userClient
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', userId)
        .single();
      
      if (checkError) {
        console.error('[Profile API] Error fetching profiles table to verify onboarding_completed:', checkError.message);
      } else {
        console.log('[Profile API] onboarding_completed value after fetch:', profileCheck?.onboarding_completed);
      }

      return NextResponse.json({ 
        success: true, 
        onboardingCompleted: profileCheck?.onboarding_completed 
      });
    } else {
      console.log('[Profile API] Supabase not configured, returning simulated success.');
      return NextResponse.json({ success: true, simulated: true });
    }
  } catch (error: any) {
    console.error('Profile API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      const { error: deleteError } = await userClient
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (deleteError) {
        console.error('[Profile API DELETE] Failed to delete profile:', deleteError);
        return NextResponse.json({ error: deleteError.message }, { status: 500 });
      }

      console.log('[Profile API DELETE] Successfully deleted profile for userId:', userId);
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: true, simulated: true });
    }
  } catch (error: any) {
    console.error('[Profile API DELETE] Unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseConfigured) {
      return NextResponse.json({ authenticated: false, error: 'Supabase not configured' });
    }

    const token = request.cookies.get('sb-access-token')?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false });
    }

    // Verify token with Supabase Auth
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json({ authenticated: false, error: error?.message });
    }

    console.log('[Server Auth API] User authenticated:', user.email);

    // Create user-scoped client using the token to satisfy RLS
    const userClient = getSupabaseUserClient(token);

    // Fetch user details, onboarding, preferences, check-ins, notifications in parallel
    // If any database query fails, catch it individually to prevent crashing.
    // Also perform self-healing insertion if profile or preferences are missing.
    let profile = await Promise.resolve(userClient.from('profiles').select('*').eq('id', user.id).single())
      .then(async (res) => {
        if (res.error) {
          if (res.error.code === 'PGRST116' || res.error.code === '42501') {
            console.log('[Server Auth API Self-healing] Profile missing for user. Inserting default row...');
            const { data: newProfile, error: insertErr } = await userClient
              .from('profiles')
              .insert({
                id: user.id,
                email: user.email || '',
                full_name: user.user_metadata?.full_name || user.user_metadata?.name || 'Explorer',
                timezone: 'UTC'
              })
              .select()
              .single();
            if (insertErr) {
              console.error('[Server Auth API Self-healing] Profile insert failed:', insertErr.message);
              return null;
            }
            return newProfile;
          }
          throw res.error;
        }
        return res.data;
      })
      .catch(err => {
        console.error('[Server Auth API] profile query error:', err);
        return null;
      });

    const onboarding = await Promise.resolve(userClient.from('onboarding').select('*').eq('user_id', user.id).single())
      .then(res => {
        if (res.error) throw res.error;
        return res.data;
      })
      .catch(err => {
        if (err?.code === 'PGRST116' || err?.code === '42501') return null;
        throw err;
      });

    const metrics = await Promise.resolve(userClient.from('orbit_metrics').select('*').eq('user_id', user.id).single())
      .then(res => res.data).catch(() => null);

    const checkins = await Promise.resolve(userClient.from('checkins').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30))
      .then(res => res.data || []).catch(() => []);

    const insights = await Promise.resolve(userClient.from('insights').select('*').eq('user_id', user.id).order('created_at', { ascending: false }))
      .then(res => res.data || []).catch(() => []);

    let preferences = await Promise.resolve(userClient.from('user_preferences').select('*').eq('user_id', user.id).single())
      .then(async (res) => {
        if (res.error) {
          if (res.error.code === 'PGRST116' || res.error.code === '42501') {
            console.log('[Server Auth API Self-healing] Preferences missing for user. Inserting default row...');
            const defaultColorPayload = JSON.stringify({
              notifications: {
                dailyReminders: true,
                insightNotifications: true,
                weeklySummary: false,
              },
              orbit_speed: 'Normal',
              privacy: {
                dataCollection: true,
                shareTrends: true,
              },
              primary_color: '#0a0e27'
            });
            const { data: newPrefs, error: insertErr } = await userClient
              .from('user_preferences')
              .insert({
                user_id: user.id,
                theme: 'light',
                accent_color: '#7C8CFF',
                primary_color: defaultColorPayload
              })
              .select()
              .single();
            if (insertErr) {
              console.error('[Server Auth API Self-healing] Preferences insert failed:', insertErr.message);
              return null;
            }
            return newPrefs;
          }
          return null;
        }
        return res.data;
      })
      .catch(() => null);

    const notifications = await Promise.resolve(userClient.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50))
      .then(res => res.data || []).catch(() => []);

    console.log('[Server Auth API] Loaded onboarding status:', !!onboarding);

    let onboardingComplete = profile?.onboarding_completed || !!onboarding;
    if (onboarding && profile && !profile.onboarding_completed) {
      console.log(`[Server Auth API Self-healing] Onboarding answers exist for user ${user.id} but profiles.onboarding_completed is false. Automatically updating profile.`);
      const { error: healError } = await userClient
        .from('profiles')
        .update({ onboarding_completed: true })
        .eq('id', user.id);
      if (healError) {
        console.error('[Server Auth API Self-healing] Failed to update onboarding_completed flag:', healError.message);
      } else {
        console.log('[Server Auth API Self-healing] Successfully updated onboarding_completed to true in database.');
        onboardingComplete = true;
      }
    }

    // Parse serialized preferences
    let parsedPrefs = {
      theme: preferences?.theme || 'light',
      accent_color: preferences?.accent_color || '#7C8CFF',
      primary_color: '#0a0e27',
      notifications: {
        dailyReminders: true,
        insightNotifications: true,
        weeklySummary: false,
      },
      orbit_speed: 'Normal',
      privacy: {
        dataCollection: true,
        shareTrends: true,
      }
    };

    if (preferences && preferences.primary_color && preferences.primary_color.startsWith('{')) {
      try {
        const parsed = JSON.parse(preferences.primary_color);
        parsedPrefs = {
          ...parsedPrefs,
          ...parsed,
          theme: preferences.theme || parsedPrefs.theme,
          accent_color: preferences.accent_color || parsedPrefs.accent_color,
        };
      } catch (e) {
        console.error('[Server Auth API] Failed to parse serialized preferences:', e);
      }
    } else if (preferences && preferences.primary_color) {
      parsedPrefs.primary_color = preferences.primary_color;
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: profile?.full_name || 'Explorer',
        avatar_url: profile?.avatar_url,
        timezone: profile?.timezone,
        created_at: user.created_at,
        onboardingComplete: onboardingComplete,
        onboardingProfile: onboarding ? {
          workStyle: onboarding.wellness_preferences?.workStyle || 'mixed',
          socialEnergy: onboarding.wellness_preferences?.socialEnergy || 'ambivert',
          stressResponse: onboarding.wellness_preferences?.stressResponse || 'collaborative',
          recoveryStyle: onboarding.wellness_preferences?.recoveryStyle || 'social',
          lifePriorities: onboarding.priorities || [],
          completedAt: onboarding.created_at || profile?.created_at,
        } : undefined,
      },
      preferences: parsedPrefs,
      notifications: notifications || [],
      checkins: checkins || [],
      metrics: metrics || null,
      insights: insights || [],
    });
  } catch (error: any) {
    console.error('[Server Auth API] GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, email, password, name } = body;
    console.log('[Server Auth API] POST action:', action, 'email:', email);

    if (!isSupabaseConfigured) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 500 });
    }

    if (action === 'signup') {
      if (!email || !password || !name) {
        return NextResponse.json({ error: 'Missing email, password, or name' }, { status: 400 });
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
        },
      });

      if (error) {
        console.error('[Server Auth API] signup error:', error.message);
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      const hasSession = !!data.session;
      const response = NextResponse.json({
        success: true,
        session: hasSession,
        emailSent: !hasSession,
        user: {
          id: data.user?.id,
          email: data.user?.email,
          name,
          createdAt: data.user?.created_at,
          onboardingComplete: false,
        },
      });

      if (data.session) {
        response.cookies.set('sb-access-token', data.session.access_token, {
          path: '/',
          maxAge: data.session.expires_in,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
        });
        response.cookies.set('sb-refresh-token', data.session.refresh_token, {
          path: '/',
          maxAge: data.session.expires_in,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
        });
      }

      return response;
    }

    if (action === 'signin') {
      if (!email || !password) {
        return NextResponse.json({ error: 'Missing email or password' }, { status: 400 });
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('[Server Auth API] signin error:', error.message);
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (!data.user) {
        return NextResponse.json({ error: 'No user data returned' }, { status: 400 });
      }

      // Create a user-scoped client using the newly acquired session access token to query details
      const userClient = getSupabaseUserClient(data.session?.access_token || '');

      // Fetch profile detail from profiles table (catch failure if profiles table doesn't exist yet)
      let profile = await Promise.resolve(userClient
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single())
        .then(async (res) => {
          if (res.error) {
            if (res.error.code === 'PGRST116' || res.error.code === '42501') {
              console.log('[Server Auth API Self-healing signin] Profile missing. Inserting...');
              const { data: newProfile, error: insertErr } = await userClient
                .from('profiles')
                .insert({
                  id: data.user.id,
                  email: data.user.email || email,
                  full_name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || 'Explorer',
                  timezone: 'UTC'
                })
                .select()
                .single();
              if (insertErr) {
                console.error('[Server Auth API Self-healing signin] Profile insert failed:', insertErr.message);
                return null;
              }
              return newProfile;
            }
            throw res.error;
          }
          return res.data;
        })
        .catch(err => {
          console.error('[Server Auth API signin] profile query error:', err);
          return null;
        });

      let preferences = await Promise.resolve(userClient
        .from('user_preferences')
        .select('*')
        .eq('user_id', data.user.id)
        .single())
        .then(async (res) => {
          if (res.error) {
            if (res.error.code === 'PGRST116' || res.error.code === '42501') {
              console.log('[Server Auth API Self-healing signin] Preferences missing. Inserting default row...');
              const defaultColorPayload = JSON.stringify({
                notifications: {
                  dailyReminders: true,
                  insightNotifications: true,
                  weeklySummary: false,
                },
                orbit_speed: 'Normal',
                privacy: {
                  dataCollection: true,
                  shareTrends: true,
                },
                primary_color: '#0a0e27'
              });
              const { data: newPrefs, error: insertErr } = await userClient
                .from('user_preferences')
                .insert({
                  user_id: data.user.id,
                  theme: 'light',
                  accent_color: '#7C8CFF',
                  primary_color: defaultColorPayload
                })
                .select()
                .single();
              if (insertErr) {
                console.error('[Server Auth API Self-healing signin] Preferences insert failed:', insertErr.message);
                return null;
              }
              return newPrefs;
            }
            return null;
          }
          return res.data;
        })
        .catch(() => null);

      const fetchOnboarding = await Promise.resolve(userClient
        .from('onboarding')
        .select('*')
        .eq('user_id', data.user.id)
        .single())
        .then(res => {
          if (res.error) throw res.error;
          return res.data;
        })
        .catch(err => {
          if (err?.code === 'PGRST116' || err?.code === '42501') return null;
          throw err;
        });

      console.log('[Server Auth API signin] Onboarding query exists:', !!fetchOnboarding);

      let onboardingComplete = profile?.onboarding_completed || !!fetchOnboarding;
      if (fetchOnboarding && profile && !profile.onboarding_completed) {
        console.log(`[Server Auth API Self-healing signin] Onboarding answers exist for user ${data.user.id} but profiles.onboarding_completed is false. Automatically updating profile.`);
        const { error: healError } = await userClient
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('id', data.user.id);
        if (healError) {
          console.error('[Server Auth API Self-healing signin] Failed to update onboarding_completed flag:', healError.message);
        } else {
          console.log('[Server Auth API Self-healing signin] Successfully updated onboarding_completed to true in database.');
          onboardingComplete = true;
        }
      }

      // Parse serialized preferences
      let parsedPrefs = {
        theme: preferences?.theme || 'light',
        accent_color: preferences?.accent_color || '#7C8CFF',
        primary_color: '#0a0e27',
        notifications: {
          dailyReminders: true,
          insightNotifications: true,
          weeklySummary: false,
        },
        orbit_speed: 'Normal',
        privacy: {
          dataCollection: true,
          shareTrends: true,
        }
      };

      if (preferences && preferences.primary_color && preferences.primary_color.startsWith('{')) {
        try {
          const parsed = JSON.parse(preferences.primary_color);
          parsedPrefs = {
            ...parsedPrefs,
            ...parsed,
            theme: preferences.theme || parsedPrefs.theme,
            accent_color: preferences.accent_color || parsedPrefs.accent_color,
          };
        } catch (e) {
          console.error('[Server Auth API signin] Failed to parse serialized preferences:', e);
        }
      } else if (preferences && preferences.primary_color) {
        parsedPrefs.primary_color = preferences.primary_color;
      }

      const user = {
        id: data.user.id,
        name: profile?.full_name || 'Explorer',
        email: data.user.email || email,
        createdAt: data.user.created_at,
        onboardingComplete: onboardingComplete,
      };

      const response = NextResponse.json({ success: true, user, preferences: parsedPrefs });

      if (data.session) {
        response.cookies.set('sb-access-token', data.session.access_token, {
          path: '/',
          maxAge: data.session.expires_in,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
        });
        response.cookies.set('sb-refresh-token', data.session.refresh_token, {
          path: '/',
          maxAge: data.session.expires_in,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
        });
      }

      return response;
    }

    if (action === 'signout') {
      const response = NextResponse.json({ success: true });
      // Clear cookies
      response.cookies.set('sb-access-token', '', { path: '/', expires: new Date(0) });
      response.cookies.set('sb-refresh-token', '', { path: '/', expires: new Date(0) });
      return response;
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('[Server Auth API] POST error:', error);
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}

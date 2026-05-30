import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured, getSupabaseUserClient } from '@/lib/supabase-client';

const defaultCustomPreferences = {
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
};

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
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Database preferences query error:', error);
        return NextResponse.json({ error: 'Failed to query preferences' }, { status: 500 });
      }

      // Deserialize preferences from primary_color
      let customPrefs = { ...defaultCustomPreferences };
      if (data && data.primary_color && data.primary_color.startsWith('{')) {
        try {
          customPrefs = { ...defaultCustomPreferences, ...JSON.parse(data.primary_color) };
        } catch (e) {
          console.error('Failed to parse serialized primary_color preferences:', e);
        }
      } else if (data && data.primary_color) {
        customPrefs.primary_color = data.primary_color;
      }

      return NextResponse.json({
        user_id: userId,
        theme: data?.theme || 'light',
        accent_color: data?.accent_color || '#7C8CFF',
        ...customPrefs
      });
    } else {
      return NextResponse.json({
        theme: 'light',
        accent_color: '#7C8CFF',
        ...defaultCustomPreferences,
        simulated: true
      });
    }
  } catch (error: any) {
    console.error('Preferences API query error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, theme, accentColor, primaryColor, notifications, orbitSpeed, privacy } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      const token = request.cookies.get('sb-access-token')?.value || '';
      const userClient = getSupabaseUserClient(token);

      // Serialize custom fields into primary_color
      const serializedObject = {
        notifications: notifications !== undefined ? notifications : defaultCustomPreferences.notifications,
        orbit_speed: orbitSpeed !== undefined ? orbitSpeed : defaultCustomPreferences.orbit_speed,
        privacy: privacy !== undefined ? privacy : defaultCustomPreferences.privacy,
        primary_color: primaryColor || defaultCustomPreferences.primary_color
      };
      const serializedString = JSON.stringify(serializedObject);

      const { data, error } = await userClient
        .from('user_preferences')
        .upsert({
          user_id: userId,
          theme: theme || 'light',
          accent_color: accentColor || '#7C8CFF',
          primary_color: serializedString,
          updated_at: new Date().toISOString(),
        })
        .select();

      if (error) {
        console.error('Database preferences upsert error:', error);
        return NextResponse.json({ error: 'Failed to save preferences' }, { status: 500 });
      }
      return NextResponse.json({ success: true, data });
    } else {
      return NextResponse.json({ success: true, simulated: true });
    }
  } catch (error: any) {
    console.error('Preferences API save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

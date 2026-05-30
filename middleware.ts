import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  const isSupabaseConfigured =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://placeholder.supabase.co' &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If Supabase environment credentials are not present, bypass middleware so development builds don't lock the developer out
  if (!isSupabaseConfigured) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('sb-access-token')?.value;

  // 1. Redirect unauthenticated users trying to access protected paths
  if (path.startsWith('/dashboard') || path.startsWith('/onboarding')) {
    if (!accessToken) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/signin';
      redirectUrl.searchParams.set('redirectTo', path);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // 2. Redirect authenticated users away from auth pages
  if (path === '/signin' || path === '/signup') {
    if (accessToken) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/dashboard';
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/onboarding', '/signin', '/signup'],
};

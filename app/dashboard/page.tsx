'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the immersive Life Orbit experience
    router.replace('/dashboard/orbit');
  }, [router]);

  return null;
}

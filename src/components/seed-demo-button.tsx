'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { seedDemoDataForWorkspace } from '@/lib/seed-demo';
import { Button } from './ui';

export function SeedDemoButton({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSeed() {
    setLoading(true);
    const supabase = createClient();
    await seedDemoDataForWorkspace(supabase, workspaceId);
    setLoading(false);
    router.refresh();
  }

  return (
    <Button onClick={handleSeed} disabled={loading} size="sm">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
      تحميل بيانات تجريبية عربية
    </Button>
  );
}

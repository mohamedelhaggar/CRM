import { createClient } from '@/lib/supabase/server';
import { getActiveWorkspace } from '@/lib/workspace';
import type { Contact, Deal } from '@/lib/types';
import { PipelineBoard } from '@/components/pipeline-board';

export const dynamic = 'force-dynamic';

export default async function PipelinePage() {
  const { workspace } = await getActiveWorkspace();
  const supabase = createClient();

  const [dealsRes, contactsRes] = await Promise.all([
    supabase
      .from('deals')
      .select('*, contact:contacts(*)')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('full_name', { ascending: true }),
  ]);

  return (
    <PipelineBoard
      workspaceId={workspace.id}
      currency={workspace.currency}
      initialDeals={(dealsRes.data || []) as Deal[]}
      contacts={(contactsRes.data || []) as Contact[]}
    />
  );
}

import { createClient } from '@/lib/supabase/server';
import { getActiveWorkspace } from '@/lib/workspace';
import type { Conversation, Deal, Message } from '@/lib/types';
import { InboxWorkspace } from '@/components/inbox-workspace';

export const dynamic = 'force-dynamic';

export default async function InboxPage() {
  const { workspace } = await getActiveWorkspace();
  const supabase = createClient();

  const [convRes, msgRes, dealsRes] = await Promise.all([
    supabase
      .from('conversations')
      .select('*, contact:contacts(*)')
      .eq('workspace_id', workspace.id)
      .order('last_customer_msg_at', { ascending: false }),
    supabase
      .from('messages')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('deals')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <InboxWorkspace
      workspaceId={workspace.id}
      workspaceName={workspace.name}
      currency={workspace.currency}
      initialConversations={(convRes.data || []) as Conversation[]}
      initialMessages={(msgRes.data || []) as Message[]}
      initialDeals={(dealsRes.data || []) as Deal[]}
    />
  );
}

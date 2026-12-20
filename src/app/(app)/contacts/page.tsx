import { createClient } from '@/lib/supabase/server';
import { getActiveWorkspace } from '@/lib/workspace';
import type { Contact } from '@/lib/types';
import { ContactsManager } from '@/components/contacts-manager';

export const dynamic = 'force-dynamic';

export default async function ContactsPage() {
  const { workspace } = await getActiveWorkspace();
  const supabase = createClient();

  const { data } = await supabase
    .from('contacts')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('created_at', { ascending: false });

  return (
    <ContactsManager
      workspaceId={workspace.id}
      initialContacts={(data || []) as Contact[]}
    />
  );
}

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { MemberRole, Workspace } from '@/lib/types';

export interface ActiveWorkspaceContext {
  userId: string;
  userEmail: string;
  role: MemberRole;
  workspace: Workspace;
}

export async function getActiveWorkspace(): Promise<ActiveWorkspaceContext> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('role, workspace:workspaces(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1);

  const first = memberships?.[0] as
    | { role: MemberRole; workspace: Workspace | Workspace[] | null }
    | undefined;

  const workspace = Array.isArray(first?.workspace)
    ? first?.workspace[0]
    : first?.workspace;

  if (!first || !workspace) {
    redirect('/onboarding');
  }

  return {
    userId: user.id,
    userEmail: user.email || '',
    role: first.role,
    workspace,
  };
}

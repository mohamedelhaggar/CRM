import React from 'react';
import { getActiveWorkspace } from '@/lib/workspace';
import { AppShell } from '@/components/app-shell';

export const dynamic = 'force-dynamic';

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { workspace, userEmail } = await getActiveWorkspace();

  return (
    <AppShell workspace={workspace} userEmail={userEmail}>
      {children}
    </AppShell>
  );
}

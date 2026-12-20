import { getActiveWorkspace } from '@/lib/workspace';
import { SettingsPanel } from '@/components/settings-panel';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { workspace } = await getActiveWorkspace();
  return <SettingsPanel workspace={workspace} />;
}

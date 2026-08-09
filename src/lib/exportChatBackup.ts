import { createClient } from '@/lib/supabase/client';

// Super-admin-only chat backup. Runs under the admin's own session —
// RLS already grants full read access to chat_channels/chat_messages
// for is_admin() (see 0004_phase5_chat_social.sql select policies),
// so this is a plain client-side export, same pattern as Phase 2's
// exportFullBackup.
export async function exportChatBackup() {
  const supabase = createClient();

  const [channels, messages, members, warnings, actions] = await Promise.all([
    supabase.from('chat_channels').select('*'),
    supabase.from('chat_messages').select('*'),
    supabase.from('chat_channel_members').select('*'),
    supabase.from('user_warnings').select('*'),
    supabase.from('moderation_actions').select('*')
  ]);

  const backup = {
    exported_at: new Date().toISOString(),
    channels: channels.data,
    messages: messages.data,
    members: members.data,
    warnings: warnings.data,
    moderation_actions: actions.data
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `alpha-qudrat-chat-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

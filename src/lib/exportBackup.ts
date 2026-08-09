import { createClient } from '@/lib/supabase/client';

// Full-platform JSON backup. Runs entirely client-side under the admin's
// own session — RLS already grants the super admin full read access to
// every table (see 06-SECURITY-DEPLOYMENT.md §Roles), so no service-role
// route is needed for read-only export.
export async function exportFullBackup() {
  const supabase = createClient();

  const [sections, questions, choices, announcements, settings] = await Promise.all([
    supabase.from('sections').select('*'),
    supabase.from('questions').select('*'),
    supabase.from('choices').select('*'),
    supabase.from('announcements').select('*'),
    supabase.from('site_settings').select('*').single()
  ]);

  const backup = {
    exported_at: new Date().toISOString(),
    sections: sections.data,
    questions: questions.data,
    choices: choices.data,
    announcements: announcements.data,
    site_settings: settings.data
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `alpha-qudrat-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

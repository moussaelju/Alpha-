import { createClient } from '@/lib/supabase/client';

// Exports platform CONFIGURATION (not user data) — shop items, game
// rules, chat rules, themes, ambient effects, bot messages,
// achievements, cosmetic catalog. Same RLS-governed client-side
// pattern as every other export in this project (Phase 2/5).
export async function exportPlatformConfig() {
  const supabase = createClient();

  const [shop, game, chat, themes, ambient, bot, achievements] = await Promise.all([
    supabase.from('cosmetic_items').select('*'),
    supabase.from('game_settings').select('*').single(),
    supabase.from('chat_admin_settings').select('*').single(),
    supabase.from('platform_themes').select('*'),
    supabase.from('ambient_effects').select('*'),
    supabase.from('bot_messages').select('*'),
    supabase.from('achievements').select('*')
  ]);

  const config = {
    exported_at: new Date().toISOString(),
    shop_items: shop.data,
    game_settings: game.data,
    chat_admin_settings: chat.data,
    platform_themes: themes.data,
    ambient_effects: ambient.data,
    bot_messages: bot.data,
    achievements: achievements.data
  };

  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `alpha-qudrat-platform-config-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Import is deliberately conservative: only the two single-row config
// tables (game_settings, chat_admin_settings) are restored directly —
// re-importing full item/achievement lists risks duplicate-key
// conflicts and orphaned references (inventory, ownership) that need
// human review, not a blind bulk upsert. Import a full config export;
// only these two sections are applied.
export async function importPlatformConfig(file: File) {
  const supabase = createClient();
  const text = await file.text();
  const config = JSON.parse(text);

  if (config.game_settings) {
    const { id, updated_at, ...rest } = config.game_settings;
    await supabase.from('game_settings').update(rest).eq('id', true);
  }
  if (config.chat_admin_settings) {
    const { id, updated_at, ...rest } = config.chat_admin_settings;
    await supabase.from('chat_admin_settings').update(rest).eq('id', true);
  }

  return {
    applied: ['game_settings', 'chat_admin_settings'].filter((k) => !!config[k]),
    skipped: ['shop_items', 'platform_themes', 'ambient_effects', 'bot_messages', 'achievements'].filter((k) => !!config[k])
  };
}

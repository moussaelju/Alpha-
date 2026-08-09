export type Difficulty = 'easy' | 'medium' | 'hard';
export type UserRole = 'student' | 'super_admin';

export type Gender = 'male' | 'female';
export type AchievementCategory =
  | 'practice' | 'streak' | 'xp' | 'coins' | 'level' | 'prestige' | 'accuracy' | 'collections' | 'hidden' | 'secret';
export type NotificationType =
  | 'achievement_unlocked' | 'level_up' | 'review_reminder' | 'streak_reminder' | 'admin_announcement' | 'reward_collected';

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  role: UserRole;
  status: 'active' | 'banned';
  daily_goal: number;
  study_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  created_at: string;
  updated_at: string;
  // Phase 4 additions
  gender: Gender | null;
  phone: string | null;
  phone_verified: boolean;
  full_name: string | null;
  bio: string | null;
  avatar_character: string;
  level: number;
  prestige: number;
  xp: number;
  alpha_coins: number;
  alpha_score: number;
  total_correct: number;
  total_wrong: number;
  current_frame: string;
  current_background: string;
  current_title: string | null;
  name_color: string;
  profile_effect: string;
  last_login: string | null;
  // Phase 6 additions
  theme_key: string;
  ambient_effect_key: string;
  ambient_intensity: 'low' | 'medium' | 'high';
  lifetime_coins_earned: number;
  animal_variant: AnimalVariant;
  name_effect_key: string | null;
  name_effect_expires_at: string | null;
  current_correct_streak: number;
}

export interface PublicProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  avatar_character: string;
  level: number;
  prestige: number;
  xp: number;
  alpha_score: number;
  alpha_coins: number;
  current_frame: string;
  current_title: string | null;
  name_color: string;
}

export interface LeaderboardRow extends Omit<PublicProfile, 'xp' | 'alpha_score' | 'alpha_coins' | 'current_frame' | 'current_title' | 'name_color'> {
  rank: number;
  value: number;
}

export interface AchievementWithProgress {
  id: string;
  code: string;
  title: string;
  description: string | null;
  icon: string | null;
  category: AchievementCategory;
  is_hidden: boolean;
  requirement: Record<string, unknown>;
  xp_reward: number;
  coin_reward: number;
  progress_current: number;
  progress_target: number;
  earned_at: string | null;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface GameSettings {
  id: boolean;
  alpha_score_gain_per_100_correct: number;
  alpha_score_loss_per_100_wrong: number;
  streak_daily_question_target: number;
  streak_free_monthly_revives: number;
  streak_revive_price_coins: number;
  streak_revive_max_monthly: number;
  streak_revive_purchase_enabled: boolean;
  xp_per_correct_answer: number;
  xp_per_question_answered: number;
  updated_at: string;
  // Phase 6 additions
  xp_easy: number;
  xp_medium: number;
  xp_hard: number;
  xp_very_hard: number;
  xp_bonus_fast_solve_pct: number;
  xp_bonus_fast_solve_seconds: number;
  xp_bonus_streak_pct: number;
  xp_bonus_streak_cap_pct: number;
  coins_per_question: number;
  coins_per_correct: number;
  coins_daily_goal_bonus: number;
  coins_weekly_goal_bonus: number;
  weekly_goal_questions: number;
  level_cap: number;
  surprise_reward_min_gap: number;
  surprise_reward_max_gap: number;
  variant_unlock_solved_threshold: number;
  variant_unlock_coins_threshold: number;
}

export interface UserStatistics {
  total_answered: number;
  total_correct: number;
  total_wrong: number;
  avg_time_seconds: number | null;
  total_time_seconds: number;
  by_difficulty: Record<string, { total: number; correct: number; accuracy: number }>;
  by_section: { section_id: string; title: string; attempts: number; correct: number; accuracy: number }[];
}

export interface AdminUserDetails {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  phone_verified: boolean;
  gender: Gender | null;
  status: 'active' | 'banned';
  created_at: string;
  last_login: string | null;
}

export interface Section {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  icon: string | null;
  order_index: number;
  is_published: boolean;
}

export interface Choice {
  id: string;
  question_id: string;
  body: string;
  is_correct: boolean;
  order_index: number;
}

export interface Question {
  id: string;
  section_id: string;
  body: string;
  image_url: string | null;
  explanation: string;
  difficulty: Difficulty;
  tags: string[];
  order_index: number;
  is_published: boolean;
  choices?: Choice[];
}

export interface Mistake {
  id: string;
  user_id: string;
  question_id: string;
  wrong_count: number;
  last_wrong_at: string;
  is_mastered: boolean;
  mastered_at: string | null;
  question?: Question;
}

export interface DailyProgress {
  id: string;
  user_id: string;
  progress_date: string;
  questions_answered: number;
  goal_snapshot: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: boolean;
  maintenance_mode: boolean;
  maintenance_message: string | null;
  updated_at: string;
}

export interface ImportSummary {
  inserted: number;
  total: number;
  errors: { row: number; error: string }[];
}

export interface Favorite {
  id: string;
  user_id: string;
  question_id: string;
  created_at: string;
  question?: Question;
}

export interface FlaggedQuestion {
  id: string;
  user_id: string;
  question_id: string;
  reason: string | null;
  created_at: string;
}

export interface SectionProgress {
  section_id: string;
  total_questions: number;
  solved_questions: number;
}

export type ChannelType = 'global' | 'private' | 'group';
export type ChannelRole = 'owner' | 'admin' | 'member';
export type RequestStatus = 'pending' | 'accepted' | 'rejected';
export type ModerationActionType =
  | 'warn' | 'mute' | 'unmute' | 'ban' | 'unban' | 'delete_message' | 'remove_warning';

export interface ChatChannel {
  id: string;
  type: ChannelType;
  name: string | null;
  image_url: string | null;
  is_public: boolean;
  created_by: string | null;
  created_at: string;
}

export interface ChatChannelMember {
  id: string;
  channel_id: string;
  user_id: string;
  role: ChannelRole;
  muted_until: string | null;
  notifications_enabled: boolean;
  joined_at: string;
  profile?: PublicProfile;
}

export interface ChatMessage {
  id: string;
  channel_id: string;
  sender_id: string;
  body: string | null;
  image_url: string | null;
  reply_to_id: string | null;
  forwarded_from_id: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  deleted_by: string | null;
  is_pinned: boolean;
  pinned_by: string | null;
  pinned_at: string | null;
  created_at: string;
  edited_at: string | null;
  sender?: PublicProfile;
  reply_to?: ChatMessage;
  forwarded_from?: { id: string; body: string | null; sender_id: string; sender?: { username: string } };
  reactions?: MessageReaction[];
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export interface PrivateChatRequest {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: RequestStatus;
  channel_id: string | null;
  created_at: string;
  responded_at: string | null;
  requester?: PublicProfile;
  recipient?: PublicProfile;
}

export interface UserWarning {
  id: string;
  user_id: string;
  admin_id: string;
  reason: string;
  created_at: string;
  removed: boolean;
  removed_by: string | null;
  removed_at: string | null;
}

export interface ModerationAction {
  id: string;
  target_user_id: string;
  moderator_id: string;
  action_type: ModerationActionType;
  channel_id: string | null;
  message_id: string | null;
  reason: string | null;
  created_at: string;
}

export interface ChatPreferences {
  user_id: string;
  notification_sounds: boolean;
  desktop_notifications: boolean;
  show_online_status: boolean;
  show_typing_indicator: boolean;
  auto_download_images: boolean;
  font_size: 'small' | 'medium' | 'large';
}

export interface ChatAdminSettings {
  id: boolean;
  global_chat_enabled: boolean;
  private_chat_enabled: boolean;
  groups_enabled: boolean;
  max_message_length: number;
  max_upload_mb: number;
  admins_can_pin: boolean;
  pinned_announcement: string | null;
  updated_at: string;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'special';
export type AcquisitionSource = 'shop_purchase' | 'random_box' | 'achievement' | 'admin_grant' | 'surprise_reward' | 'bundle';
export type AnimalVariant = 'default' | 'golden' | 'crystal';

export interface ShopItem {
  id: string;
  type: string;
  key: string;
  label: string;
  preview: string | null;
  min_level: number;
  is_active: boolean;
  rarity: ItemRarity;
  price_coins: number;
  sale_price_coins: number | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  is_limited: boolean;
  is_seasonal: boolean;
  supports_variants: boolean;
  duration_days: number | null;
  bundle_id: string | null;
  owned?: boolean;
}

export interface ShopBundle {
  id: string;
  name: string;
  price_coins: number;
  is_active: boolean;
}

export interface InventoryItem {
  id: string;
  user_id: string;
  item_id: string;
  source: AcquisitionSource;
  acquired_at: string;
  expires_at: string | null;
  item?: ShopItem;
}

export interface PlatformTheme {
  key: string;
  label: string;
  icon: string | null;
  colors: { primary: string; background: string; surface: string };
  order_index: number;
  is_active: boolean;
}

export interface AmbientEffectOption {
  key: string;
  label: string;
  icon: string | null;
  order_index: number;
  is_active: boolean;
}

export interface RandomBox {
  id: string;
  name: string;
  cost_coins: number;
  is_active: boolean;
}

export interface RandomBoxTier {
  id: string;
  box_id: string;
  min_value: number;
  max_value: number;
  probability_pct: number;
}

export interface BotMessage {
  id: string;
  kind: 'correct' | 'wrong';
  category: string;
  message: string;
  is_active: boolean;
}

export interface PrestigeStyleRule {
  id: string;
  order_index: number;
  badge_icon: string;
  name_style: string;
  border_style: string;
}

export interface CollectionProgress {
  [type: string]: { collected: number; total: number };
}

export interface AuditLogEntry {
  id: string;
  admin_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface ContentVersion {
  id: string;
  entity_type: string;
  entity_id: string;
  snapshot: Record<string, unknown>;
  changed_by: string | null;
  created_at: string;
}

export interface MediaLibraryItem {
  id: string;
  url: string;
  type: 'image' | 'icon' | 'animation';
  label: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      sections: { Row: Section; Insert: Partial<Section>; Update: Partial<Section> };
      questions: { Row: Question; Insert: Partial<Question>; Update: Partial<Question> };
      choices: { Row: Choice; Insert: Partial<Choice>; Update: Partial<Choice> };
      mistakes: { Row: Mistake; Insert: Partial<Mistake>; Update: Partial<Mistake> };
      daily_progress: { Row: DailyProgress; Insert: Partial<DailyProgress>; Update: Partial<DailyProgress> };
    };
  };
}

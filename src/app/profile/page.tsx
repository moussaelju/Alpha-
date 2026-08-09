'use client';

import { useEffect, useState } from 'react';
import { Flame, Trophy, Coins, Sparkles, Target, TrendingUp, TrendingDown, Pencil } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useStatistics } from '@/hooks/useStatistics';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useCosmetics } from '@/hooks/useCosmetics';
import { useProfileCustomization } from '@/hooks/useProfileCustomization';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { ProgressChart } from '@/components/dashboard/ProgressChart';
import { cn } from '@/lib/utils';

const genderLabel: Record<string, string> = { male: 'ذكر', female: 'أنثى' };

export default function ProfilePage() {
  const { profile } = useAuth();
  const { stats } = useStatistics();
  const dashboardStats = useDashboardStats();
  const { byType, loading: cosmeticsLoading } = useCosmetics();
  const { update } = useProfileCustomization();

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [character, setCharacter] = useState('');
  const [frame, setFrame] = useState('');
  const [background, setBackground] = useState('');
  const [title, setTitle] = useState('');
  const [nameColor, setNameColor] = useState('#D4AF37');
  const [effect, setEffect] = useState('');
  const [bio, setBio] = useState('');
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setCharacter(profile.avatar_character);
    setFrame(profile.current_frame);
    setBackground(profile.current_background);
    setTitle(profile.current_title || '');
    setNameColor(profile.name_color);
    setEffect(profile.profile_effect);
    setBio(profile.bio || '');
    setFullName(profile.full_name || '');
  }, [profile]);

  async function handleSave() {
    setSaving(true);
    try {
      await update({
        avatar_character: character,
        current_frame: frame,
        current_background: background,
        current_title: title || undefined,
        name_color: nameColor,
        profile_effect: effect,
        bio,
        full_name: fullName
      });
      setCustomizeOpen(false);
    } finally {
      setSaving(false);
    }
  }

  if (!profile) {
    return (
      <>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-10 text-white/40">جارِ التحميل...</main>
      </>
    );
  }

  const accuracy = stats && stats.total_answered > 0 ? Math.round((stats.total_correct / stats.total_answered) * 100) : 0;
  const characterPreview = byType('character').find((c) => c.key === profile.avatar_character)?.preview || '🎓';

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <Card className="mb-6 relative overflow-hidden">
          {profile.profile_effect === 'glow' && (
            <div className="absolute inset-0 -z-10 animate-glow bg-gold/5 blur-2xl" />
          )}
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  'size-20 rounded-2xl flex items-center justify-center text-4xl glass-gold',
                  profile.current_frame === 'gold' && 'ring-2 ring-gold shadow-gold'
                )}
              >
                {characterPreview}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold" style={{ color: profile.name_color }}>
                    {profile.username}
                  </h1>
                  {profile.current_title && <span className="text-xs text-gold/70 glass-gold px-2 py-0.5 rounded-full">{profile.current_title}</span>}
                </div>
                {profile.full_name && <p className="text-white/50 text-sm">{profile.full_name}</p>}
                <p className="text-white/30 text-xs mt-1">
                  عضو منذ {new Date(profile.created_at).toLocaleDateString('ar-SA')}
                  {profile.gender && ` · ${genderLabel[profile.gender]}`}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
              <Pencil className="size-4" />
              تخصيص الملف
            </Button>
          </div>
          {profile.bio && <p className="text-white/60 text-sm mt-4 max-w-xl">{profile.bio}</p>}
        </Card>

        {/* Core gamification stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <Trophy className="size-5 text-gold mb-2" />
            <div className="text-xl font-bold">{profile.level}</div>
            <div className="text-white/40 text-xs">المستوى</div>
          </Card>
          <Card>
            <Sparkles className="size-5 text-gold mb-2" />
            <div className="text-xl font-bold">{profile.prestige}</div>
            <div className="text-white/40 text-xs">الأبراستيج</div>
          </Card>
          <Card>
            <Target className="size-5 text-gold mb-2" />
            <div className="text-xl font-bold">{profile.xp}</div>
            <div className="text-white/40 text-xs">نقاط الخبرة (XP)</div>
          </Card>
          <Card>
            <Coins className="size-5 text-gold mb-2" />
            <div className="text-xl font-bold">{profile.alpha_coins}</div>
            <div className="text-white/40 text-xs">عملات ألفا</div>
          </Card>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <Flame className="size-5 text-orange-400 mb-2" />
            <div className="text-xl font-bold">{profile.study_streak}</div>
            <div className="text-white/40 text-xs">التتابع الحالي</div>
          </Card>
          <Card>
            <div className="text-xl font-bold mb-2">🏅</div>
            <div className="text-xl font-bold">{profile.longest_streak}</div>
            <div className="text-white/40 text-xs">أطول تتابع</div>
          </Card>
          <Card>
            <div className="text-xl font-bold mb-2">📊</div>
            <div className="text-xl font-bold">{profile.alpha_score}%</div>
            <div className="text-white/40 text-xs">Alpha Score</div>
          </Card>
          <Card>
            <div className="text-xl font-bold mb-2">✅</div>
            <div className="text-xl font-bold">{accuracy}%</div>
            <div className="text-white/40 text-xs">نسبة الدقة</div>
          </Card>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-6 text-center">
          <Card>
            <div className="text-lg font-bold">{stats?.total_answered ?? 0}</div>
            <div className="text-white/40 text-xs">أسئلة محلولة</div>
          </Card>
          <Card>
            <div className="text-lg font-bold text-emerald-400">{stats?.total_correct ?? 0}</div>
            <div className="text-white/40 text-xs">إجابات صحيحة</div>
          </Card>
          <Card>
            <div className="text-lg font-bold text-red-400">{stats?.total_wrong ?? 0}</div>
            <div className="text-white/40 text-xs">إجابات خاطئة</div>
          </Card>
        </div>

        <Card className="mb-6">
          <h3 className="font-semibold mb-4">النشاط الأسبوعي</h3>
          <ProgressChart data={dashboardStats.weekly} height={120} />
        </Card>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="size-4 text-emerald-400" />
              أقوى موضوع
            </h3>
            {dashboardStats.strongest[0] ? (
              <p className="text-white/70">
                {dashboardStats.strongest[0].section_title} — {dashboardStats.strongest[0].accuracy}%
              </p>
            ) : (
              <p className="text-white/30 text-sm">لا توجد بيانات كافية بعد</p>
            )}
          </Card>
          <Card>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingDown className="size-4 text-red-400" />
              أضعف موضوع
            </h3>
            {dashboardStats.weakest[0] ? (
              <p className="text-white/70">
                {dashboardStats.weakest[0].section_title} — {dashboardStats.weakest[0].accuracy}%
              </p>
            ) : (
              <p className="text-white/30 text-sm">لا توجد بيانات كافية بعد</p>
            )}
          </Card>
        </div>
      </main>

      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="تخصيص الملف الشخصي" wide>
        {cosmeticsLoading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : (
          <div className="flex flex-col gap-5">
            <Input label="الاسم الكامل (اختياري)" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Textarea label="نبذة تعريفية" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} />

            <div>
              <span className="text-sm text-white/70 mb-2 block">الشخصية</span>
              <div className="flex flex-wrap gap-2">
                {byType('character').map((c) => (
                  <button
                    key={c.key}
                    disabled={c.min_level > profile.level}
                    onClick={() => setCharacter(c.key)}
                    className={cn(
                      'size-12 rounded-xl flex items-center justify-center text-xl border transition-colors disabled:opacity-30',
                      character === c.key ? 'border-gold bg-gold/10' : 'border-white/10'
                    )}
                    title={c.min_level > profile.level ? `يفتح عند المستوى ${c.min_level}` : c.label}
                  >
                    {c.preview}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-sm text-white/70 mb-2 block">الإطار</span>
              <div className="flex flex-wrap gap-2">
                {byType('frame').map((f) => (
                  <button
                    key={f.key}
                    disabled={f.min_level > profile.level}
                    onClick={() => setFrame(f.key)}
                    className={cn(
                      'px-3 h-9 rounded-lg text-xs border transition-colors disabled:opacity-30',
                      frame === f.key ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-white/60'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-sm text-white/70 mb-2 block">اللقب</span>
              <div className="flex flex-wrap gap-2">
                {byType('title').map((t) => (
                  <button
                    key={t.key}
                    disabled={t.min_level > profile.level}
                    onClick={() => setTitle(t.label)}
                    className={cn(
                      'px-3 h-9 rounded-lg text-xs border transition-colors disabled:opacity-30',
                      title === t.label ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-white/60'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-sm text-white/70 mb-2 block">لون الاسم</span>
              <input type="color" value={nameColor} onChange={(e) => setNameColor(e.target.value)} className="h-10 w-20 rounded-lg bg-transparent" />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setCustomizeOpen(false)}>
                إلغاء
              </Button>
              <Button onClick={handleSave} loading={saving}>
                حفظ
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

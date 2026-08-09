import Link from 'next/link';
import { ArrowLeft, Brain, Target, TrendingUp, Flame, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const features = [
  { icon: Brain, title: 'بنك أسئلة ضخم', desc: 'مئات الأسئلة الكمية المجمعة من مجتمع ألفا، مصنّفة حسب القسم والصعوبة.' },
  { icon: Target, title: 'ملف الأخطاء', desc: 'كل سؤال تخطئ فيه يُحفظ تلقائياً لتراجعه لاحقاً حتى تتقنه.' },
  { icon: TrendingUp, title: 'إحصائيات دقيقة', desc: 'تابع نسبة إجاباتك الصحيحة، أضعف نقاطك، وتقدمك أسبوعياً وشهرياً.' },
  { icon: Flame, title: 'التتابع اليومي', desc: 'حدد هدفك اليومي وحافظ على تتابع أيام التدريب المتواصلة.' },
  { icon: Search, title: 'بحث متقدم', desc: 'ابحث عن الأسئلة حسب النص، الوسم، الصعوبة، أو القسم بسهولة.' },
  { icon: ShieldCheck, title: 'مراجعة ذكية', desc: 'اختبارات مولّدة تلقائياً من أخطائك السابقة لتقوية نقاط الضعف.' }
];

export default function LandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'ألفا قدرات',
    description: 'منصة تعليمية مستقلة من مجتمع ألفا لتدريب طلاب القدرات على أسئلة القدرات الكمية',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://alphaqudrat.com'
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main id="main-content" className="min-h-screen overflow-hidden">
      {/* Nav */}
      <nav className="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
        <span className="text-xl font-bold text-gradient-gold">ألفا قدرات</span>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">تسجيل الدخول</Button>
          </Link>
          <Link href="/register">
            <Button size="sm">إنشاء حساب</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center px-6 pt-20 pb-28 relative">
        <div className="absolute inset-0 -z-10 animate-glow">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gold/10 blur-[120px] rounded-full" />
        </div>

        <span className="inline-block glass-gold text-gold text-xs px-4 py-1.5 rounded-full mb-6">
          مبادرة تعليمية من مجتمع ألفا — غير تابعة لهيئة قياس
        </span>

        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6 animate-fade-up">
          تدرّب على <span className="text-gradient-gold">القدرة الكمية</span>
          <br /> بأسلوب راقٍ واحترافي
        </h1>

        <p className="text-white/60 text-lg max-w-2xl mx-auto mb-10 animate-fade-up" style={{ animationDelay: '0.1s' }}>
          منصة ألفا قدرات تجمع أسئلة القدرات الكمية من مجتمع ألفا في تجربة تدريب نظيفة،
          ذكية، وتُركّز على نقاط ضعفك الحقيقية.
        </p>

        <div className="flex items-center justify-center gap-4 animate-fade-up" style={{ animationDelay: '0.2s' }}>
          <Link href="/register">
            <Button size="lg">
              ابدأ التدريب الآن
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <Link href="/sections">
            <Button size="lg" variant="outline">استعرض الأقسام</Button>
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-4xl mx-auto grid grid-cols-3 gap-4 px-6 mb-28">
        {[
          { label: 'سؤال تدريبي', value: '+2000' },
          { label: 'طالب مسجّل', value: '+10K' },
          { label: 'قسم كمي', value: '12' }
        ].map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-3xl font-extrabold text-gradient-gold">{s.value}</div>
            <div className="text-white/40 text-sm mt-1">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-28">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">
          كل ما تحتاجه لإتقان <span className="text-gradient-gold">القدرة الكمية</span>
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f) => (
            <Card key={f.title}>
              <div className="size-11 rounded-xl glass-gold flex items-center justify-center mb-4">
                <f.icon className="size-5 text-gold" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="max-w-3xl mx-auto px-6 pb-28 text-center">
        <h2 className="text-2xl font-bold mb-4">عن ألفا قدرات</h2>
        <p className="text-white/50 leading-relaxed">
          ألفا قدرات منصة تعليمية مستقلة أنشأها مجتمع ألفا على تيليجرام لمساعدة الطلاب على
          التدرب على أسئلة القدرة الكمية المجمعة من المجتمع. الغرض من المنصة تعليمي بحت،
          وهي غير تابعة لهيئة تقويم التعليم والتدريب (قياس) ولا لأي جهة رسمية.
        </p>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-6 pb-24 text-center">
        <div className="glass-gold rounded-3xl p-10">
          <h2 className="text-2xl font-bold mb-3">جاهز ترفع مستواك في الكمي؟</h2>
          <p className="text-white/50 mb-8">أنشئ حسابك الآن مجاناً وابدأ أول جلسة تدريب.</p>
          <Link href="/register">
            <Button size="lg">إنشاء حساب مجاني</Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] py-8 text-center text-white/30 text-sm">
        © {new Date().getFullYear()} ألفا قدرات — مبادرة مجتمعية تعليمية غير رسمية
      </footer>
      </main>
    </>
  );
}

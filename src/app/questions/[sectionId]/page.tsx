'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useQuestionEngine } from '@/hooks/useQuestionEngine';
import { useFavorites } from '@/hooks/useFavorites';
import { useFlagQuestion } from '@/hooks/useFlagQuestion';
import { useAlphaBot } from '@/hooks/useAlphaBot';
import { QuestionCard } from '@/components/question/QuestionCard';
import { AlphaBotToast } from '@/components/gamification/AlphaBotToast';

const SMART_REVIEW_KEY = 'alpha_qudrat_smart_review_queue';

export default function QuestionsPage() {
  const { sectionId } = useParams<{ sectionId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const mode = searchParams.get('mode');
  const mistakesOnly = mode === 'review';
  const isSmart = mode === 'smart';

  // Smart Review question set is handed off via sessionStorage by the
  // /review setup page (Phase 3) — a bounded, already-validated list of
  // question ids, not something reconstructed from the URL.
  const [smartIds, setSmartIds] = useState<string[] | null>(null);
  useEffect(() => {
    if (!isSmart) return;
    try {
      const raw = sessionStorage.getItem(SMART_REVIEW_KEY);
      setSmartIds(raw ? JSON.parse(raw) : []);
    } catch {
      setSmartIds([]);
    }
  }, [isSmart]);

  const engine = useQuestionEngine({
    sectionId: mistakesOnly || isSmart ? undefined : sectionId,
    mistakesOnly,
    questionIds: isSmart ? smartIds || undefined : undefined,
    autoContinue: !mistakesOnly && !isSmart
  });

  const { favoriteIds, toggleFavorite } = useFavorites();
  const { flaggedIds, flagQuestion } = useFlagQuestion();
  const { message: botMessage, visible: botVisible, trigger: triggerBot } = useAlphaBot();
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Alpha Bot: fires right after an answer is revealed, motivational
  // for correct / constructive for wrong — never explains the answer.
  useEffect(() => {
    if (!engine.revealed || !engine.current || !engine.selectedChoiceId) return;
    const choice = engine.current.choices?.find((c) => c.id === engine.selectedChoiceId);
    if (choice) triggerBot(choice.is_correct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine.revealed]);

  // Keyboard shortcuts: 1-4 select a choice, arrows navigate, B bookmarks,
  // F flags, Ctrl+F toggles fullscreen. Ignored while typing in a field
  // (not applicable on this page, but kept defensive for future reuse).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!engine.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (!engine.revealed && ['1', '2', '3', '4'].includes(e.key)) {
        const choices = [...(engine.current.choices || [])].sort((a, b) => a.order_index - b.order_index);
        const choice = choices[Number(e.key) - 1];
        if (choice) engine.selectChoice(choice.id);
        return;
      }

      if (e.key === 'ArrowLeft' && !engine.isLast && engine.revealed) engine.next();
      if (e.key === 'ArrowRight' && !engine.isFirst) engine.previous();
      if (e.key.toLowerCase() === 'b') toggleFavorite(engine.current.id);
      if (e.key.toLowerCase() === 'f' && !e.ctrlKey) flagQuestion(engine.current.id);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, toggleFullscreen, toggleFavorite, flagQuestion]);

  const stillResolvingSmartQueue = isSmart && smartIds === null;

  if (engine.loading || stillResolvingSmartQueue) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-gold" />
      </div>
    );
  }

  if (engine.total === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white/50 gap-4">
        <p>
          {mistakesOnly
            ? 'لا توجد أخطاء محفوظة حالياً — أحسنت!'
            : isSmart
              ? 'لم يتم العثور على أسئلة لهذه المراجعة.'
              : 'لا توجد أسئلة منشورة في هذا القسم بعد.'}
        </p>
        <button onClick={() => router.push('/dashboard')} className="text-gold text-sm hover:underline">
          العودة للرئيسية
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10">
      {engine.current && (
        <QuestionCard
          question={engine.current}
          index={engine.index}
          total={engine.total}
          elapsed={engine.elapsed}
          selectedChoiceId={engine.selectedChoiceId}
          revealed={engine.revealed}
          isFirst={engine.isFirst}
          isLast={engine.isLast}
          onSelect={engine.selectChoice}
          onNext={engine.next}
          onPrevious={engine.previous}
          isFavorite={favoriteIds.has(engine.current.id)}
          onToggleFavorite={() => toggleFavorite(engine.current!.id)}
          isFlagged={flaggedIds.has(engine.current.id)}
          onFlag={() => flagQuestion(engine.current!.id)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      )}
      <AlphaBotToast message={botMessage} visible={botVisible} />
    </main>
  );
}

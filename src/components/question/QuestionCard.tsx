'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { Check, X, Clock, ChevronRight, ChevronLeft, Star, Flag, Maximize, Minimize } from 'lucide-react';
import type { Question } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { cn, formatTime } from '@/lib/utils';

const difficultyLabel: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const difficultyColor: Record<string, string> = {
  easy: 'text-emerald-400 bg-emerald-400/10',
  medium: 'text-gold bg-gold/10',
  hard: 'text-red-400 bg-red-400/10'
};

interface Props {
  question: Question;
  index: number;
  total: number;
  elapsed: number;
  selectedChoiceId: string | null;
  revealed: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSelect: (choiceId: string) => void;
  onNext: () => void;
  onPrevious: () => void;
  // Phase 3 additions — all optional so any earlier caller keeps working
  // unchanged if it doesn't pass them.
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  isFlagged?: boolean;
  onFlag?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export function QuestionCard({
  question,
  index,
  total,
  elapsed,
  selectedChoiceId,
  revealed,
  isFirst,
  isLast,
  onSelect,
  onNext,
  onPrevious,
  isFavorite,
  onToggleFavorite,
  isFlagged,
  onFlag,
  isFullscreen,
  onToggleFullscreen
}: Props) {
  const choices = [...(question.choices || [])].sort((a, b) => a.order_index - b.order_index);
  const correctChoice = choices.find((c) => c.is_correct);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden mb-6">
        <motion.div
          className="h-full bg-gold-gradient"
          animate={{ width: `${((index + 1) / total) * 100}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      <div className="flex items-center justify-between mb-4 text-sm text-white/50">
        <span>
          سؤال {index + 1} من {total}
        </span>
        <div className="flex items-center gap-3">
          <span className={cn('px-2.5 py-0.5 rounded-full text-xs', difficultyColor[question.difficulty])}>
            {difficultyLabel[question.difficulty]}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" />
            {formatTime(elapsed)}
          </span>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={!!isFavorite}
              aria-label="إضافة للمفضلة"
              title="إضافة للمفضلة (B)"
              className={cn('hover:text-gold transition-colors', isFavorite && 'text-gold')}
            >
              <Star className="size-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          )}
          {onFlag && (
            <button
              type="button"
              onClick={onFlag}
              disabled={isFlagged}
              aria-pressed={!!isFlagged}
              aria-label="الإبلاغ عن مشكلة في السؤال"
              title="إبلاغ عن مشكلة (F)"
              className={cn('hover:text-red-400 transition-colors disabled:opacity-40', isFlagged && 'text-red-400')}
            >
              <Flag className="size-4" fill={isFlagged ? 'currentColor' : 'none'} />
            </button>
          )}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label="ملء الشاشة"
              title="ملء الشاشة (Ctrl+F)"
              className="hover:text-gold transition-colors"
            >
              {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.3 }}
          className="glass rounded-2xl p-6 md:p-8"
        >
          <p className="text-lg leading-relaxed mb-6">{question.body}</p>

          {question.image_url && (
            <div className="relative w-full h-56 mb-6 rounded-xl overflow-hidden border border-white/10">
              <Image src={question.image_url} alt="سؤال" fill className="object-contain" />
            </div>
          )}

          <div className="flex flex-col gap-3" role="radiogroup" aria-label="خيارات الإجابة">
            {choices.map((choice, i) => {
              const isSelected = selectedChoiceId === choice.id;
              const showCorrect = revealed && choice.is_correct;
              const showWrong = revealed && isSelected && !choice.is_correct;

              return (
                <button
                  key={choice.id}
                  disabled={revealed}
                  onClick={() => onSelect(choice.id)}
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`الخيار ${i + 1}: ${choice.body}`}
                  className={cn(
                    'flex items-center justify-between text-right px-5 py-4 rounded-xl border transition-all duration-200',
                    'border-white/10 bg-white/[0.02] hover:border-gold/30 hover:bg-white/[0.04]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50',
                    isSelected && !revealed && 'border-gold/50 bg-gold/[0.06]',
                    showCorrect && 'border-emerald-400/50 bg-emerald-400/10',
                    showWrong && 'border-red-400/50 bg-red-400/10',
                    revealed && 'cursor-default'
                  )}
                >
                  <span>{choice.body}</span>
                  {showCorrect && <Check className="size-5 text-emerald-400" />}
                  {showWrong && <X className="size-5 text-red-400" />}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {revealed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-6 pt-6 border-t border-white/10"
              >
                <h4 className="text-sm font-semibold text-gold mb-2">الشرح</h4>
                <p className="text-white/60 text-sm leading-relaxed">{question.explanation}</p>
                {question.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {question.tags.map((tag) => (
                      <span key={tag} className="text-xs px-2.5 py-1 rounded-full bg-white/[0.05] text-white/50">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between mt-6">
        <Button variant="ghost" size="sm" onClick={onPrevious} disabled={isFirst} aria-label="السؤال السابق">
          <ChevronRight className="size-4" />
          السابق
        </Button>
        <Button size="sm" onClick={onNext} disabled={isLast || !revealed} aria-label="السؤال التالي">
          التالي
          <ChevronLeft className="size-4" />
        </Button>
      </div>

      <p className="text-center text-white/20 text-xs mt-4" aria-hidden="true">
        اختصارات: 1-4 للاختيار · ← → للتنقل · B للمفضلة · F للإبلاغ
      </p>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import type { Section } from '@/types/database';

interface Props {
  section: Section;
  progress: { total: number; solved: number; percent: number };
  index: number;
}

export function SectionCard({ section, progress, index }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
    >
      <Link href={`/questions/${section.id}`} className="block group">
        <div className="glass rounded-2xl p-6 h-full transition-all duration-300 group-hover:border-gold/30 group-hover:shadow-gold-sm">
          <div className="flex items-start justify-between mb-4">
            <span className="text-3xl">{section.icon || '📘'}</span>
            {progress.percent === 100 && progress.total > 0 && (
              <span className="text-xs text-emerald-400 bg-emerald-400/10 px-2.5 py-0.5 rounded-full">مكتمل</span>
            )}
          </div>

          <h3 className="font-semibold text-lg mb-1">{section.title}</h3>
          {section.description && (
            <p className="text-white/40 text-sm mb-4 line-clamp-2">{section.description}</p>
          )}

          <div className="flex items-center justify-between text-xs text-white/40 mb-2">
            <span>
              {progress.solved} / {progress.total} سؤال
            </span>
            <span className="text-gold">{progress.percent}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div className="h-full bg-gold-gradient transition-all duration-500" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

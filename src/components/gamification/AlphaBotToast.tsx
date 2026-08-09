'use client';

import { AnimatePresence, motion } from 'framer-motion';

interface Props {
  message: string | null;
  visible: boolean;
}

// Slides in from the side after each submitted answer. Only ever
// shows admin-authored motivational/constructive text (bot_messages
// table) — never a solution explanation; that's a hard rule enforced
// by what the underlying RPC (get_bot_message) is allowed to return.
export function AlphaBotToast({ message, visible }: Props) {
  return (
    <AnimatePresence>
      {visible && message && (
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-24 left-4 z-40 max-w-xs glass-gold rounded-2xl p-4 shadow-gold-sm hidden md:block"
        >
          <div className="flex items-start gap-2.5">
            <span className="text-xl shrink-0">🤖</span>
            <div>
              <div className="text-gold text-xs font-semibold mb-1">Alpha Bot</div>
              <p className="text-white/80 text-sm">{message}</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

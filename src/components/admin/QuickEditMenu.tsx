'use client';

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface QuickEditAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}

interface Props {
  children: React.ReactNode;
  actions: QuickEditAction[];
  enabled?: boolean; // Quick Edit Mode toggle — super admin only, gated by the caller
  className?: string;
}

const LONG_PRESS_MS = 500;

// Wraps any admin-manageable item card. Desktop: right-click opens the
// menu. Mobile: long-press. When `enabled`, the wrapped content shows
// a subtle gold outline on hover — visible only to whoever renders
// this component, which callers gate to the super admin already (see
// ShopManager for the reference implementation).
export function QuickEditMenu({ children, actions, enabled = true, className }: Props) {
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openAt(x: number, y: number) {
    if (!enabled) return;
    setMenuPos({ x, y });
  }

  function handleContextMenu(e: React.MouseEvent) {
    if (!enabled) return;
    e.preventDefault();
    openAt(e.clientX, e.clientY);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (!enabled) return;
    const touch = e.touches[0];
    pressTimer.current = setTimeout(() => openAt(touch.clientX, touch.clientY), LONG_PRESS_MS);
  }

  function clearPressTimer() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  }

  return (
    <>
      <div
        className={cn(enabled && 'transition-shadow hover:ring-1 hover:ring-gold/40 hover:ring-offset-2 hover:ring-offset-background rounded-2xl', className)}
        onContextMenu={handleContextMenu}
        onTouchStart={handleTouchStart}
        onTouchEnd={clearPressTimer}
        onTouchMove={clearPressTimer}
      >
        {children}
      </div>

      {menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            <motion.div className="fixed inset-0 z-[70]" onClick={() => setMenuPos(null)} onContextMenu={(e) => e.preventDefault()}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.12 }}
                style={{ position: 'fixed', top: menuPos.y, left: menuPos.x }}
                className="glass rounded-xl p-1.5 min-w-40 shadow-gold-sm z-[71]"
                onClick={(e) => e.stopPropagation()}
              >
                {actions.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => {
                      a.onClick();
                      setMenuPos(null);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-right hover:bg-white/5',
                      a.danger ? 'text-red-400' : 'text-white/70'
                    )}
                  >
                    {a.icon}
                    {a.label}
                  </button>
                ))}
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  images: string[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function ImageLightbox({ images, index, onClose, onNavigate }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index < images.length - 1) onNavigate(index + 1);
      if (e.key === 'ArrowRight' && index > 0) onNavigate(index - 1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onNavigate]);

  if (images.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 left-4 text-white/70 hover:text-white">
        <X className="size-6" />
      </button>

      {index < images.length - 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(index + 1);
          }}
          className="absolute right-4 text-white/60 hover:text-white"
        >
          <ChevronRight className="size-8" />
        </button>
      )}
      {index > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(index - 1);
          }}
          className="absolute left-4 text-white/60 hover:text-white"
        >
          <ChevronLeft className="size-8" />
        </button>
      )}

      <div className="relative w-[90vw] h-[85vh]" onClick={(e) => e.stopPropagation()}>
        <Image src={images[index]} alt="صورة" fill className="object-contain" />
      </div>

      <div className="absolute bottom-4 text-white/40 text-xs">
        {index + 1} / {images.length}
      </div>
    </div>
  );
}

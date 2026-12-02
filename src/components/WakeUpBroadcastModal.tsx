import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, Radio, Sparkles, Sun } from 'lucide-react';
import { WakeUpBroadcastSlide } from '../types';
import { getWakeUpBroadcastSlides } from '../lib/cradleProps';

interface Props {
  onComplete: () => void;
  slides?: readonly WakeUpBroadcastSlide[];
  headerLabel?: string;
  closeAriaLabel?: string;
  completionLabel?: string;
}

const SLIDE_ACCENTS: Record<
  WakeUpBroadcastSlide['accent'],
  { border: string; text: string; Icon: React.FC<{ className?: string }> }
> = {
  cyan: { border: 'border-neon-cyan', text: 'text-neon-cyan', Icon: Radio },
  green: { border: 'border-neon-green', text: 'text-neon-green', Icon: Sun },
  magenta: { border: 'border-neon-magenta', text: 'text-neon-magenta', Icon: Sparkles },
};

export const WakeUpBroadcastModal: React.FC<Props> = ({
  onComplete,
  slides: customSlides,
  headerLabel = 'WAKE-UP BROADCAST · 4/4 SEALS',
  closeAriaLabel = 'Close Wake-Up Broadcast',
  completionLabel = 'Return to Cradle',
}) => {
  const slides = customSlides && customSlides.length > 0 ? customSlides : getWakeUpBroadcastSlides();
  const [slideIndex, setSlideIndex] = useState(0);
  const currentSlide = slides[slideIndex] ?? slides[0];
  const isLastSlide = slideIndex >= slides.length - 1;
  const style = SLIDE_ACCENTS[currentSlide.accent];
  const SlideIcon = style.Icon;

  const handleAdvance = () => {
    if (isLastSlide) {
      onComplete();
    } else {
      setSlideIndex((prev) => prev + 1);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (slideIndex >= slides.length - 1) {
          onComplete();
        } else {
          setSlideIndex((prev) => prev + 1);
        }
      } else if (e.key === 'ArrowLeft' && slideIndex > 0) {
        e.preventDefault();
        setSlideIndex((prev) => prev - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slideIndex, slides.length, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wake-up-headline"
      className="fixed inset-0 z-[110] bg-gb-0/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 font-mono"
    >
      <div
        className={`max-w-md w-full bg-gb-1 border-2 ${style.border} p-4 sm:p-6 gb-border dither relative flex flex-col gap-3.5 sm:gap-4`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-gb-3/40 pb-2.5 text-[11px] sm:text-xs">
          <div className="flex items-center gap-1.5 font-bold text-neon-green truncate">
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>{headerLabel}</span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            aria-label={closeAriaLabel}
            className="px-2 py-0.5 border border-gb-3/60 bg-gb-0 text-gb-2 hover:text-neon-cyan hover:border-neon-cyan text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors shrink-0"
          >
            Close [Esc]
          </button>
        </div>

        <motion.div
          key={currentSlide.id}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.16 }}
          className="bg-gb-0 border border-gb-3 p-3.5 sm:p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-gb-2">
            <span className="font-bold truncate">{currentSlide.sender}</span>
            <span className="tabular-nums shrink-0">{currentSlide.timestamp}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 border ${style.border} bg-gb-1/50 flex items-center justify-center shrink-0`}
            >
              <SlideIcon className={`w-4 h-4 ${style.text}`} />
            </div>
            <h2
              id="wake-up-headline"
              className={`text-base sm:text-lg font-black italic uppercase tracking-tight leading-snug ${style.text}`}
            >
              {currentSlide.headline}
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-gb-3 font-sans leading-relaxed">
            {currentSlide.body}
          </p>

          <p className="text-xs text-gb-2 font-sans leading-snug border-t border-gb-3/25 pt-2">
            {currentSlide.subtext}
          </p>
        </motion.div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div
            className="flex items-center gap-1.5"
            aria-label={`Broadcast ${slideIndex + 1} of ${slides.length}`}
          >
            {slides.map((slide, idx) => (
              <span
                key={slide.id}
                className={`inline-block h-2 transition-all ${
                  idx === slideIndex
                    ? 'w-6 bg-neon-green border border-neon-green'
                    : idx < slideIndex
                      ? 'w-2.5 bg-neon-cyan border border-neon-cyan'
                      : 'w-2.5 bg-gb-0 border border-gb-3/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className="min-h-10 px-4 py-2 bg-gb-3 text-gb-0 hover:bg-neon-green font-black italic uppercase tracking-wider text-xs sm:text-sm transition-colors flex items-center gap-1.5 gb-border-sm"
          >
            <span>{isLastSlide ? completionLabel : 'Next Signal'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

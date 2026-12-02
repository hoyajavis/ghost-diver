import React from 'react';
import { NumberPad } from '../NumberPad';

export interface StructuredSlotInputProps {
  slotInput: { num: string; den: string };
  slotFocus: 'num' | 'den';
  setSlotFocus: React.Dispatch<React.SetStateAction<'num' | 'den'>>;
  setSlotInput: React.Dispatch<React.SetStateAction<{ num: string; den: string }>>;
  onSubmit: () => void;
  disabled?: boolean;
  prefix?: string;
  separator: string;
  suffix?: string;
  firstSlotLabel: string;
  secondSlotLabel: string;
  firstSlotWidthClass?: string;
  secondSlotClassName?: string;
  allowDecimalOnFirst?: boolean;
  allowNegative?: boolean;
}

export const StructuredSlotInput: React.FC<StructuredSlotInputProps> = ({
  slotInput,
  slotFocus,
  setSlotFocus,
  setSlotInput,
  onSubmit,
  disabled = false,
  prefix,
  separator,
  suffix,
  firstSlotLabel,
  secondSlotLabel,
  firstSlotWidthClass = 'w-16 lg:w-20',
  secondSlotClassName = 'w-16 lg:w-20 h-9 lg:h-11 text-lg lg:text-xl',
  allowDecimalOnFirst = false,
  allowNegative = true,
}) => {
  const handlePadSubmit = () => {
    if (slotFocus === 'num' && slotInput.num.length > 0 && slotInput.den.length === 0) {
      setSlotFocus('den');
      return;
    }
    onSubmit();
  };

  return (
    <>
      <div className="min-h-[68px] lg:min-h-[92px] flex items-center gap-2">
        <div className="flex-1 flex items-center justify-center gap-1.5 font-mono">
          {prefix && <span className="text-lg lg:text-2xl font-bold text-gb-3">{prefix}</span>}
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={firstSlotLabel}
            onClick={() => !disabled && setSlotFocus('num')}
            onKeyDown={(e) => {
              if (!disabled && (e.key === 'Enter' || e.key === ' ')) setSlotFocus('num');
            }}
            className={`${firstSlotWidthClass} h-9 lg:h-11 bg-gb-0 border-2 ${
              slotFocus === 'num' ? 'border-neon-cyan text-neon-cyan' : 'border-gb-3 text-gb-3'
            } text-lg lg:text-xl text-center flex items-center justify-center gb-border-sm cursor-pointer transition-colors`}
          >
            {slotInput.num ||
              (slotFocus === 'num' ? <span className="opacity-30 animate-pulse">_</span> : '')}
          </div>
          <span className="text-lg lg:text-2xl font-bold text-gb-3">{separator}</span>
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={secondSlotLabel}
            onClick={() => !disabled && setSlotFocus('den')}
            onKeyDown={(e) => {
              if (!disabled && (e.key === 'Enter' || e.key === ' ')) setSlotFocus('den');
            }}
            className={`${secondSlotClassName} bg-gb-0 border-2 ${
              slotFocus === 'den' ? 'border-neon-cyan text-neon-cyan' : 'border-gb-3 text-gb-3'
            } text-center flex items-center justify-center gb-border-sm cursor-pointer transition-colors`}
          >
            {slotInput.den ||
              (slotFocus === 'den' ? <span className="opacity-30 animate-pulse">_</span> : '')}
          </div>
          {suffix && <span className="text-lg lg:text-2xl font-bold text-gb-3">{suffix}</span>}
        </div>
        <div className="flex flex-col gap-1 justify-center">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setSlotFocus((prev) => (prev === 'num' ? 'den' : 'num'))}
            className="min-w-11 min-h-9 lg:min-h-11 px-2 bg-gb-0 border border-gb-3 flex items-center justify-center hover:bg-gb-2 hover:text-gb-0 transition-colors text-[10px] font-bold disabled:opacity-40"
          >
            SWAP
          </button>
        </div>
      </div>
      <NumberPad
        onKeyPress={(k) => setSlotInput((prev) => ({ ...prev, [slotFocus]: prev[slotFocus] + k }))}
        onDelete={() =>
          setSlotInput((prev) => ({ ...prev, [slotFocus]: prev[slotFocus].slice(0, -1) }))
        }
        onSubmit={handlePadSubmit}
        allowDecimal={allowDecimalOnFirst && slotFocus === 'num'}
        allowNegative={allowNegative}
        disabled={disabled}
      />
    </>
  );
};

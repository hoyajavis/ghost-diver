import React, { useState } from 'react';
import { Info, X } from 'lucide-react';
import { OnboardingCalloutId } from '../types';
import { ONBOARDING_CALLOUTS } from '../lib/crewRequests';

export interface OnboardingCalloutProps {
  calloutId: OnboardingCalloutId;
  seenCallouts?: readonly OnboardingCalloutId[];
  onDismiss?: (calloutId: OnboardingCalloutId) => void;
  accent?: 'cyan' | 'amber' | 'magenta' | 'purple';
  className?: string;
}

const ACCENT_CLASSES: Record<'cyan' | 'amber' | 'magenta' | 'purple', { border: string; text: string }> = {
  cyan: { border: 'border-neon-cyan/60', text: 'text-neon-cyan' },
  amber: { border: 'border-amber-400/60', text: 'text-amber-300' },
  magenta: { border: 'border-neon-magenta/60', text: 'text-neon-magenta' },
  purple: { border: 'border-purple-400/60', text: 'text-purple-300' },
};

export const OnboardingCallout: React.FC<OnboardingCalloutProps> = ({
  calloutId,
  seenCallouts,
  onDismiss,
  accent,
  className = '',
}) => {
  const [locallyDismissedId, setLocallyDismissedId] = useState<OnboardingCalloutId | null>(null);

  const callout = Object.hasOwn(ONBOARDING_CALLOUTS, calloutId)
    ? ONBOARDING_CALLOUTS[calloutId]
    : null;
  if (!callout) return null;
  if (seenCallouts?.includes(calloutId) || locallyDismissedId === calloutId) {
    return null;
  }

  const resolvedAccent = accent ?? callout.accent;
  const accentStyle = Object.hasOwn(ACCENT_CLASSES, resolvedAccent)
    ? ACCENT_CLASSES[resolvedAccent]
    : ACCENT_CLASSES.cyan;

  const handleDismiss = () => {
    setLocallyDismissedId(calloutId);
    onDismiss?.(calloutId);
  };

  return (
    <div
      role="note"
      aria-label={`${callout.label} tip`}
      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 bg-gb-0/95 border ${accentStyle.border} text-xs font-sans ${className}`.trim()}
    >
      <div className="min-w-0 flex-1 flex items-center gap-1.5">
        <Info className={`w-3.5 h-3.5 shrink-0 ${accentStyle.text}`} aria-hidden="true" />
        <div className="min-w-0 leading-snug">
          <span
            className={`font-mono font-bold uppercase text-[10px] tracking-wider mr-1.5 ${accentStyle.text}`}
          >
            {callout.label}:
          </span>
          <span className="text-[11px] sm:text-xs text-gb-3">{callout.text}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label={`Dismiss ${callout.label} tip`}
        className="min-h-9 min-w-9 sm:min-h-10 sm:min-w-10 flex items-center justify-center shrink-0 text-gb-2 hover:text-neon-cyan transition-colors"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};

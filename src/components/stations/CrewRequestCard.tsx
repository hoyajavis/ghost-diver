import React from 'react';
import { CheckCircle2, Cpu, Database, Sparkles } from 'lucide-react';
import { CrewRequestId, PlayerStats } from '../../types';
import { CradleAccent } from '../../lib/cradleProps';
import { CrewedResidentId, getCrewRequestState } from '../../lib/crewRequests';

interface Props {
  residentId: CrewedResidentId;
  stats: PlayerStats;
  accent: CradleAccent;
  onClaim?: (requestId: CrewRequestId) => void;
}

const ACCENT_STYLES: Record<
  CradleAccent,
  { border: string; text: string; bar: string; badge: string }
> = {
  cyan: {
    border: 'border-neon-cyan/50',
    text: 'text-neon-cyan',
    bar: 'bg-neon-cyan',
    badge: 'border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan',
  },
  green: {
    border: 'border-neon-green/50',
    text: 'text-neon-green',
    bar: 'bg-neon-green',
    badge: 'border-neon-green/50 bg-neon-green/10 text-neon-green',
  },
  amber: {
    border: 'border-amber-400/50',
    text: 'text-amber-300',
    bar: 'bg-amber-400',
    badge: 'border-amber-400/50 bg-amber-400/10 text-amber-300',
  },
  purple: {
    border: 'border-purple-400/50',
    text: 'text-purple-300',
    bar: 'bg-purple-400',
    badge: 'border-purple-400/50 bg-purple-500/10 text-purple-300',
  },
  magenta: {
    border: 'border-neon-magenta/50',
    text: 'text-neon-magenta',
    bar: 'bg-neon-magenta',
    badge: 'border-neon-magenta/50 bg-neon-magenta/10 text-neon-magenta',
  },
};

export const CrewRequestCard: React.FC<Props> = ({ residentId, stats, accent, onClaim }) => {
  const reqState = getCrewRequestState(residentId, stats);
  if (!reqState.residentArrived) {
    return null;
  }

  const style = ACCENT_STYLES[accent];
  const { activeRequest, current, target, isClaimable, isAllDone, claimedCount, totalCount } =
    reqState;
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100;

  return (
    <section
      aria-label="Crew Field Request"
      className={`bg-gb-0 border ${isClaimable ? 'border-neon-green' : style.border} p-2.5 space-y-2 tabular-nums`}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className={`font-black uppercase tracking-wider ${style.text}`}>
          Field Request · {Math.min(claimedCount + (isAllDone ? 0 : 1), totalCount)}/{totalCount}
        </span>
        {reqState.cradleUpgradeLabel && (
          <span className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase ${style.badge}`}>
            {reqState.cradleUpgradeLabel}
          </span>
        )}
      </div>

      {isAllDone ? (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-neon-green">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>All Field Requests Complete</span>
          </div>
          {reqState.storyBeat && (
            <p className="text-[11px] text-gb-2 font-sans leading-snug">
              &ldquo;{reqState.storyBeat}&rdquo;
            </p>
          )}
        </div>
      ) : activeRequest ? (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-bold text-gb-3">{activeRequest.title}</div>
              <div className="text-[11px] text-gb-2 font-sans leading-snug">
                {activeRequest.objective}
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-gb-3 shrink-0">
              {current}/{target}
            </span>
          </div>

          <div
            className="h-1.5 w-full bg-gb-1 border border-gb-3/30 overflow-hidden"
            aria-label={`Request progress ${current} of ${target}`}
          >
            <div
              className={`h-full transition-all ${isClaimable ? 'bg-neon-green' : style.bar}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2.5 text-[11px] font-mono text-gb-2">
              <span className="flex items-center gap-1 text-neon-green">
                <Database className="w-3 h-3" />+{activeRequest.rewards.shards}
              </span>
              {activeRequest.rewards.hintPacks > 0 && (
                <span className="flex items-center gap-1 text-neon-cyan">
                  <Cpu className="w-3 h-3" />+{activeRequest.rewards.hintPacks} Hint
                </span>
              )}
            </div>

            {isClaimable && onClaim ? (
              <button
                type="button"
                onClick={() => onClaim(activeRequest.id)}
                className="min-h-9 px-3 py-1 bg-neon-green text-gb-0 hover:bg-neon-cyan text-[11px] font-black uppercase tracking-wider gb-border-sm flex items-center gap-1 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Claim Reward
              </button>
            ) : null}
          </div>

          {reqState.storyBeat && (
            <p className="text-[11px] text-gb-2/90 font-sans leading-snug border-t border-gb-3/20 pt-1.5">
              &ldquo;{reqState.storyBeat}&rdquo;
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
};

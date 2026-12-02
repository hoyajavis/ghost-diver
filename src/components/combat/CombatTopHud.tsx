import React from 'react';
import { Settings } from 'lucide-react';
import { formatSectorName } from '../../lib/enemyData';

export interface CombatTopHudProps {
  diverLabel: string;
  tier: number;
  floor: number;
  isEcho: boolean;
  effectiveTier: number;
  enemyDisplayName: string;
  onOpenSystemMenu: () => void;
}

export const CombatTopHud: React.FC<CombatTopHudProps> = ({
  diverLabel,
  tier,
  floor,
  isEcho,
  effectiveTier,
  enemyDisplayName,
  onOpenSystemMenu,
}) => (
  <header className="grid grid-cols-[auto_1fr_minmax(0,1fr)] items-center gap-2 px-2.5 py-1.5 lg:px-3 lg:py-2 bg-gb-1 border-b-2 border-gb-3 shadow-lg z-10 shrink-0 tabular-nums">
    <div className="flex flex-col min-w-0">
      <span className="text-[11px] lg:text-xs text-gb-2 leading-tight">Diver</span>
      <span className="text-xs sm:text-sm font-bold truncate">{diverLabel}</span>
    </div>

    <div className="flex flex-col items-center justify-center min-w-0">
      <span className="text-[11px] lg:text-xs text-gb-2 leading-tight">Depth</span>
      <span className="text-xs sm:text-sm font-bold text-neon-cyan truncate max-w-full">
        {formatSectorName(tier)} · F{floor}
      </span>
    </div>

    <div className="flex items-center justify-end gap-1.5 lg:gap-2 min-w-0">
      <div className="flex flex-col items-end min-w-0">
        <span className="text-[11px] lg:text-xs text-gb-2 leading-tight">
          {isEcho ? `Echo · ${formatSectorName(effectiveTier)}` : 'Target'}
        </span>
        <span
          className={`text-xs sm:text-sm font-bold truncate max-w-full ${
            isEcho ? 'text-neon-cyan' : 'text-neon-magenta'
          }`}
        >
          {enemyDisplayName}
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenSystemMenu}
        aria-label="Open combat systems menu"
        className="min-h-9 min-w-9 lg:min-h-10 lg:min-w-10 flex items-center justify-center border border-gb-3 bg-gb-0 text-gb-3 hover:text-neon-cyan hover:border-neon-cyan transition-colors shrink-0"
      >
        <Settings className="w-4 h-4" />
      </button>
    </div>
  </header>
);

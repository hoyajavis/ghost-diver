import React from 'react';
import { Sprout, TreePine } from 'lucide-react';
import { CrewRequestId, PlayerStats, SectorMasteryMap } from '../../types';
import { calculateGardenRestoration } from '../../lib/loadoutChips';
import { CrewResidentStatus } from '../../lib/cradleUnlocks';
import { CrewResidentBanner } from './CrewResidentBanner';
import { CrewRequestCard } from './CrewRequestCard';

interface Props {
  lifetimeShardsExtracted: number;
  sectorMastery: SectorMasteryMap;
  resident?: CrewResidentStatus | null;
  stats?: PlayerStats;
  onClaimCrewRequest?: (requestId: CrewRequestId) => void;
}

export const GardenStation: React.FC<Props> = ({
  lifetimeShardsExtracted,
  sectorMastery,
  resident,
  stats,
  onClaimCrewRequest,
}) => {
  const restorationPercent = calculateGardenRestoration(lifetimeShardsExtracted, sectorMastery);
  const botanistClaims = stats
    ? (stats.claimedCrewRequests ?? []).filter((id) => id.startsWith('BOTANIST_')).length
    : 0;

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-black italic text-neon-green tracking-tight uppercase flex items-center gap-2 pr-10">
        <TreePine className="w-5 h-5 shrink-0" />
        The Green-Print
      </h3>
      {resident && <CrewResidentBanner resident={resident} />}
      {stats && (
        <CrewRequestCard
          residentId="BOTANIST_AI_CORE"
          stats={stats}
          accent="green"
          onClaim={onClaimCrewRequest}
        />
      )}
      <p className="text-sm text-gb-2 leading-relaxed font-sans">
        A digital-organic hybrid garden. It grows permanently with your lifetime extracted Shards and Sector Mastery—spending Shards at the Workbench never regresses restoration.
      </p>
      <div className="grid grid-cols-5 gap-2 bg-gb-0 p-4 gb-border-sm">
        {Array.from({ length: 10 }).map((_, i) => {
          const isActive = restorationPercent >= (i + 1) * 10;
          return (
            <div
              key={i}
              className={`aspect-square border flex items-center justify-center relative ${
                isActive ? 'border-neon-green bg-neon-green/10' : 'border-gb-3/15 opacity-25'
              }`}
            >
              <TreePine className={`w-5 h-5 ${isActive ? 'text-neon-green' : 'text-gb-3'}`} />
              {isActive && botanistClaims > 0 && i < botanistClaims * 3 && (
                <Sprout
                  aria-hidden="true"
                  className="w-3 h-3 text-neon-cyan absolute bottom-1 right-1"
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="text-center space-y-1 tabular-nums">
        <div className="text-xs text-neon-green font-bold uppercase tracking-wider">
          Restoration Level: {restorationPercent}%
          {botanistClaims > 0 ? ` · Flora Tier ${botanistClaims}` : ''}
        </div>
        <div className="text-[11px] text-gb-2 font-mono">
          Lifetime Extracted: {lifetimeShardsExtracted} Shards
        </div>
      </div>
    </div>
  );
};

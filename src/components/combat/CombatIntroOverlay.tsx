import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { formatSectorName, getSectorBossIntercept } from '../../lib/enemyData';

export interface CombatIntroOverlayProps {
  isIntro: boolean;
  isBossIntro: boolean;
  isEcho: boolean;
  enemyDisplayName: string;
  effectiveTier: number;
  tier: number;
  floor: number;
  onSkipIntro: () => void;
}

export const CombatIntroOverlay: React.FC<CombatIntroOverlayProps> = ({
  isIntro,
  isBossIntro,
  isEcho,
  enemyDisplayName,
  effectiveTier,
  tier,
  floor,
  onSkipIntro,
}) => (
  <AnimatePresence>
    {isIntro && (
      <motion.div
        initial={{ opacity: 0, scale: 1.3 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.5 }}
        onClick={onSkipIntro}
        role="button"
        tabIndex={0}
        aria-label="Skip battle intro"
        className="absolute inset-0 z-[100] flex items-center justify-center bg-gb-0/90 backdrop-blur-sm p-4 cursor-pointer"
      >
        <div className="text-center">
          <div className="text-4xl md:text-6xl font-bold text-neon-cyan mb-2 tracking-tight italic uppercase">
            {isBossIntro ? 'Apex Encounter' : isEcho ? 'Echo Encounter' : 'Battle Start'}
          </div>
          <div className="text-base md:text-xl text-gb-2 tracking-widest uppercase">
            {enemyDisplayName}
          </div>
          {isEcho && (
            <p className="text-xs sm:text-sm text-neon-cyan/90 leading-snug max-w-md mx-auto mt-2 font-sans normal-case">
              Echo · {formatSectorName(effectiveTier)} (+25% Bonus Shards)
            </p>
          )}
          {isBossIntro && (
            <p className="text-xs sm:text-sm text-gb-3 leading-snug max-w-md mx-auto mt-2 font-sans normal-case">
              {getSectorBossIntercept(tier, floor)}
            </p>
          )}
          <div className="text-xs text-gb-2/70 mt-3 uppercase tracking-wider">
            Tap or press Enter to engage
          </div>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

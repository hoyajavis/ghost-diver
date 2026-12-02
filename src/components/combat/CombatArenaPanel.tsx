import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Shield, Skull, User, Zap } from 'lucide-react';
import { getSectorBossIntercept } from '../../lib/enemyData';

export interface CombatArenaPanelProps {
  hp: number;
  maxHp: number;
  fp: number;
  maxFp: number;
  effectiveShieldActive: boolean;
  isAttacking: 'PLAYER' | 'ENEMY' | null;
  feedback: 'IDLE' | 'CORRECT' | 'WRONG';
  feedbackMessage: string | null;
  isIntro: boolean;
  isBossIntro: boolean;
  isApex: boolean;
  mode: 'ATTACK' | 'MEDITATION' | 'SHIELD_BREAK' | 'FOCUS_SCAN';
  tier: number;
  floor: number;
  shieldLayers: number;
  maxShieldLayers: number;
  currentEnemyHp: number;
  enemyMaxHp: number;
  enemyDisplayName: string;
  phaseBanner: string | null;
}

export const CombatArenaPanel: React.FC<CombatArenaPanelProps> = ({
  hp,
  maxHp,
  fp,
  maxFp,
  effectiveShieldActive,
  isAttacking,
  feedback,
  feedbackMessage,
  isIntro,
  isBossIntro,
  isApex,
  mode,
  tier,
  floor,
  shieldLayers,
  maxShieldLayers,
  currentEnemyHp,
  enemyMaxHp,
  enemyDisplayName,
  phaseBanner,
}) => (
  <div className="lg:col-span-6 flex flex-col justify-between shrink-0 lg:shrink lg:border-r-2 lg:border-gb-3">
    {/* Side-View Battle Scene */}
    <div className="flex-1 flex items-center justify-around px-3 py-1.5 lg:px-4 lg:py-8 relative">
      {/* Player Side */}
      <motion.div
        animate={isAttacking === 'PLAYER' ? { x: [0, 60, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center gap-1 lg:gap-2"
      >
        <div className="relative">
          <div
            className={`w-11 h-11 lg:w-20 lg:h-20 bg-gb-0 border-2 ${
              effectiveShieldActive
                ? 'border-neon-cyan shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                : 'border-gb-3'
            } rounded-lg flex items-center justify-center gb-border overflow-hidden transition-all`}
          >
            <User className="w-6 h-6 lg:w-11 lg:h-11 text-neon-cyan" />
            <div className="absolute inset-0 bg-neon-cyan/10 pointer-events-none" />
          </div>
          {effectiveShieldActive && (
            <div
              aria-label="Tactical Shield active"
              className="absolute -top-2 -right-2 px-1 py-0.5 bg-gb-0 border border-neon-cyan text-neon-cyan text-[10px] font-black flex items-center gap-0.5"
            >
              <Shield className="w-3 h-3" />
            </div>
          )}
          {isAttacking === 'ENEMY' && feedback === 'WRONG' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              className="absolute inset-0 bg-red-500/50 flex items-center justify-center rounded-lg"
            >
              <Zap className="w-7 h-7 lg:w-9 lg:h-9 text-white" />
            </motion.div>
          )}
        </div>
        <div className="w-28 lg:w-40 tabular-nums space-y-0.5 lg:space-y-1">
          <div>
            <div className="flex justify-between text-[11px] lg:text-xs font-bold mb-0.5">
              <span>HP</span>
              <span>
                {hp}/{maxHp}
              </span>
            </div>
            <div className="h-1.5 lg:h-2 bg-gb-0 border border-gb-3 p-[1px]">
              <div
                className="h-full bg-neon-green transition-all duration-300"
                style={{ width: `${(hp / maxHp) * 100}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] lg:text-xs font-bold mb-0.5">
              <span>FP</span>
              <span>
                {fp}/{maxFp}
              </span>
            </div>
            <div className="h-1.5 bg-gb-0 border border-gb-3 p-[1px]">
              <div
                className="h-full bg-neon-cyan transition-all duration-300"
                style={{ width: `${(fp / maxFp) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* VS Divider */}
      <div className="text-base lg:text-3xl font-black italic text-gb-3/30 select-none" aria-hidden="true">
        VS
      </div>

      {/* Enemy Side */}
      <motion.div
        animate={isAttacking === 'ENEMY' ? { x: [0, -60, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center gap-1 lg:gap-2"
      >
        <div className="relative">
          <div
            className={`w-11 h-11 lg:w-20 lg:h-20 bg-gb-0 border-2 ${
              isApex ? 'border-amber-400 shadow-[0_0_14px_rgba(255,0,255,0.5)]' : 'border-neon-magenta'
            } rounded-lg flex items-center justify-center gb-border-sm overflow-hidden`}
          >
            <Skull className="w-6 h-6 lg:w-11 lg:h-11 text-neon-magenta" />
            <div className="absolute inset-0 bg-neon-magenta/10 pointer-events-none" />
          </div>
          {isApex && (
            <div
              aria-label="Apex Sentinel"
              className="absolute -top-2 -right-2 px-1 py-0.5 bg-gb-0 border border-amber-400 text-amber-300 text-[10px] font-black flex items-center gap-0.5"
            >
              <Crown className="w-3 h-3" />
            </div>
          )}
          {isAttacking === 'PLAYER' && feedback === 'CORRECT' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              className="absolute inset-0 bg-white/50 flex items-center justify-center rounded-lg"
            >
              <Zap className="w-7 h-7 lg:w-9 lg:h-9 text-neon-cyan" />
            </motion.div>
          )}
        </div>
        <div className="w-28 lg:w-40 tabular-nums space-y-0.5 lg:space-y-1">
          {isApex && maxShieldLayers > 0 && (
            <div>
              <div className="flex justify-between items-center gap-1 text-[10px] lg:text-[11px] font-bold mb-0.5">
                <span className={shieldLayers > 0 ? 'text-neon-cyan' : 'text-amber-300'}>
                  SHIELD
                </span>
                <span className={`${shieldLayers > 0 ? 'text-neon-cyan' : 'text-amber-300'} whitespace-nowrap`}>
                  {shieldLayers > 0 ? `${shieldLayers}/${maxShieldLayers}` : '2× VULN'}
                </span>
              </div>
              <div
                className="flex gap-1 h-1.5 lg:h-2"
                aria-label={
                  shieldLayers > 0
                    ? `Logic Shield ${shieldLayers} of ${maxShieldLayers}`
                    : 'Logic Shield Broken — 2× Vulnerable'
                }
              >
                {Array.from({ length: maxShieldLayers }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 border transition-all duration-300 ${
                      idx < shieldLayers
                        ? 'bg-neon-cyan border-neon-cyan shadow-[0_0_6px_rgba(0,243,255,0.6)]'
                        : 'bg-gb-0 border-gb-3/30'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
          <div>
            <div className="flex justify-between text-[11px] lg:text-xs font-bold mb-0.5">
              <span>INT</span>
              <span>
                {currentEnemyHp}/{enemyMaxHp}
              </span>
            </div>
            <div className="h-1.5 lg:h-2 bg-gb-0 border border-neon-magenta p-[1px]">
              <div
                className="h-full bg-neon-magenta transition-all duration-300"
                style={{ width: `${(currentEnemyHp / enemyMaxHp) * 100}%` }}
              />
            </div>
          </div>
          <div className="hidden lg:block text-xs mt-1 text-right text-gb-2 font-semibold truncate">
            {enemyDisplayName}
          </div>
        </div>
      </motion.div>
    </div>

    {/* Phase Transition Banner */}
    <AnimatePresence>
      {phaseBanner && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          role="status"
          className="mx-3 mb-1.5 lg:mb-2 px-3 py-1 lg:py-1.5 bg-amber-400/20 border-2 border-amber-400 text-amber-200 font-black italic uppercase tracking-wider text-[11px] sm:text-sm text-center shadow-[0_0_16px_rgba(251,191,36,0.35)]"
        >
          {phaseBanner}
        </motion.div>
      )}
    </AnimatePresence>

    {/* Combat Log / Feedback Banner */}
    <div
      aria-live="polite"
      className="min-h-7 lg:min-h-10 px-2.5 py-1 lg:px-3 lg:py-1.5 flex items-center justify-center bg-gb-0/90 border-y lg:border-b-0 border-gb-3"
    >
      <AnimatePresence mode="wait">
        {feedback === 'CORRECT' && (
          <motion.div
            key="correct"
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            className="text-neon-cyan font-bold text-xs sm:text-sm text-center"
          >
            {feedbackMessage ?? 'Critical Hit'}
          </motion.div>
        )}
        {feedback === 'WRONG' && (
          <motion.div
            key="wrong"
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            className="text-neon-magenta font-bold text-xs sm:text-sm text-center"
          >
            {feedbackMessage ?? 'Counter Hit'}
          </motion.div>
        )}
        {feedback === 'IDLE' && !isIntro && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-gb-2 text-[11px] lg:text-xs leading-snug text-center"
          >
            {feedbackMessage ??
              (isBossIntro && mode === 'SHIELD_BREAK'
                ? getSectorBossIntercept(tier, floor)
                : mode === 'SHIELD_BREAK'
                  ? 'Crack the Apex Logic Shield with conceptual checks.'
                  : 'Solve the problem to breach Sentinel shields.')}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </div>
);

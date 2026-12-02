import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, LogOut, Settings, ShieldAlert, X, Zap } from 'lucide-react';
import { NeuralChipId } from '../../types';
import { NEURAL_CHIP_MAP } from '../../lib/loadoutChips';
import { getScarName } from '../../lib/scarData';

export interface CombatSystemMenuModalProps {
  open: boolean;
  neuralScars: string[];
  equippedChips: NeuralChipId[];
  atkUpStacks: number;
  hasReconShard: boolean;
  hasReconShield: boolean;
  onClose: () => void;
  onForceDisconnect: () => void;
}

export const CombatSystemMenuModal: React.FC<CombatSystemMenuModalProps> = ({
  open,
  neuralScars,
  equippedChips,
  atkUpStacks,
  hasReconShard,
  hasReconShield,
  onClose,
  onForceDisconnect,
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="combat-systems-title"
        className="absolute inset-0 z-[100] bg-gb-0/95 backdrop-blur-md flex items-center justify-center p-4"
      >
        <div className="max-w-sm w-full bg-gb-1 border-2 border-gb-3 p-5 gb-border dither relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close combat systems menu"
            className="absolute top-3 right-3 min-h-10 min-w-10 flex items-center justify-center text-gb-3 hover:text-neon-magenta"
          >
            <X className="w-5 h-5" />
          </button>

          <h3
            id="combat-systems-title"
            className="text-xl font-black italic mb-4 text-gb-3 tracking-tight uppercase flex items-center gap-2 pr-10"
          >
            <Settings className="w-5 h-5" />
            Combat Systems
          </h3>

          <div className="space-y-4">
            <div className="bg-gb-0 border border-gb-3 p-3 gb-border-sm">
              <div className="text-xs text-gb-2 uppercase font-bold mb-2 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                Neural Integrity
              </div>
              {neuralScars.length > 0 ? (
                <div className="flex flex-wrap gap-2 text-xs font-bold text-neon-magenta">
                  {neuralScars.map((scar, i) => (
                    <span key={`${scar}-${i}`}>
                      {getScarName(scar)}
                      {i < neuralScars.length - 1 ? ' ·' : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-neon-green font-bold">Stable</div>
              )}
            </div>

            <div className="bg-gb-0 border border-gb-3 p-3 gb-border-sm">
              <div className="text-xs text-gb-2 uppercase font-bold mb-2 flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                Active Buffs
              </div>
              {atkUpStacks > 0 || hasReconShard || hasReconShield ? (
                <div className="space-y-1 text-xs font-bold">
                  {atkUpStacks > 0 && (
                    <div className="text-neon-cyan">
                      Neural Overclock (+{atkUpStacks * 15}% Shards · Apex Step-Skip)
                    </div>
                  )}
                  {hasReconShard && (
                    <div className="text-neon-green">
                      Recon: +15% Shard Extraction
                    </div>
                  )}
                  {hasReconShield && (
                    <div className="text-amber-300">
                      Recon: 1 Free Shield Charge
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-gb-2">None</div>
              )}
            </div>

            <div className="bg-gb-0 border border-gb-3 p-3 gb-border-sm">
              <div className="text-xs text-gb-2 uppercase font-bold mb-2 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-300" />
                Neural Loadout Chips
              </div>
              {equippedChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {equippedChips.map((chipId) => (
                    <span
                      key={chipId}
                      className="px-2 py-0.5 text-xs font-bold border border-purple-400/70 bg-purple-400/10 text-purple-200"
                    >
                      {NEURAL_CHIP_MAP[chipId]?.name ?? chipId}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-gb-2">None</div>
              )}
            </div>

            <div className="pt-3 border-t border-gb-3">
              <button
                type="button"
                onClick={onForceDisconnect}
                className="w-full min-h-11 py-2.5 px-4 bg-gb-0 border-2 border-neon-magenta text-neon-magenta hover:bg-neon-magenta hover:text-gb-0 text-xs font-black uppercase tracking-wider transition-all gb-border-sm flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Force Disconnect (Lose Run)
              </button>
            </div>
          </div>

          <div className="mt-4 text-xs text-gb-2 text-center">
            Press Esc to resume battle
          </div>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

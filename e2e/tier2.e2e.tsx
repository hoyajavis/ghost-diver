import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';
import { Combat } from '../src/components/Combat';
import { Dungeon } from '../src/components/Dungeon';
import { HomeBase } from '../src/components/HomeBase';
import { LockModal } from '../src/components/LockModal';
import { TrainingSim } from '../src/components/TrainingSim';
import {
  exportAnonymizedCacheData,
  hydrateSaveData,
  loadSlots,
  resetMemoryCacheForTests,
  toPersistedSaveData,
} from '../src/lib/storage';
import {
  buildSavePayload,
  closeHomeStation,
  completeActiveCombat,
  e2eCleanup,
  enterHomeFromSlot,
  hydrateTestStats,
  makeDungeonState,
  makeEnemy,
  makePlayerStats,
  navigateDungeonTo,
  openHomeStation,
  readPersistedSlot,
  renderWithMotion,
  seedSaveSlot,
  setMobileViewport,
  submitWrongVisiblePrompt,
} from './helpers';

afterEach(() => {
  e2eCleanup();
});

describe('Tier 2 E2E — Boundary & Corner Cases (F1–F10)', () => {
  // =========================================================================
  // F1: Schema v7 Persistence Boundaries & Error Cases
  // =========================================================================
  describe('F1: Persistence Boundaries & Error Cases', () => {
    it('F1.B1: hydrates v3, v4, v5, and v6 save payloads with safe v7 defaults', () => {
      for (const version of [3, 4, 5, 6]) {
        const legacy = {
          schemaVersion: version,
          knowledge: 120,
          maxExtractedFloor: 15,
          upgrades: { hp: 1, fp: 0, hints: 0 },
          unlockedLore: ['LOG_001'],
        };
        const hydrated = hydrateSaveData(legacy);
        expect(hydrated).not.toBeNull();
        const persisted = toPersistedSaveData(hydrated!) as unknown as Record<string, unknown>;
        expect(persisted.schemaVersion).toBe(7);
        expect(persisted.claimedCrewRequests).toEqual([]);
        expect(persisted.seenOnboardingCallouts).toEqual([]);
        expect(persisted.floor60ApexCleared).toBe(false);
        expect(persisted.wakeUpBroadcastSeen).toBe(false);
        expect(persisted.fieldProgress).toEqual({
          divesCompleted: 0,
          combatsWon: 0,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        });
      }
    });

    it('F1.B2: corrupted JSON and non-object save slots degrade gracefully without crashing <App />', async () => {
      resetMemoryCacheForTests();
      window.localStorage.setItem('ghost_diver_save_1', '{not valid json!!!');
      window.localStorage.setItem('ghost_diver_save_2', '[]');
      window.localStorage.setItem('ghost_diver_save_3', '"raw-string"');

      const slots = loadSlots();
      expect(slots.every((s) => s.stats === null)).toBe(true);

      renderWithMotion(<App />);
      expect(await screen.findByText(/The Extraction Academy/i)).toBeInTheDocument();
    });

    it('F1.B3: strips PII injection keys and sanitizes invalid v7 IDs and negative counters', () => {
      const hydrated = hydrateSaveData({
        schemaVersion: 7,
        email: 'player@example.com',
        studentName: 'Test Student',
        rawPrompt: '3 + 5',
        claimedCrewRequests: ['ARIS_1', 'FAKE_ID', 123, 'ARIS_1'],
        seenOnboardingCallouts: ['BLUE_CACHE', 'NOT_A_CALLOUT', null],
        fieldProgress: {
          divesCompleted: -5,
          combatsWon: NaN,
          apexDefeated: 2.9,
          shieldBreaks: 'invalid',
        },
        floor60ApexCleared: 'yes',
        wakeUpBroadcastSeen: 1,
      });

      expect(hydrated).not.toBeNull();
      const persisted = toPersistedSaveData(hydrated!) as unknown as Record<string, unknown>;
      const json = JSON.stringify(persisted);
      expect(json).not.toContain('player@example.com');
      expect(json).not.toContain('Test Student');
      expect(json).not.toContain('rawPrompt');
      expect(persisted.claimedCrewRequests).toEqual(['ARIS_1']);
      expect(persisted.seenOnboardingCallouts).toEqual(['BLUE_CACHE']);
      expect(persisted.floor60ApexCleared).toBe(false);
      expect(persisted.wakeUpBroadcastSeen).toBe(false);
      expect(persisted.fieldProgress).toEqual({
        divesCompleted: 0,
        combatsWon: 0,
        apexDefeated: 2,
        shieldBreaks: 0,
        blueCachesOpened: 0,
        scarsCleared: 0,
        signalSweepsCompleted: 0,
      });
    });

    it('F1.B4: migrates legacy extraction_academy_save_1 key into v7 ghost_diver_save_1 on load', async () => {
      seedSaveSlot(
        1,
        {
          schemaVersion: 4,
          knowledge: 85,
          maxExtractedFloor: 5,
        },
        { legacyKey: true }
      );
      await enterHomeFromSlot(1);

      expect(window.localStorage.getItem('extraction_academy_save_1')).toBeNull();
      const migrated = readPersistedSlot(1);
      expect(migrated?.schemaVersion).toBe(7);
      expect(migrated?.knowledge).toBe(85);
    });

    it('F1.B5: clamps out-of-range maxExtractedFloor (-5 and 999) without auto-unlocking Floor 60 Apex', () => {
      const low = toPersistedSaveData(
        hydrateSaveData(buildSavePayload({ maxExtractedFloor: -5 }))!
      ) as unknown as Record<string, unknown>;
      expect(low.maxExtractedFloor).toBe(1);

      const high = toPersistedSaveData(
        hydrateSaveData(buildSavePayload({ maxExtractedFloor: 999, floor60ApexCleared: false }))!
      ) as unknown as Record<string, unknown>;
      expect(high.maxExtractedFloor).toBe(85);
      expect(high.floor60ApexCleared).toBe(false);
    });
  });

  // =========================================================================
  // F2: Crew Request Boundaries & Error Cases
  // =========================================================================
  describe('F2: Crew Request Boundaries', () => {
    it('F2.B1: idempotent double-claim prevention — already claimed ARIS_1 cannot be re-claimed for extra Shards', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 60,
        hintPacks: 1,
        claimedCrewRequests: ['ARIS_1'],
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      expect(dlg).not.toHaveTextContent(/Power Up the Rig/i);
      expect(dlg).toHaveTextContent(/Reinforce Your Frame/i);
      expect(within(dlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
      expect(readPersistedSlot(1)?.knowledge).toBe(60);
    });

    it('F2.B2: zero-progress state shows 0/target and no enabled Claim button', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 4,
        knowledge: 10,
        fieldProgress: {
          divesCompleted: 0,
          combatsWon: 0,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      expect(dlg).toHaveTextContent(/0\s*\/\s*3/);
      const claimBtn = within(dlg).queryByRole('button', { name: /Claim/i });
      if (claimBtn) {
        expect(claimBtn).toBeDisabled();
      }
    });

    it('F2.B3: partial progress (2/3 combats for ARIS_1) keeps request unclaimable', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 3,
        knowledge: 0,
        fieldProgress: {
          divesCompleted: 1,
          combatsWon: 2,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      expect(dlg).toHaveTextContent(/2\s*\/\s*3/);
      const claimBtn = within(dlg).queryByRole('button', { name: /Claim/i });
      if (claimBtn) {
        expect(claimBtn).toBeDisabled();
      }
    });

    it('F2.B4: unarrived resident (Analyst V at F5, Botanist at F5) cannot claim requests even when progress met', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 0,
        activeReconBuff: 'START_FP_20',
        lifetimeShardsExtracted: 200,
        fieldProgress: {
          divesCompleted: 3,
          combatsWon: 5,
          apexDefeated: 1,
          shieldBreaks: 1,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 1,
        },
      });
      await enterHomeFromSlot(1);

      // Combat Simulator at F5 (Analyst V arrives at F10 or 1 demo)
      const simDlg = await openHomeStation(/Open Combat Simulator/i);
      expect(within(simDlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
      await closeHomeStation();

      // Green-Print at F5 with <25% restoration (200 shards < 500 needed for 25%)
      const gardenDlg = await openHomeStation(/Open Green-Print/i);
      expect(within(gardenDlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
    });

    it('F2.B5: out-of-order claimedCrewRequests (ARIS_1, ARIS_3) safely surfaces unclaimed ARIS_2', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 15,
        claimedCrewRequests: ['ARIS_1', 'ARIS_3'],
        upgrades: { hp: 2, fp: 0, hints: 0 },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      expect(dlg).toHaveTextContent(/Reinforce Your Frame/i);
      expect(within(dlg).getByRole('button', { name: /Claim/i })).toBeEnabled();
    });
  });

  // =========================================================================
  // F3: Alert Suppression & Gating Boundaries
  // =========================================================================
  describe('F3: Post-Dive ! Alert Suppression & Gating', () => {
    it('F3.B1: locked stations (Standby) NEVER display ! alert badge', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 0,
        knowledge: 0,
        lifetimeShardsExtracted: 0,
        reconRewardAvailable: true,
        activeReconBuff: null,
        unlockedLore: [],
        neuralScars: [],
      });
      await enterHomeFromSlot(1);

      for (const name of [/Workbench \(Standby\)/i, /Archivist Logs \(Standby\)/i, /Combat Simulator \(Standby\)/i, /Green-Print \(Standby\)/i]) {
        const btns = screen.getAllByRole('button', { name });
        for (const btn of btns) {
          expect(within(btn).queryByText('!')).not.toBeInTheDocument();
        }
      }
    });

    it('F3.B2: 2/2 Loadout Chips equipped and zero scars suppresses ! alert on Neural Chair', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 0,
        neuralScars: [],
        unlockedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP', 'PATTERN_LENS'],
        equippedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
      });
      await enterHomeFromSlot(1);

      const diveBtns = screen.getAllByRole('button', { name: /Open Neural Chair/i });
      for (const btn of diveBtns) {
        expect(within(btn).queryByText('!')).not.toBeInTheDocument();
      }
    });

    it('F3.B3: activeReconBuff !== null suppresses Signal Sweep ! alert on Combat Simulator', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 0,
        reconRewardAvailable: true,
        activeReconBuff: 'FREE_SHIELD',
      });
      await enterHomeFromSlot(1);

      const simBtns = screen.getAllByRole('button', { name: /Open Combat Simulator/i });
      for (const btn of simBtns) {
        expect(within(btn).queryByText('!')).not.toBeInTheDocument();
      }
    });

    it('F3.B4: knowledge = 74 (< 75 upgrade cost) with no claimable request suppresses ! alert on Workbench', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        knowledge: 74,
        upgrades: { hp: 0, fp: 0, hints: 0 },
        fieldProgress: {
          divesCompleted: 1,
          combatsWon: 0,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const wbBtns = screen.getAllByRole('button', { name: /Open Workbench/i });
      for (const btn of wbBtns) {
        expect(within(btn).queryByText('!')).not.toBeInTheDocument();
      }
    });

    it('F3.B5: maxed upgrades (5/5/3) with 999 Shards and all requests claimed suppresses ! alert on Workbench', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 15,
        knowledge: 999,
        upgrades: { hp: 5, fp: 5, hints: 3 },
        claimedCrewRequests: ['ARIS_1', 'ARIS_2', 'ARIS_3'],
      });
      await enterHomeFromSlot(1);

      const wbBtns = screen.getAllByRole('button', { name: /Open Workbench/i });
      for (const btn of wbBtns) {
        expect(within(btn).queryByText('!')).not.toBeInTheDocument();
      }
    });
  });

  // =========================================================================
  // F4: Architect Key Seal Threshold Boundaries
  // =========================================================================
  describe('F4: Architect Key Seal Threshold Boundaries', () => {
    it('F4.B1: Floor 4 has 0/4 seals vs Floor 5 has 1/4 seals', () => {
      const f4 = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 4 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*0\/4/i);
      f4.unmount();

      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 5 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*1\/4/i);
    });

    it('F4.B2: Floor 14 stays 1/4 seals vs Floor 15 unlocks 2/4 seals', () => {
      const f14 = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 14 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*1\/4/i);
      f14.unmount();

      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 15 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*2\/4/i);
    });

    it('F4.B3: Floor 29 stays 2/4 seals vs Floor 30 unlocks 3/4 seals', () => {
      const f29 = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 29 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*2\/4/i);
      f29.unmount();

      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 30 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*3\/4/i);
    });

    it('F4.B4: maxExtractedFloor = 60 WITHOUT floor60ApexCleared stays at SEALS · 3/4', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 60, floor60ApexCleared: false })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*3\/4/i);
    });

    it('F4.B5: Blast Door at 3/4 seals cannot trigger Wake-Up Broadcast modal', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 60, floor60ApexCleared: false })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.queryByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
      ).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // F5: Formatting & Anti-Leak Boundaries
  // =========================================================================
  describe('F5: Title Case Formatting & Anti-Leak Boundaries', () => {
    it('F5.B1: out-of-range tier (0 and 99) formats safely without undefined or crashing', () => {
      for (const tier of [0, 99]) {
        const view = renderWithMotion(
          <Dungeon
            dungeon={makeDungeonState({ floor: 1, tier })}
            stats={makePlayerStats()}
            onMove={vi.fn()}
            onEject={vi.fn()}
          />
        );
        expect(document.body.textContent).not.toContain('undefined');
        expect(document.body.textContent).not.toContain('NaN');
        view.unmount();
      }
    });

    it('F5.B2: zero raw screaming-snake tokens leak in Combat across all 12 sectors', () => {
      const rawTokens = [
        'SURFACE_WASTES',
        'LOGIC_CORE',
        'DATA_VAULTS',
        'THE_ARCHIVE',
        'NEURAL_NETWORK',
        'QUANTUM_CORE',
        'SYNAPSE_RELAY',
        'VOID_WALKER',
        'CHRONO_WRAITH',
        'OMEGA_CONSTRUCT',
        'PROPORTION_MATRIX',
        'RATIONAL_ABYSS',
        '_APEX',
        'PRIME_COMPOSITE',
      ];
      for (let tier = 1; tier <= 12; tier++) {
        const view = renderWithMotion(
          <Combat
            stats={makePlayerStats()}
            enemy={makeEnemy({
              type: `${rawTokens[tier - 1]}_APEX`,
              variant: 1,
              isApex: true,
              shieldLayers: 1,
              maxShieldLayers: 1,
            })}
            tier={tier}
            floor={tier * 5}
            slotId={1}
            onWin={vi.fn()}
            onLose={vi.fn()}
            onUpdateStats={vi.fn()}
          />
        );
        const text = document.body.textContent ?? '';
        for (const token of rawTokens) {
          expect(text).not.toContain(token);
        }
        view.unmount();
      }
    });

    it('F5.B3: zero raw screaming-snake tokens leak in Dungeon across all 12 sectors', () => {
      for (let tier = 1; tier <= 12; tier++) {
        const view = renderWithMotion(
          <Dungeon
            dungeon={makeDungeonState({ floor: (tier - 1) * 5 + 1, tier })}
            stats={makePlayerStats()}
            onMove={vi.fn()}
            onEject={vi.fn()}
          />
        );
        const text = document.body.textContent ?? '';
        expect(text).not.toMatch(/SURFACE_WASTES|LOGIC_CORE|DATA_VAULTS|THE_ARCHIVE|NEURAL_NETWORK|QUANTUM_CORE|SYNAPSE_RELAY|VOID_WALKER|CHRONO_WRAITH|OMEGA_CONSTRUCT|PROPORTION_MATRIX|RATIONAL_ABYSS/);
        view.unmount();
      }
    });

    it('F5.B4: TrainingSim formats PRIME_COMPOSITE (2-4) cleanly without underscores', () => {
      renderWithMotion(<TrainingSim variantId="2-4" onClose={vi.fn()} />);
      const heading = screen.getByRole('heading');
      expect(heading.textContent).toMatch(/Logic Core/i);
      expect(heading.textContent).not.toContain('LOGIC_CORE');
      expect(heading.textContent).not.toContain('PRIME_COMPOSITE');
    });

    it('F5.B5: Patrol Combat (non-Apex, floor 2) displays Battle Start instead of Apex Encounter', () => {
      renderWithMotion(
        <Combat
          stats={makePlayerStats()}
          enemy={makeEnemy({ type: 'SURFACE_WASTES', variant: 1, isApex: false })}
          tier={1}
          floor={2}
          slotId={1}
          onWin={vi.fn()}
          onLose={vi.fn()}
          onUpdateStats={vi.fn()}
        />
      );
      expect(screen.getByText('Battle Start')).toBeInTheDocument();
      expect(screen.queryByText('Apex Encounter')).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // F6: Station UI & Visual Upgrade Boundaries
  // =========================================================================
  describe('F6: Station UI & Visual Upgrade Boundaries', () => {
    it('F6.B1: unarrived resident in automated Simulator (Floor 5) hides active claimable CrewRequestCard', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 100,
        activeReconBuff: 'START_FP_20',
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 1,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 1,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Combat Simulator/i);
      expect(dlg).toHaveTextContent(/Extract from Floor 10/i);
      expect(
        within(dlg).queryByRole('region', { name: /Crew Field Request/i })
      ).not.toBeInTheDocument();
      expect(within(dlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
    });

    it('F6.B2: zero claimed requests keeps Cradle grid stations at baseline (not upgraded)', () => {
      const { container } = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 15, claimedCrewRequests: [] })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      expect(screen.getByText(/The Cradle Bunker/i)).toBeInTheDocument();
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toBeInTheDocument();
      expect(container.querySelectorAll('[data-visual-tier="0"]').length).toBeGreaterThan(0);
      expect(
        container.querySelectorAll('[data-visual-tier]:not([data-visual-tier="0"])').length
      ).toBe(0);
      expect(container).not.toHaveTextContent(
        /Workbench Calibrated|Sim Telemetry Online|Flora Tier\s*[1-3]|Tier\s*[23]\s*Upgrade/i
      );
    });

    it('F6.B3: Diver Manual (GUIDE) renders reference guide without CrewResidentBanner or CrewRequestCard', async () => {
      seedSaveSlot(1, { maxExtractedFloor: 15 });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Diver Manual/i);
      expect(dlg).toHaveTextContent(/Diver Manual/i);
      expect(within(dlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
      expect(
        within(dlg).queryByRole('region', { name: /Crew Field Request/i })
      ).not.toBeInTheDocument();
      expect(dlg).not.toHaveTextContent(
        /Field Request|DR_ARIS_THORNE|DIVER_77|COMBAT_ANALYST_V|BOTANIST_AI_CORE/i
      );
    });

    it('F6.B4: GardenStation at 0% restoration shows 0% and no Botanist flora upgrade badge', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        lifetimeShardsExtracted: 0,
        sectorMastery: {},
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Green-Print/i);
      expect(dlg).toHaveTextContent(/Restoration Level:\s*0%/i);
      expect(dlg).not.toHaveTextContent(/Flora Tier\s*[1-3]|Green-Print Ferns Sprouted/i);
      expect(
        within(dlg).queryByRole('region', { name: /Crew Field Request/i })
      ).not.toBeInTheDocument();
      expect(within(dlg).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
    });

    it('F6.B5: Workbench CrewRequestCard renders cleanly on mobile viewport (375x667)', async () => {
      setMobileViewport();
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      expect(within(dlg).getByRole('button', { name: /Claim/i })).toBeEnabled();
      expect(within(dlg).getByRole('button', { name: /Close station panel/i })).toBeEnabled();
    });
  });

  // =========================================================================
  // F7: HomeBase Badges, Pips & Mobile Boundaries
  // =========================================================================
  describe('F7: HomeBase Badges, Blast Door Pips & Mobile Boundaries', () => {
    it('F7.B1: Fresh Dive 1 save shows ZERO ! alert badges across the entire Cradle Hub', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 0,
        knowledge: 0,
        lifetimeShardsExtracted: 0,
        neuralScars: [],
        unlockedChips: [],
        equippedChips: [],
        reconRewardAvailable: false,
      });
      await enterHomeFromSlot(1);

      expect(screen.queryByText('!')).not.toBeInTheDocument();
    });

    it('F7.B2: Sealed Blast Door at 0/4 seals renders 0 of 4 pips and no Wake-Up trigger', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 1 })}
          onStartDive={vi.fn()}
          onHealScar={vi.fn()}
          onCalibrateScar={vi.fn()}
          onUpgrade={vi.fn()}
          onToggleEquipChip={vi.fn()}
          onUnlockDemo={vi.fn()}
          onRecordConceptOutcome={vi.fn()}
          onRecordArchetypeStats={vi.fn()}
          onClaimReconBuff={vi.fn()}
          onLogout={vi.fn()}
        />
      );
      const blastDoorBtn = screen.getByRole('button', { name: /Inspect Sealed Blast Door/i });
      expect(within(blastDoorBtn).getByLabelText(/Architect Key Seals: 0 of 4/i)).toBeInTheDocument();
      fireEvent.click(blastDoorBtn);
      expect(
        screen.queryByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
      ).not.toBeInTheDocument();
    });

    it('F7.B3: closing WakeUpBroadcastModal early via Escape/Close allows reopening without corrupting state', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        wakeUpBroadcastSeen: false,
      });
      await enterHomeFromSlot(1);

      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      const inspector = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      fireEvent.click(
        within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
      );
      const modal = await screen.findByRole('dialog');

      const closeBtn = within(modal).getByRole('button', { name: /Close|Skip/i });
      fireEvent.click(closeBtn);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      // Reopen succeeds
      fireEvent.click(
        within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
      );
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it('F7.B4: Mobile viewport (375x667) renders Cradle 5x5 grid, D-pad, inspector readout, and ! badge', async () => {
      setMobileViewport();
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        neuralScars: ['STATIC_EYE'],
      });
      await enterHomeFromSlot(1);

      expect(screen.getByRole('button', { name: 'Move Up' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Move Down' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: /Cradle Inspector Readout/i })).toBeInTheDocument();
      const diveBtn = screen.getAllByRole('button', { name: /Open Neural Chair/i })[0];
      expect(within(diveBtn).getByText('!')).toBeInTheDocument();
    });

    it('F7.B5: clicking offline Standby station shows standby readout, no modal, and no ! badge', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        knowledge: 0,
        unlockedLore: [],
        reconRewardAvailable: true,
      });
      await enterHomeFromSlot(1);

      const simBtn = screen.getAllByRole('button', { name: /Combat Simulator \(Standby\)/i })[0];
      expect(within(simBtn).queryByText('!')).not.toBeInTheDocument();
      fireEvent.click(simBtn);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/Combat Simulator/i);
    });
  });

  // =========================================================================
  // F8: Contextual Onboarding Callout Boundaries
  // =========================================================================
  describe('F8: Onboarding Callout Boundaries', () => {
    it('F8.B1: pre-seen NEURAL_SCAR callout stays hidden in DiveStation even with active scar', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        neuralScars: ['STATIC_EYE'],
        seenOnboardingCallouts: ['NEURAL_SCAR'],
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Neural Chair/i);
      expect(within(dlg).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
    });

    it('F8.B2: pre-seen LOADOUT_CHIP callout stays hidden in DiveStation even with unlocked chip', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        unlockedChips: ['STRUCTURAL_SIGHT'],
        seenOnboardingCallouts: ['LOADOUT_CHIP'],
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Neural Chair/i);
      expect(within(dlg).queryByRole('note', { name: /Loadout Chip/i })).not.toBeInTheDocument();
    });

    it('F8.B3: pre-seen BLUE_CACHE callout stays hidden in LockModal when wired via <App />', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        hp: 100,
        maxHp: 100,
        seenOnboardingCallouts: ['BLUE_CACHE'],
      });
      await enterHomeFromSlot(1);

      await openHomeStation(/Open Neural Chair/i);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
      await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });

      let event: string = 'TIMEOUT';
      for (let attempt = 0; attempt < 5; attempt++) {
        event = await navigateDungeonTo(['BLUE_CACHE']);
        if (event === 'LOCK_MODAL') break;
        if (event === 'COMBAT') {
          await completeActiveCombat();
          await screen.findByRole('button', { name: /Open system menu/i });
          continue;
        }
        break;
      }

      expect(event).toBe('LOCK_MODAL');
      expect(screen.getByRole('button', { name: /Step back from Blue Cache/i })).toBeInTheDocument();
      expect(screen.queryByRole('note', { name: /Blue Cache/i })).not.toBeInTheDocument();
    });

    it('F8.B4: LOGIC_SHIELD callout does NOT appear in Combat against non-shielded Patrol Sentinel', () => {
      renderWithMotion(
        <Combat
          stats={makePlayerStats()}
          enemy={makeEnemy({ type: 'SURFACE_WASTES', variant: 1, isApex: false, shieldLayers: 0 })}
          tier={1}
          floor={1}
          slotId={1}
          onWin={vi.fn()}
          onLose={vi.fn()}
          onUpdateStats={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
      expect(screen.queryByRole('note', { name: /Logic Shield/i })).not.toBeInTheDocument();
    });

    it('F8.B5: zero scars and zero unlocked chips hides both NEURAL_SCAR and LOADOUT_CHIP callouts in DiveStation', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        neuralScars: [],
        unlockedChips: [],
        seenOnboardingCallouts: [],
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Neural Chair/i);
      expect(within(dlg).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
      expect(within(dlg).queryByRole('note', { name: /Loadout Chip/i })).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // F9: Combat / Dungeon / LockModal Mobile & Edge Boundaries
  // =========================================================================
  describe('F9: Combat, Dungeon & LockModal Mobile & Edge Boundaries', () => {
    it('F9.B1: Patrol enemy win in Combat passes meta.shieldBreaks === 0', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const onWin = vi.fn((_shards: number, _meta?: { shieldBreaks?: number }) => {});
      const Harness: React.FC = () => {
        const [stats, setStats] = React.useState(makePlayerStats());
        return (
          <Combat
            stats={stats}
            enemy={makeEnemy({ hp: 15, maxHp: 15, type: 'SURFACE_WASTES', variant: 1, isApex: false })}
            tier={1}
            floor={1}
            slotId={1}
            onWin={onWin}
            onLose={vi.fn()}
            onUpdateStats={setStats}
          />
        );
      };
      renderWithMotion(<Harness />);
      await completeActiveCombat({ stopWhen: () => onWin.mock.calls.length > 0 });
      expect(onWin).toHaveBeenCalledTimes(1);
      expect(onWin.mock.calls[0][1]?.shieldBreaks ?? 0).toBe(0);
    });

    it('F9.B2: Combat on mobile viewport (375x667) renders LOGIC_SHIELD callout and active inputs cleanly', () => {
      setMobileViewport();
      renderWithMotion(
        <Combat
          stats={makePlayerStats()}
          enemy={makeEnemy({
            type: 'SURFACE_WASTES_APEX',
            variant: 1,
            isApex: true,
            shieldLayers: 1,
            maxShieldLayers: 1,
          })}
          tier={1}
          floor={5}
          slotId={1}
          onWin={vi.fn()}
          onLose={vi.fn()}
          onUpdateStats={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
      expect(screen.getByRole('note', { name: /Logic Shield/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Open combat systems menu/i })).toBeEnabled();
    });

    it('F9.B3: Dungeon on mobile viewport (375x667) renders Title Case sector header and mobile D-pad', () => {
      setMobileViewport();
      renderWithMotion(
        <Dungeon
          dungeon={makeDungeonState({ floor: 5, tier: 1 })}
          stats={makePlayerStats()}
          onMove={vi.fn()}
          onEject={vi.fn()}
        />
      );
      expect(document.body.textContent).toMatch(/Surface Wastes/i);
      expect(screen.getByRole('button', { name: 'Move Up' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Move Right' })).toBeEnabled();
    });

    it('F9.B4: LockModal on mobile viewport (375x667) renders BLUE_CACHE callout and Step Back [Esc]', () => {
      setMobileViewport();
      renderWithMotion(
        <LockModal
          tier={1}
          playerHp={100}
          playerMaxHp={100}
          onSuccess={vi.fn()}
          onMiss={vi.fn()}
          onClose={vi.fn()}
        />
      );
      expect(screen.getByRole('note', { name: /Blue Cache/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Step Back \[Esc\]/i })).toBeEnabled();
    });

    it('F9.B5: Unknown enemy variant (99) in Combat and TrainingSim falls back cleanly without underscores or undefined', () => {
      const cView = renderWithMotion(
        <Combat
          stats={makePlayerStats()}
          enemy={makeEnemy({ type: 'SURFACE_WASTES', variant: 99 as 1 })}
          tier={1}
          floor={1}
          slotId={1}
          onWin={vi.fn()}
          onLose={vi.fn()}
          onUpdateStats={vi.fn()}
        />
      );
      expect(document.body.textContent).not.toContain('undefined');
      expect(document.body.textContent).not.toContain('SURFACE_WASTES');
      cView.unmount();

      renderWithMotion(<TrainingSim variantId="1-99" onClose={vi.fn()} />);
      expect(screen.getByRole('heading').textContent).not.toContain('undefined');
    });
  });

  // =========================================================================
  // F10: App Integration Negative & Lifecycle Boundaries
  // =========================================================================
  describe('F10: App Integration Boundaries', () => {
    it('F10.B1: Defeat in <App /> Combat preserves claimedCrewRequests and does not increment combatsWon', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        claimedCrewRequests: ['ARIS_1'],
        fieldProgress: {
          divesCompleted: 1,
          combatsWon: 2,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      // Force defeat by opening system menu in Combat? No, let's enter Dive -> Combat -> Force Disconnect
      await openHomeStation(/Open Neural Chair/i);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
      await screen.findByRole('button', { name: /Open system menu/i });

      // Trigger combat by finding enemy
      const { navigateDungeonTo } = await import('./helpers');
      await navigateDungeonTo(['PATROL_ENEMY'], 80);
      fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));

      // Wrong answer + Force Disconnect
      submitWrongVisiblePrompt();
      fireEvent.click(screen.getByRole('button', { name: /Open combat systems menu/i }));
      fireEvent.click(screen.getByRole('button', { name: /Force Disconnect/i }));

      await screen.findByText(/Neural Link Severed/i);
      const saved = readPersistedSlot(1);
      expect(saved?.claimedCrewRequests).toEqual(['ARIS_1']);
      expect((saved?.fieldProgress as Record<string, number>)?.combatsWon).toBe(2);
    });

    it('F10.B2: Emergency Eject returns to Cradle without advancing maxExtractedFloor or seals', async () => {
      seedSaveSlot(1, { maxExtractedFloor: 4 });
      await enterHomeFromSlot(1);

      await openHomeStation(/Open Neural Chair/i);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
      await screen.findByRole('button', { name: /Open system menu/i });

      fireEvent.click(screen.getByRole('button', { name: /Open system menu/i }));
      fireEvent.click(screen.getByRole('button', { name: /Emergency Eject/i }));
      await screen.findByText(/The Cradle Bunker/i);

      expect(readPersistedSlot(1)?.maxExtractedFloor).toBe(4);
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*0\/4/i);
    });

    it('F10.B3: Deleting save slot on TitleScreen clears v7 fields and triggers ColdOpen on re-entry', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        claimedCrewRequests: ['ARIS_1'],
      });
      renderWithMotion(<App />);

      fireEvent.click(await screen.findByRole('button', { name: /Delete save slot 1/i }));
      fireEvent.click(await screen.findByRole('button', { name: /^Delete Save$/i }));

      await waitFor(() => {
        expect(readPersistedSlot(1)).toBeNull();
      });

      fireEvent.click(screen.getByRole('button', { name: /Slot 01/i }));
      expect(await screen.findByRole('button', { name: /Skip intro briefing/i })).toBeInTheDocument();
    });

    it('F10.B4: Rotating anonymous ID preserves v7 save fields under the rotated ID', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        claimedCrewRequests: ['ARIS_1', 'DIVER77_1'],
      });
      renderWithMotion(<App />);

      fireEvent.click(await screen.findByRole('button', { name: /Local Cache & Privacy/i }));
      const dlg = await screen.findByRole('dialog');
      fireEvent.click(within(dlg).getByRole('button', { name: /Rotate Anonymous ID/i }));

      const exported = exportAnonymizedCacheData();
      const slot1 = exported.slots.find((s) => s.slotId === 1)?.data;
      expect(slot1?.floor60ApexCleared).toBe(true);
      expect(slot1?.claimedCrewRequests).toEqual(['ARIS_1', 'DIVER77_1']);
    });

    it('F10.B5: Clear All Local Cache wipes all 3 save slots including v7 fields', async () => {
      seedSaveSlot(1, { claimedCrewRequests: ['ARIS_1'], floor60ApexCleared: true });
      seedSaveSlot(2, { wakeUpBroadcastSeen: true });
      renderWithMotion(<App />);

      fireEvent.click(await screen.findByRole('button', { name: /Local Cache & Privacy/i }));
      const dlg = await screen.findByRole('dialog');
      fireEvent.click(within(dlg).getByRole('button', { name: /Clear All Local Cache/i }));
      fireEvent.click(within(dlg).getByRole('button', { name: /Confirm Wipe/i }));

      await waitFor(() => {
        expect(readPersistedSlot(1)).toBeNull();
        expect(readPersistedSlot(2)).toBeNull();
      });
    });
  });
});

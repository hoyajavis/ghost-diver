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
import { ArchivistStation } from '../src/components/stations/ArchivistStation';
import {
  exportAnonymizedCacheData,
  hydrateSaveData,
  SAVE_SCHEMA_VERSION,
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
  solveVisiblePrompt,
} from './helpers';

afterEach(() => {
  e2eCleanup();
});

describe('Tier 1 E2E — Feature Coverage (F1–F10)', () => {
  // =========================================================================
  // F1: Schema v7 Persistence & Engine Tracking
  // =========================================================================
  describe('F1: Schema v7 Persistence & Engine Tracking', () => {
    it('F1.1: SAVE_SCHEMA_VERSION is 7 and serialization emits v7 schemaVersion & fields', () => {
      expect(SAVE_SCHEMA_VERSION).toBe(7);
      const hydrated = hydrateTestStats({
        claimedCrewRequests: ['ARIS_1'],
        seenOnboardingCallouts: ['NEURAL_SCAR'],
        floor60ApexCleared: true,
        wakeUpBroadcastSeen: true,
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 4,
          apexDefeated: 1,
          shieldBreaks: 2,
          blueCachesOpened: 1,
          scarsCleared: 1,
          signalSweepsCompleted: 1,
        },
      });
      const persisted = toPersistedSaveData(hydrated) as unknown as Record<string, unknown>;
      expect(persisted.schemaVersion).toBe(7);
      expect(persisted.claimedCrewRequests).toEqual(['ARIS_1']);
      expect(persisted.seenOnboardingCallouts).toEqual(['NEURAL_SCAR']);
      expect(persisted.floor60ApexCleared).toBe(true);
      expect(persisted.wakeUpBroadcastSeen).toBe(true);
      expect(persisted.fieldProgress).toEqual({
        divesCompleted: 2,
        combatsWon: 4,
        apexDefeated: 1,
        shieldBreaks: 2,
        blueCachesOpened: 1,
        scarsCleared: 1,
        signalSweepsCompleted: 1,
      });

      seedSaveSlot(1, persisted);
      const exported = exportAnonymizedCacheData();
      expect(exported.schemaVersion).toBe(7);
    });

    it('F1.2: fieldProgress counters track combat wins and persist to localStorage during an <App /> dive', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      seedSaveSlot(1, { maxExtractedFloor: 1, knowledge: 0 });
      await enterHomeFromSlot(1);

      await openHomeStation(/Open Neural Chair/i);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
      await screen.findByRole('button', { name: /Open system menu/i });

      for (let attempt = 0; attempt < 5; attempt++) {
        const navResult = await navigateDungeonTo(['PATROL_ENEMY'], 80);
        if (navResult === 'COMBAT') break;
        if (navResult === 'CHEST_LOOT') {
          fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
        } else if (navResult === 'LOCK_MODAL') {
          fireEvent.click(screen.getByRole('button', { name: /Step Back \[Esc\]/i }));
        }
      }
      expect(
        screen.queryByRole('button', { name: /Skip battle intro/i }) ||
          screen.queryByText(/Cipher Attack|Logic Shield Breach/i)
      ).not.toBeNull();

      await completeActiveCombat();
      await screen.findByRole('button', { name: /Open system menu/i });

      const saved = readPersistedSlot(1);
      expect(saved).not.toBeNull();
      const fp = saved?.fieldProgress as Record<string, number>;
      expect(fp.combatsWon).toBeGreaterThanOrEqual(1);
    });

    it('F1.3: claimedCrewRequests persists through localStorage and re-hydrates across <App /> sessions', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 50,
        claimedCrewRequests: ['ARIS_1', 'DIVER77_1'],
      });
      const view = await enterHomeFromSlot(1);
      const savedBefore = readPersistedSlot(1);
      expect(savedBefore?.claimedCrewRequests).toEqual(['ARIS_1', 'DIVER77_1']);

      view.unmount();
      await enterHomeFromSlot(1);
      const savedAfter = readPersistedSlot(1);
      expect(savedAfter?.claimedCrewRequests).toEqual(['ARIS_1', 'DIVER77_1']);
    });

    it('F1.4: seenOnboardingCallouts persists and deduplicates across hydrateSaveData & toPersistedSaveData', () => {
      const hydrated = hydrateSaveData(
        buildSavePayload({
          seenOnboardingCallouts: ['LOGIC_SHIELD', 'BLUE_CACHE', 'LOGIC_SHIELD', 'NEURAL_SCAR'],
        })
      );
      expect(hydrated).not.toBeNull();
      const persisted = toPersistedSaveData(hydrated!) as unknown as Record<string, unknown>;
      expect(persisted.seenOnboardingCallouts).toEqual([
        'LOGIC_SHIELD',
        'BLUE_CACHE',
        'NEURAL_SCAR',
      ]);
    });

    it('F1.5: floor60ApexCleared & wakeUpBroadcastSeen persist while PII allow-list strips unknown keys', () => {
      const hydrated = hydrateSaveData(
        buildSavePayload({
          floor60ApexCleared: true,
          wakeUpBroadcastSeen: true,
          studentName: 'Ada Lovelace',
          email: 'ada@school.edu',
          rawPrompt: 'secret',
        })
      );
      expect(hydrated).not.toBeNull();
      const persisted = toPersistedSaveData(hydrated!) as unknown as Record<string, unknown>;
      expect(persisted.floor60ApexCleared).toBe(true);
      expect(persisted.wakeUpBroadcastSeen).toBe(true);
      expect(persisted).not.toHaveProperty('studentName');
      expect(persisted).not.toHaveProperty('email');
      expect(persisted).not.toHaveProperty('rawPrompt');
    });
  });

  // =========================================================================
  // F2: Crew Field Request Chains & Rewards
  // =========================================================================
  describe('F2: Crew Field Request Chains & Rewards', () => {
    it('F2.1: DR_ARIS_THORNE (Workbench) claims Tier 1 request for Shards + Hint Packs and advances to Tier 2', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 20,
        hintPacks: 1,
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 1,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Workbench/i);
      expect(dialog).toHaveTextContent(/Power Up the Rig/i);

      const claimBtn = within(dialog).getByRole('button', { name: /Claim/i });
      fireEvent.click(claimBtn);

      await waitFor(() => {
        const saved = readPersistedSlot(1);
        expect(saved?.claimedCrewRequests).toContain('ARIS_1');
        expect(saved?.knowledge).toBe(60); // 20 + 40
        expect(saved?.hintPacks).toBe(2); // 1 + 1
      });
      expect(dialog).toHaveTextContent(/Reinforce Your Frame/i);
    });

    it('F2.2: DIVER_77 (Archivist Terminal) progresses Tier 1 -> Tier 2 -> Tier 3 with Shards + Hint Packs', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 15,
        knowledge: 10,
        hintPacks: 0,
        unlockedLore: ['LOG_001', 'LOG_012', 'LOG_042', 'LOG_089'],
        fieldProgress: {
          divesCompleted: 5,
          combatsWon: 10,
          apexDefeated: 3,
          shieldBreaks: 4,
          blueCachesOpened: 2,
          scarsCleared: 1,
          signalSweepsCompleted: 1,
        },
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Archivist Logs/i);
      expect(dialog).toHaveTextContent(/Pull From the Static/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('DIVER77_1');
      });
      expect(dialog).toHaveTextContent(/Crack a Blue Cache/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('DIVER77_2');
      });
      expect(dialog).toHaveTextContent(/Trace Sector 4/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        const saved = readPersistedSlot(1);
        expect(saved?.claimedCrewRequests).toEqual(['DIVER77_1', 'DIVER77_2', 'DIVER77_3']);
        expect(saved?.knowledge).toBe(215); // 10 + 40 + 65 + 100
        expect(saved?.hintPacks).toBe(4); // 0 + 1 + 1 + 2
      });
    });

    it('F2.3: COMBAT_ANALYST_V (Combat Simulator) progresses Tier 1 -> Tier 2 -> Tier 3 and emits story beat', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 15,
        knowledge: 0,
        hintPacks: 0,
        activeReconBuff: 'START_FP_20',
        fieldProgress: {
          divesCompleted: 6,
          combatsWon: 12,
          apexDefeated: 2,
          shieldBreaks: 3,
          blueCachesOpened: 1,
          scarsCleared: 0,
          signalSweepsCompleted: 1,
        },
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Combat Simulator/i);
      expect(dialog).toHaveTextContent(/Run Recon Drills/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('ANALYST_1');
      });
      expect(dialog).toHaveTextContent(/Shatter the Shields/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('ANALYST_2');
      });
      expect(dialog).toHaveTextContent(/Down the Gatekeepers/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        const saved = readPersistedSlot(1);
        expect(saved?.claimedCrewRequests).toEqual(['ANALYST_1', 'ANALYST_2', 'ANALYST_3']);
        expect(saved?.knowledge).toBe(235); // 50 + 75 + 110
        expect(saved?.hintPacks).toBe(4); // 1 + 1 + 2
      });
    });

    it('F2.4: BOTANIST_AI_CORE (The Green-Print) progresses Tier 1 -> Tier 2 -> Tier 3 with Cradle upgrade label', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 16,
        knowledge: 0,
        hintPacks: 0,
        lifetimeShardsExtracted: 1500,
        sectorMastery: {
          1: { proceduralCorrect: 15, conceptualCorrect: 10 },
        },
        fieldProgress: {
          divesCompleted: 5,
          combatsWon: 10,
          apexDefeated: 2,
          shieldBreaks: 3,
          blueCachesOpened: 1,
          scarsCleared: 0,
          signalSweepsCompleted: 1,
        },
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Green-Print/i);
      expect(dialog).toHaveTextContent(/Feed the Roots/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('BOTANIST_1');
      });
      expect(dialog).toHaveTextContent(/Sharpen Both Halves/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('BOTANIST_2');
      });
      expect(dialog).toHaveTextContent(/Awaken the Canopy/i);

      fireEvent.click(within(dialog).getByRole('button', { name: /Claim/i }));
      await waitFor(() => {
        const saved = readPersistedSlot(1);
        expect(saved?.claimedCrewRequests).toEqual(['BOTANIST_1', 'BOTANIST_2', 'BOTANIST_3']);
        expect(saved?.knowledge).toBe(240); // 45 + 75 + 120
        expect(saved?.hintPacks).toBe(4); // 1 + 1 + 2
      });
      expect(dialog).toHaveTextContent(/Bioluminescent Canopy/i);
    });

    it('F2.5: Completed 4/4 request chain shows completion badge and hides claim button', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 75,
        claimedCrewRequests: ['ARIS_1', 'ARIS_2', 'ARIS_3', 'ARIS_4'],
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Workbench/i);
      expect(within(dialog).queryByRole('button', { name: /Claim/i })).not.toBeInTheDocument();
      expect(dialog).toHaveTextContent(/4\/4|Complete/i);
    });
  });

  // =========================================================================
  // F3: Post-Dive `!` Alert Triggers
  // =========================================================================
  describe('F3: Post-Dive ! Alert Triggers', () => {
    it('F3.1: Claimable request triggers ! badge on unlocked station', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 10,
        knowledge: 0,
        unlockedLore: ['LOG_001', 'LOG_012'],
        reconRewardAvailable: false,
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 0,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const archivistBtn = screen.getAllByRole('button', { name: /Open Archivist Logs/i })[0];
      expect(within(archivistBtn).getByText('!')).toBeInTheDocument();
    });

    it('F3.2: Affordable Workbench upgrade (knowledge >= 75) triggers ! alert on Workbench', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        knowledge: 75,
        upgrades: { hp: 0, fp: 0, hints: 0 },
      });
      await enterHomeFromSlot(1);

      const workbenchBtn = screen.getAllByRole('button', { name: /Open Workbench/i })[0];
      expect(within(workbenchBtn).getByText('!')).toBeInTheDocument();
    });

    it('F3.3: Unequipped Loadout Chip triggers ! alert on Neural Chair (DIVE)', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        knowledge: 0,
        unlockedChips: ['STRUCTURAL_SIGHT'],
        equippedChips: [],
      });
      await enterHomeFromSlot(1);

      const diveBtn = screen.getAllByRole('button', { name: /Open Neural Chair/i })[0];
      expect(within(diveBtn).getByText('!')).toBeInTheDocument();
    });

    it('F3.4: Active Neural Scar alerts Neural Chair, and ready Signal Sweep alerts Combat Simulator', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 0,
        neuralScars: ['STATIC_EYE'],
        reconRewardAvailable: true,
        activeReconBuff: null,
      });
      await enterHomeFromSlot(1);

      const diveBtn = screen.getAllByRole('button', { name: /Open Neural Chair/i })[0];
      const simBtn = screen.getAllByRole('button', { name: /Open Combat Simulator/i })[0];
      expect(within(diveBtn).getByText('!')).toBeInTheDocument();
      expect(within(simBtn).getByText('!')).toBeInTheDocument();
    });

    it('F3.5: Diver Manual (GUIDE) never displays a ! alert even when all other stations alert', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 20,
        knowledge: 500,
        neuralScars: ['THE_BLUR'],
        unlockedChips: ['STRUCTURAL_SIGHT'],
        equippedChips: [],
        reconRewardAvailable: true,
        unlockedLore: ['LOG_001', 'LOG_012'],
        lifetimeShardsExtracted: 500,
      });
      await enterHomeFromSlot(1);

      const manualBtns = screen.getAllByRole('button', { name: /Open Diver Manual/i });
      for (const btn of manualBtns) {
        expect(within(btn).queryByText('!')).not.toBeInTheDocument();
      }
    });
  });

  // =========================================================================
  // F4: Architect Key Seals (Floors 5, 15, 30, 60) & Wake-Up Data
  // =========================================================================
  describe('F4: Architect Key Seals & Wake-Up Data', () => {
    it('F4.1: (4,3) Blast Door preserves Line 0 periscope observation at low and high restoration', () => {
      const lowView = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 5, lifetimeShardsExtracted: 0 })}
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
      const readoutLow = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      expect(readoutLow).toHaveTextContent(/gray clouds/i);
      lowView.unmount();

      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 30,
            lifetimeShardsExtracted: 4000,
          })}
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
      const readoutHigh = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      expect(readoutHigh).toHaveTextContent(/Bright green shoots/i);
    });

    it('F4.2: Floor 5 seal unlocks at maxExtractedFloor >= 5 and reports SEALS · 1/4', () => {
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
      const blastDoorBtn = screen.getByRole('button', { name: /Inspect Sealed Blast Door/i });
      fireEvent.click(blastDoorBtn);
      const readout = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      expect(readout).toHaveTextContent(/SEALS\s*·\s*1\/4/i);
      fireEvent.click(blastDoorBtn);
      expect(readout).toHaveTextContent(/SEALS\s*·\s*1\/4/i);
    });

    it('F4.3: Floor 15 and Floor 30 seals report SEALS · 2/4 and SEALS · 3/4', () => {
      const r15 = renderWithMotion(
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
      r15.unmount();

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

    it('F4.4: Floor 60 Seal unlocks when floor60ApexCleared is true -> SEALS · 4/4', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 60,
            floor60ApexCleared: true,
          })}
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
      fireEvent.click(blastDoorBtn);
      const readout = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      expect(readout).toHaveTextContent(/SEALS\s*·\s*4\/4/i);
    });

    it('F4.5: Wake-Up Broadcast opens at 4/4 seals and renders 3-slide LOG_777 finale', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        wakeUpBroadcastSeen: false,
      });
      await enterHomeFromSlot(1);

      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      const inspector = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      const triggerBtn = within(inspector).getByRole('button', {
        name: /Wake-Up Broadcast|Open Blast Door/i,
      });
      fireEvent.click(triggerBtn);

      const modal = await screen.findByRole('dialog');
      expect(modal).toHaveTextContent(/LOG_777|Architect/i);
    });
  });

  // =========================================================================
  // F5: Title Case Sector Formatters & Boss Intercepts
  // =========================================================================
  describe('F5: Title Case Sector & Enemy Formatting + Boss Intercepts', () => {
    it('F5.1: Sectors 1–6 render Title Case sector names without raw underscores in Dungeon HUD', () => {
      const expected = [
        [1, 'Surface Wastes'],
        [2, 'Logic Core'],
        [3, 'Data Vaults'],
        [4, 'The Archive'],
        [5, 'Neural Network'],
        [6, 'Quantum Core'],
      ] as const;

      for (const [tier, titleName] of expected) {
        const view = renderWithMotion(
          <Dungeon
            dungeon={makeDungeonState({ floor: (tier - 1) * 5 + 1, tier })}
            stats={makePlayerStats()}
            onMove={vi.fn()}
            onEject={vi.fn()}
          />
        );
        expect(document.body.textContent).toContain(titleName);
        expect(document.body.textContent).not.toMatch(/SURFACE_WASTES|LOGIC_CORE|DATA_VAULTS|THE_ARCHIVE|NEURAL_NETWORK|QUANTUM_CORE/);
        view.unmount();
      }
    });

    it('F5.2: Sectors 7–12 render Title Case sector names without raw underscores in Dungeon HUD', () => {
      const expected = [
        [7, 'Synapse Relay'],
        [8, 'Void Walker'],
        [9, 'Chrono Wraith'],
        [10, 'Omega Construct'],
        [11, 'Proportion Matrix'],
        [12, 'Rational Abyss'],
      ] as const;

      for (const [tier, titleName] of expected) {
        const view = renderWithMotion(
          <Dungeon
            dungeon={makeDungeonState({ floor: (tier - 1) * 5 + 1, tier })}
            stats={makePlayerStats()}
            onMove={vi.fn()}
            onEject={vi.fn()}
          />
        );
        expect(document.body.textContent).toContain(titleName);
        expect(document.body.textContent).not.toMatch(/SYNAPSE_RELAY|VOID_WALKER|CHRONO_WRAITH|OMEGA_CONSTRUCT|PROPORTION_MATRIX|RATIONAL_ABYSS/);
        view.unmount();
      }
    });

    it('F5.3: Combat HUD and intro display Title Case enemy/sector names without SURFACE_WASTES or *_APEX', () => {
      renderWithMotion(
        <Combat
          stats={makePlayerStats()}
          enemy={makeEnemy({
            type: 'SURFACE_WASTES_APEX',
            variant: 4,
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
      expect(document.body.textContent).toMatch(/Surface Wastes/i);
      expect(document.body.textContent).not.toContain('SURFACE_WASTES');
      expect(document.body.textContent).not.toContain('_APEX');
    });

    it('F5.4: Sector Apex Boss Intercepts appear on Floors 5, 15, 30, 60 in Combat', () => {
      const milestones = [
        { tier: 1, floor: 5, type: 'SURFACE_WASTES_APEX' },
        { tier: 3, floor: 15, type: 'DATA_VAULTS_APEX' },
        { tier: 6, floor: 30, type: 'QUANTUM_CORE_APEX' },
        { tier: 12, floor: 60, type: 'RATIONAL_ABYSS_APEX' },
      ];

      for (const { tier, floor, type } of milestones) {
        const view = renderWithMotion(
          <Combat
            stats={makePlayerStats()}
            enemy={makeEnemy({ type, variant: 1, isApex: true, shieldLayers: 1, maxShieldLayers: 1 })}
            tier={tier}
            floor={floor}
            slotId={1}
            onWin={vi.fn()}
            onLose={vi.fn()}
            onUpdateStats={vi.fn()}
          />
        );
        // Boss Intercept transmission is visible in intro and/or post-skip idle banner
        expect(document.body.textContent).toMatch(/Intercept|Seal|Architect|Apex|Sentinel/i);
        fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
        expect(document.body.textContent).toMatch(/Floor|Seal|Shield|Sector|Sentinel|Architect/i);
        view.unmount();
      }
    });

    it('F5.5: ArchivistStation Sector Mastery displays Title Case names across all 12 sectors', () => {
      renderWithMotion(
        <ArchivistStation
          unlockedLore={[]}
          sectorMastery={{}}
          maxExtractedFloor={60}
          initialTab="MASTERY"
        />
      );
      expect(screen.getByText(/Surface Wastes/i)).toBeInTheDocument();
      expect(screen.getByText(/The Archive/i)).toBeInTheDocument();
      expect(screen.getByText(/Rational Abyss/i)).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/SURFACE_WASTES|RATIONAL_ABYSS/);
    });
  });

  // =========================================================================
  // F6: Station Crew Request UI & Cradle Visual Upgrades
  // =========================================================================
  describe('F6: Station Crew Request UI & Cradle Visual Upgrades', () => {
    it('F6.1: CrewRequestCard renders inside Workbench, Archivist, Simulator, and Garden under CrewResidentBanner', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 15,
        knowledge: 100,
        unlockedLore: ['LOG_001'],
        lifetimeShardsExtracted: 300,
      });
      await enterHomeFromSlot(1);

      const d1 = await openHomeStation(/Open Workbench/i);
      expect(d1).toHaveTextContent(/Dr\. Aris Thorne/i);
      expect(d1).toHaveTextContent(/Power Up the Rig/i);
      await closeHomeStation();

      const d2 = await openHomeStation(/Open Archivist Logs/i);
      expect(d2).toHaveTextContent(/DIVER_77/i);
      expect(d2).toHaveTextContent(/Pull From the Static/i);
      await closeHomeStation();

      const d3 = await openHomeStation(/Open Combat Simulator/i);
      expect(d3).toHaveTextContent(/COMBAT_ANALYST_V/i);
      expect(d3).toHaveTextContent(/Run Recon Drills/i);
      await closeHomeStation();

      const d4 = await openHomeStation(/Open Green-Print/i);
      expect(d4).toHaveTextContent(/BOTANIST_AI_CORE/i);
      expect(d4).toHaveTextContent(/Feed the Roots/i);
      await closeHomeStation();
    });

    it('F6.2: Deeper crew dialogue reflects completed requests', () => {
      const before = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({ maxExtractedFloor: 5, claimedCrewRequests: [] })}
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
      fireEvent.click(screen.getAllByRole('button', { name: /Open Workbench/i })[0]);
      const dlgBefore = screen.getByRole('dialog').textContent;
      before.unmount();

      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 5,
            claimedCrewRequests: ['ARIS_1', 'ARIS_2'],
          })}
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
      fireEvent.click(screen.getAllByRole('button', { name: /Open Workbench/i })[0]);
      const dlgAfter = screen.getByRole('dialog').textContent;
      expect(dlgAfter).not.toBe(dlgBefore);
    });

    it('F6.3: Completing crew requests upgrades station visual state on the 5x5 Cradle grid', () => {
      const { container } = renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 15,
            claimedCrewRequests: ['ARIS_1', 'DIVER77_1', 'ANALYST_1', 'BOTANIST_1'],
          })}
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
      // Cradle visual upgrade marker or brightened border/conduit indicator
      const upgradedTiles = container.querySelectorAll('[data-visual-tier]:not([data-visual-tier="0"])');
      expect(upgradedTiles.length).toBeGreaterThan(0);
    });

    it('F6.4: Completing BOTANIST_AI_CORE requests adds extra Green-Print flora on Cradle/Garden', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 16,
        lifetimeShardsExtracted: 400,
        claimedCrewRequests: ['BOTANIST_1', 'BOTANIST_2'],
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Green-Print/i);
      expect(dialog).toHaveTextContent(/Green-Print Ferns Sprouted|flora|bloom/i);
    });

    it('F6.5: CrewRequestCard shows progress counter and instant Shards + Hint Pack reward preview', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        fieldProgress: {
          divesCompleted: 1,
          combatsWon: 1,
          apexDefeated: 0,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);
      const dialog = await openHomeStation(/Open Workbench/i);
      expect(dialog).toHaveTextContent(/1\s*\/\s*4/);
      expect(dialog).toHaveTextContent(/40.*Shard/i);
      expect(dialog).toHaveTextContent(/1.*Hint/i);
    });
  });

  // =========================================================================
  // F7: HomeBase ! Badges, Blast Door 4-Seal Pips & Wake-Up Modal
  // =========================================================================
  describe('F7: HomeBase ! Badges, Blast Door Pips & Wake-Up Modal', () => {
    it('F7.1: ! pulse badges render on BOTH 5x5 grid tiles and desktop sidebar buttons', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 5,
            knowledge: 100,
            neuralScars: ['STATIC_EYE'],
          })}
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
      const gridAlert = screen.getByLabelText('Neural Chair alert');
      const sidebarAlert = screen.getByLabelText('Neural Chair sidebar alert');
      expect(gridAlert).toHaveTextContent('!');
      expect(sidebarAlert).toHaveTextContent('!');
      expect(gridAlert.closest('button')).toBeInTheDocument();
      expect(sidebarAlert.closest('button')).toBeInTheDocument();
      expect(gridAlert.closest('button')).not.toBe(sidebarAlert.closest('button'));
    });

    it('F7.2: (4,3) Sealed Blast Door tile renders 4 Architect Key Seal pips reflecting unlocked count', () => {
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
      const blastDoorBtn = screen.getByRole('button', { name: /Inspect Sealed Blast Door/i });
      const pipsContainer = within(blastDoorBtn).getByLabelText(/Architect Key Seals: 2 of 4/i);
      expect(pipsContainer).toBeInTheDocument();
    });

    it('F7.3: Selecting (4,3) Blast Door at 4/4 seals exposes Wake-Up Broadcast button', () => {
      renderWithMotion(
        <HomeBase
          stats={hydrateTestStats({
            maxExtractedFloor: 60,
            floor60ApexCleared: true,
          })}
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
      const inspector = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
      expect(
        within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
      ).toBeInTheDocument();
    });

    it('F7.4: Stepping through all 3 slides of WakeUpBroadcastModal completes and sets wakeUpBroadcastSeen', async () => {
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
      // Advance 3 slides
      for (let i = 0; i < 3; i++) {
        const nextBtn = within(modal).getByRole('button', {
          name: /Next|Continue|Unseal|Complete|Return/i,
        });
        fireEvent.click(nextBtn);
      }

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(readPersistedSlot(1)?.wakeUpBroadcastSeen).toBe(true);
    });

    it('F7.5: Wake-Up Broadcast remains replayable when wakeUpBroadcastSeen is already true', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        wakeUpBroadcastSeen: true,
      });
      await enterHomeFromSlot(1);

      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      const replayBtn = screen.getByRole('button', { name: /Wake-Up Broadcast|Replay/i });
      fireEvent.click(replayBtn);

      const modal = await screen.findByRole('dialog');
      expect(modal).toHaveTextContent(/LOG_777|Architect/i);
    });
  });

  // =========================================================================
  // F8: Contextual First-Encounter Onboarding Callouts
  // =========================================================================
  describe('F8: Contextual First-Encounter Onboarding Callouts', () => {
    it('F8.1: NEURAL_SCAR 1-line callout renders in DiveStation when player has a scar and is dismissible', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        neuralScars: ['STATIC_EYE'],
        seenOnboardingCallouts: [],
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Neural Chair/i);
      const note = within(dialog).getByRole('note', { name: /Neural Scar/i });
      expect(note).toBeInTheDocument();

      fireEvent.click(within(note).getByRole('button', { name: /Dismiss/i }));
      await waitFor(() => {
        expect(within(dialog).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
      });
    });

    it('F8.2: LOADOUT_CHIP 1-line callout renders in DiveStation when player has unlocked chips and is dismissible', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        unlockedChips: ['STRUCTURAL_SIGHT'],
        seenOnboardingCallouts: [],
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Neural Chair/i);
      const note = within(dialog).getByRole('note', { name: /Loadout Chip/i });
      expect(note).toBeInTheDocument();

      fireEvent.click(within(note).getByRole('button', { name: /Dismiss/i }));
      await waitFor(() => {
        expect(within(dialog).queryByRole('note', { name: /Loadout Chip/i })).not.toBeInTheDocument();
      });
    });

    it('F8.3: BLUE_CACHE callout renders in LockModal, is non-blocking (lock solvable), and dismissible', () => {
      const onSuccess = vi.fn();
      renderWithMotion(
        <LockModal
          tier={1}
          playerHp={100}
          playerMaxHp={100}
          onSuccess={onSuccess}
          onMiss={vi.fn()}
          onClose={vi.fn()}
        />
      );
      const note = screen.getByRole('note', { name: /Blue Cache/i });
      expect(note).toBeInTheDocument();

      // Non-blocking: solver can still answer while callout is open
      solveVisiblePrompt();

      // And callout is dismissible if still mounted (or check dismiss directly in fresh render)
      const second = renderWithMotion(
        <LockModal
          tier={1}
          playerHp={100}
          playerMaxHp={100}
          onSuccess={vi.fn()}
          onMiss={vi.fn()}
          onClose={vi.fn()}
        />
      );
      const note2 = within(second.container).getByRole('note', { name: /Blue Cache/i });
      fireEvent.click(within(note2).getByRole('button', { name: /Dismiss/i }));
      expect(within(second.container).queryByRole('note', { name: /Blue Cache/i })).not.toBeInTheDocument();
    });

    it('F8.4: LOGIC_SHIELD callout renders in Combat against shielded Apex Sentinel, is non-blocking, and dismissible', () => {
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
      const note = screen.getByRole('note', { name: /Logic Shield/i });
      expect(note).toBeInTheDocument();

      // Non-blocking: Shield Break input works without dismissing
      solveVisiblePrompt();

      // Dismissible
      fireEvent.click(within(note).getByRole('button', { name: /Dismiss/i }));
      expect(screen.queryByRole('note', { name: /Logic Shield/i })).not.toBeInTheDocument();
    });

    it('F8.5: Dismissing NEURAL_SCAR callout in DiveStation does not dismiss LOADOUT_CHIP callout', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        neuralScars: ['STATIC_EYE'],
        unlockedChips: ['STRUCTURAL_SIGHT'],
        seenOnboardingCallouts: [],
      });
      await enterHomeFromSlot(1);

      const dialog = await openHomeStation(/Open Neural Chair/i);
      const scarNote = within(dialog).getByRole('note', { name: /Neural Scar/i });
      fireEvent.click(within(scarNote).getByRole('button', { name: /Dismiss/i }));

      await waitFor(() => {
        expect(within(dialog).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
      });
      expect(within(dialog).getByRole('note', { name: /Loadout Chip/i })).toBeInTheDocument();
    });
  });

  // =========================================================================
  // F9: Combat, Dungeon, TrainingSim & ArchivistStation Polish
  // =========================================================================
  describe('F9: Combat, Dungeon & TrainingSim Polish', () => {
    it('F9.1: Dungeon renders dynamic Floor ${floor} Apex Sentinel title on Floors 15, 30, 60', () => {
      for (const [floor, tier] of [
        [15, 3],
        [30, 6],
        [60, 12],
      ] as const) {
        const view = renderWithMotion(
          <Dungeon
            dungeon={makeDungeonState({
              floor,
              tier,
              enemies: [
                makeEnemy({
                  type: 'APEX',
                  isApex: true,
                  shieldLayers: 2,
                  maxShieldLayers: 2,
                }),
              ],
            })}
            stats={makePlayerStats()}
            onMove={vi.fn()}
            onEject={vi.fn()}
          />
        );
        expect(screen.getByTitle(`Floor ${floor} Apex Sentinel`)).toBeInTheDocument();
        expect(screen.queryByTitle('Floor 5 Apex Sentinel')).not.toBeInTheDocument();
        view.unmount();
      }
    });

    it('F9.2: Combat displays Sector Apex Boss Intercept in intro AND initial idle banner', () => {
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
      const introBtn = screen.getByRole('button', { name: /Skip battle intro/i });
      expect(introBtn.textContent?.length).toBeGreaterThan(30);
      fireEvent.click(introBtn);

      // Idle banner after intro shows Boss Intercept / Apex Shield guidance
      expect(document.body.textContent).toMatch(/Logic Shield|Seal|Surface Wastes|Sentinel/i);
    });

    it('F9.3: Combat passes shieldBreaks metadata in onWin after shattering Apex Logic Shield', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const onWin = vi.fn((_shards: number, _meta?: { shieldBreaks?: number }) => {});

      const Harness: React.FC = () => {
        const [stats, setStats] = React.useState(makePlayerStats());
        return (
          <Combat
            stats={stats}
            enemy={makeEnemy({
              hp: 20,
              maxHp: 20,
              type: 'SURFACE_WASTES_APEX',
              variant: 1,
              isApex: true,
              shieldLayers: 1,
              maxShieldLayers: 1,
            })}
            tier={1}
            floor={5}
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
      expect(onWin.mock.calls[0][1]?.shieldBreaks).toBe(1);
    });

    it('F9.4: TrainingSim header renders Title Case enemy/sector display name without raw underscores', () => {
      renderWithMotion(<TrainingSim variantId="1-1" onClose={vi.fn()} />);
      const heading = screen.getByRole('heading');
      expect(heading.textContent).toMatch(/Surface Wastes/i);
      expect(heading.textContent).not.toContain('SURFACE_WASTES');
    });

    it('F9.5: Dungeon header renders Title Case sector name alongside Floor', () => {
      renderWithMotion(
        <Dungeon
          dungeon={makeDungeonState({ floor: 6, tier: 2 })}
          stats={makePlayerStats()}
          onMove={vi.fn()}
          onEject={vi.fn()}
        />
      );
      expect(document.body.textContent).toMatch(/Logic Core/i);
      expect(document.body.textContent).toMatch(/Floor 6/i);
      expect(document.body.textContent).not.toContain('LOGIC_CORE');
    });
  });

  // =========================================================================
  // F10: Full <App /> Integration
  // =========================================================================
  describe('F10: Full <App /> Integration', () => {
    it('F10.1: Full Title -> Fresh Slot -> ColdOpen -> Home -> Dive -> Combat Win -> Return loop', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      renderWithMotion(<App />);

      fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
      const skipCold = await screen.findByRole('button', { name: /Skip intro briefing/i });
      fireEvent.click(skipCold);

      await screen.findByText(/The Cradle Bunker/i);
      await openHomeStation(/Open Neural Chair/i);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));

      await screen.findByRole('button', { name: /Open system menu/i });
      const res = await navigateDungeonTo(['PATROL_ENEMY'], 80);
      expect(res).toBe('COMBAT');

      await completeActiveCombat();
      await screen.findByRole('button', { name: /Open system menu/i });

      // Eject back to HomeBase
      fireEvent.click(screen.getByRole('button', { name: /Open system menu/i }));
      fireEvent.click(screen.getByRole('button', { name: /Emergency Eject/i }));
      await screen.findByText(/The Cradle Bunker/i);

      const saved = readPersistedSlot(1);
      expect((saved?.fieldProgress as Record<string, number>)?.combatsWon).toBeGreaterThanOrEqual(1);
    });

    it('F10.2: <App /> handleClaimCrewRequest persists Shards, Hint Packs & claimedCrewRequests to localStorage', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 5,
        knowledge: 100,
        hintPacks: 0,
        fieldProgress: {
          divesCompleted: 2,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 1,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      });
      await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Workbench/i);
      fireEvent.click(within(dlg).getByRole('button', { name: /Claim/i }));

      await waitFor(() => {
        const saved = readPersistedSlot(1);
        expect(saved?.knowledge).toBe(140);
        expect(saved?.hintPacks).toBe(1);
        expect(saved?.claimedCrewRequests).toContain('ARIS_1');
      });
    });

    it('F10.3: <App /> handleDismissCallout persists seenOnboardingCallouts to localStorage and keeps it hidden', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 1,
        neuralScars: ['THE_BLUR'],
        seenOnboardingCallouts: [],
      });
      const view = await enterHomeFromSlot(1);

      const dlg = await openHomeStation(/Open Neural Chair/i);
      const note = within(dlg).getByRole('note', { name: /Neural Scar/i });
      fireEvent.click(within(note).getByRole('button', { name: /Dismiss/i }));

      await waitFor(() => {
        expect(readPersistedSlot(1)?.seenOnboardingCallouts).toContain('NEURAL_SCAR');
      });

      // Reload app in same slot -> callout stays hidden
      view.unmount();
      await enterHomeFromSlot(1);
      const dlg2 = await openHomeStation(/Open Neural Chair/i);
      expect(within(dlg2).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
    });

    it('F10.4: <App /> handleTriggerWakeUpBroadcast persists wakeUpBroadcastSeen to localStorage', async () => {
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

      for (let i = 0; i < 3; i++) {
        fireEvent.click(
          within(modal).getByRole('button', { name: /Next|Continue|Unseal|Complete|Return/i })
        );
      }

      await waitFor(() => {
        expect(readPersistedSlot(1)?.wakeUpBroadcastSeen).toBe(true);
      });
    });

    it('F10.5: Switching between Slot 01 and Slot 02 isolates v7 progression state', async () => {
      seedSaveSlot(1, {
        maxExtractedFloor: 60,
        floor60ApexCleared: true,
        wakeUpBroadcastSeen: true,
        claimedCrewRequests: ['ARIS_1', 'ARIS_2'],
        seenOnboardingCallouts: ['NEURAL_SCAR', 'BLUE_CACHE'],
      });
      seedSaveSlot(2, {
        maxExtractedFloor: 1,
        floor60ApexCleared: false,
        wakeUpBroadcastSeen: false,
        claimedCrewRequests: [],
        seenOnboardingCallouts: [],
        neuralScars: ['STATIC_EYE'],
      });

      await enterHomeFromSlot(1);
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*4\/4/i);

      // Logout to Title and select Slot 02
      fireEvent.click(screen.getByRole('button', { name: /Return to Title Screen/i }));
      fireEvent.click(await screen.findByRole('button', { name: /Slot 02/i }));
      await screen.findByText(/The Cradle Bunker/i);

      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(/SEALS\s*·\s*0\/4/i);

      const dlg = await openHomeStation(/Open Neural Chair/i);
      expect(within(dlg).getByRole('note', { name: /Neural Scar/i })).toBeInTheDocument();
      expect(readPersistedSlot(1)?.claimedCrewRequests).toEqual(['ARIS_1', 'ARIS_2']);
      expect(readPersistedSlot(2)?.claimedCrewRequests).toEqual([]);
    });
  });
});

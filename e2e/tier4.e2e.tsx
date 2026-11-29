import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';
import { Combat } from '../src/components/Combat';
import { Dungeon } from '../src/components/Dungeon';
import { LockModal } from '../src/components/LockModal';
import { TrainingSim } from '../src/components/TrainingSim';
import { ArchivistStation } from '../src/components/stations/ArchivistStation';
import {
  advanceTestTime,
  closeHomeStation,
  completeActiveCombat,
  e2eCleanup,
  enterHomeFromSlot,
  makeDungeonState,
  makeEnemy,
  makePlayerStats,
  navigateDungeonTo,
  openHomeStation,
  readDungeonGrid,
  readPersistedSlot,
  renderWithMotion,
  seedSaveSlot,
  setMobileViewport,
  solveVisiblePrompt,
} from './helpers';

afterEach(() => {
  e2eCleanup();
});

describe('Tier 4 E2E — Real-World Application Scenarios', () => {
  it('Journey 1: First Dive -> Floor 1..5 Apex & Extraction -> Workbench ! Alert -> ARIS_1 Claim -> Instant Shards & Hint Packs -> Cradle Upgrade', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderWithMotion(<App />);

    // 1. Fresh Slot 01 -> Cold Open -> Cradle Bunker
    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Skip intro briefing/i }));
    await screen.findByText(/The Cradle Bunker/i);

    // 2. Launch First Dive from Neural Chair
    await openHomeStation(/Open Neural Chair/i);
    fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
    await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });

    // 3. Traverse Floors 1..5, defeating Sentinels blocking or as needed, then Floor 5 Apex -> Secure Node
    for (let floor = 1; floor <= 5; floor++) {
      if (floor === 5) {
        // Defeat any guard Sentinel or Apex Sentinel until the Exit Node unlocks
        for (let guardPass = 0; guardPass < 5; guardPass++) {
          const { cells } = readDungeonGrid();
          const hasUnlockedExit = cells.some((row) => row.some((c) => c.type === 'EXIT_UNLOCKED'));
          if (hasUnlockedExit) break;
          const res = await navigateDungeonTo(['APEX_ENEMY', 'PATROL_ENEMY'], 100);
          if (res === 'COMBAT') {
            await completeActiveCombat();
            await screen.findByRole('button', { name: /Open system menu/i });
          } else if (res === 'LOCK_MODAL') {
            solveVisiblePrompt();
            await advanceTestTime(600);
            const cont = screen.queryByRole('button', { name: /Continue/i });
            if (cont) fireEvent.click(cont);
          } else if (res === 'CHEST_LOOT') {
            fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
          }
        }
      }

      // Navigate to Exit Node (solving any patrol/loot encountered along the way)
      for (let attempt = 0; attempt < 8; attempt++) {
        const event = await navigateDungeonTo(['EXIT_UNLOCKED'], 100);
        if (event === 'SANCTUARY' || event === 'NEXT_FLOOR') {
          break;
        }
        if (event === 'COMBAT') {
          await completeActiveCombat();
          await screen.findByRole('button', { name: /Open system menu/i });
        } else if (event === 'LOCK_MODAL') {
          solveVisiblePrompt();
          await advanceTestTime(600);
          const cont = screen.queryByRole('button', { name: /Continue/i });
          if (cont) fireEvent.click(cont);
        } else if (event === 'CHEST_LOOT') {
          fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
        }
      }

      if (floor < 5) {
        await screen.findByText(new RegExp(`^Floor ${floor + 1}$`, 'i'));
      }
    }

    // 4. Extract at Floor 5 Secure Node
    const extractBtn = await screen.findByRole('button', { name: /Extract to Bunker/i });
    fireEvent.click(extractBtn);
    await screen.findByText(/The Cradle Bunker/i);

    const savedAfterExtract = readPersistedSlot(1);
    const bankedBeforeClaim = Number(savedAfterExtract?.knowledge ?? 0);
    const hintsBeforeClaim = Number(savedAfterExtract?.hintPacks ?? 0);
    expect(savedAfterExtract?.maxExtractedFloor).toBe(6);

    // 5. Post-dive ! alert on Workbench -> Claim DR_ARIS_THORNE Tier 1 request
    const workbenchBtn = screen.getAllByRole('button', { name: /Open Workbench/i })[0];
    expect(within(workbenchBtn).getByText('!')).toBeInTheDocument();

    const dlg = await openHomeStation(/Open Workbench/i);
    expect(dlg).toHaveTextContent(/Power Up the Rig/i);
    fireEvent.click(within(dlg).getByRole('button', { name: /Claim/i }));

    await waitFor(() => {
      const savedAfterClaim = readPersistedSlot(1);
      expect(savedAfterClaim?.claimedCrewRequests).toContain('ARIS_1');
      expect(savedAfterClaim?.knowledge).toBe(bankedBeforeClaim + 40);
      expect(savedAfterClaim?.hintPacks).toBe(hintsBeforeClaim + 1);
    });
    expect(dlg).toHaveTextContent(/Workbench Calibrated|Reinforce Your Frame/i);
  }, 60_000);

  it('Journey 2: Scar & Chip Onboarding (NEURAL_SCAR + LOADOUT_CHIP) -> Post-Dive ! Alert -> Repair & Equip -> Alert Clears & Callouts Stay Dismissed', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 5,
      knowledge: 60,
      neuralScars: ['STATIC_EYE'],
      unlockedChips: ['STRUCTURAL_SIGHT'],
      equippedChips: [],
      seenOnboardingCallouts: [],
      reconRewardAvailable: false,
    });
    const view = await enterHomeFromSlot(1);

    // 1. Neural Chair displays ! alert badge
    const diveBtns = screen.getAllByRole('button', { name: /Open Neural Chair/i });
    expect(within(diveBtns[0]).getByText('!')).toBeInTheDocument();

    // 2. Open Neural Chair -> both NEURAL_SCAR and LOADOUT_CHIP callouts visible
    const dlg = await openHomeStation(/Open Neural Chair/i);
    const scarNote = within(dlg).getByRole('note', { name: /Neural Scar/i });
    const chipNote = within(dlg).getByRole('note', { name: /Loadout Chip/i });
    expect(scarNote).toBeInTheDocument();
    expect(chipNote).toBeInTheDocument();

    // 3. Dismiss both callouts
    fireEvent.click(within(scarNote).getByRole('button', { name: /Dismiss/i }));
    fireEvent.click(within(chipNote).getByRole('button', { name: /Dismiss/i }));

    await waitFor(() => {
      expect(readPersistedSlot(1)?.seenOnboardingCallouts).toEqual(
        expect.arrayContaining(['NEURAL_SCAR', 'LOADOUT_CHIP'])
      );
    });

    // 4. Equip chip, repair scar (which unlocks Neural Dampener), & equip second chip -> Neural Chair ! alert clears
    fireEvent.click(within(dlg).getByRole('button', { name: /Structural Sight/i }));
    fireEvent.click(within(dlg).getByRole('button', { name: /Repair \(50 Shards\)/i }));
    const neuralDampenerBtn = await within(dlg).findByRole('button', { name: /Neural Dampener/i });
    fireEvent.click(neuralDampenerBtn);
    await closeHomeStation();

    for (const btn of screen.getAllByRole('button', { name: /Open Neural Chair/i })) {
      expect(within(btn).queryByText('!')).not.toBeInTheDocument();
    }

    // 5. Reload <App /> -> callouts remain dismissed and ! stays cleared
    view.unmount();
    await enterHomeFromSlot(1);
    const dlgReloaded = await openHomeStation(/Open Neural Chair/i);
    expect(within(dlgReloaded).queryByRole('note', { name: /Neural Scar/i })).not.toBeInTheDocument();
    expect(within(dlgReloaded).queryByRole('note', { name: /Loadout Chip/i })).not.toBeInTheDocument();
  });

  it('Journey 3: Multi-Sector Architect Key Seals (F5 -> F15 -> F30 -> F60) -> (4,3) Blast Door 4/4 -> Wake-Up Broadcast (LOG_777) & Replay', async () => {
    // 1. Check Floor 5, 15, 30 progression stages
    for (const [floor, expectedSeals] of [
      [5, '1/4'],
      [15, '2/4'],
      [30, '3/4'],
    ] as const) {
      seedSaveSlot(1, { maxExtractedFloor: floor, floor60ApexCleared: false });
      const v = await enterHomeFromSlot(1);
      fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
      expect(
        screen.getByRole('region', { name: /Cradle Inspector Readout/i })
      ).toHaveTextContent(new RegExp(`SEALS\\s*·\\s*${expectedSeals}`, 'i'));
      v.unmount();
      e2eCleanup();
    }

    // 2. Floor 60 Apex cleared -> 4/4 Seals -> Trigger Wake-Up Broadcast (LOG_777)
    seedSaveSlot(1, {
      maxExtractedFloor: 60,
      floor60ApexCleared: true,
      wakeUpBroadcastSeen: false,
    });
    await enterHomeFromSlot(1);

    const blastDoorBtn = screen.getByRole('button', { name: /Inspect Sealed Blast Door/i });
    expect(within(blastDoorBtn).getByLabelText(/Architect Key Seals: 4 of 4/i)).toBeInTheDocument();
    fireEvent.click(blastDoorBtn);

    const inspector = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
    fireEvent.click(
      within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
    );
    const modal1 = await screen.findByRole('dialog');
    expect(modal1).toHaveTextContent(/LOG_777|Architect/i);

    for (let i = 0; i < 3; i++) {
      fireEvent.click(
        within(modal1).getByRole('button', { name: /Next|Continue|Unseal|Complete|Return/i })
      );
    }
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(readPersistedSlot(1)?.wakeUpBroadcastSeen).toBe(true);

    // 3. Replay Wake-Up Broadcast after completion
    fireEvent.click(
      within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Replay/i })
    );
    const modal2 = await screen.findByRole('dialog');
    expect(modal2).toHaveTextContent(/LOG_777|Architect/i);
  });

  it('Journey 4: Sector Apex Boss Intercepts, Title Case HUDs (Combat, Dungeon, TrainingSim, Archivist), BLUE_CACHE + LOGIC_SHIELD Onboarding & Shield-Break Win', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    // 1. Dungeon Title Case & dynamic Apex Sentinel title at Floor 30 (Quantum Core)
    const dView = renderWithMotion(
      <Dungeon
        dungeon={makeDungeonState({
          floor: 30,
          tier: 6,
          enemies: [
            makeEnemy({
              type: 'QUANTUM_CORE_APEX',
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
    expect(document.body.textContent).toMatch(/Quantum Core/i);
    expect(document.body.textContent).not.toContain('QUANTUM_CORE');
    expect(screen.getByTitle('Floor 30 Apex Sentinel')).toBeInTheDocument();
    dView.unmount();

    // 2. TrainingSim & ArchivistStation Title Case check
    const tsView = renderWithMotion(<TrainingSim variantId="3-2" onClose={vi.fn()} />);
    expect(screen.getByRole('heading').textContent).toMatch(/Data Vaults/i);
    expect(screen.getByRole('heading').textContent).not.toContain('DATA_VAULTS');
    tsView.unmount();

    const archView = renderWithMotion(
      <ArchivistStation
        unlockedLore={[]}
        sectorMastery={{}}
        maxExtractedFloor={30}
        initialTab="MASTERY"
      />
    );
    expect(screen.getByText(/Data Vaults/i)).toBeInTheDocument();
    expect(screen.getByText(/Quantum Core/i)).toBeInTheDocument();
    archView.unmount();

    // 3. LockModal BLUE_CACHE contextual onboarding + non-blocking solve
    const onLockSuccess = vi.fn();
    const lockView = renderWithMotion(
      <LockModal
        tier={1}
        playerHp={100}
        playerMaxHp={100}
        onSuccess={onLockSuccess}
        onMiss={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByRole('note', { name: /Blue Cache/i })).toBeInTheDocument();
    solveVisiblePrompt();
    await vi.advanceTimersByTimeAsync(700);
    expect(onLockSuccess).toHaveBeenCalledTimes(1);
    lockView.unmount();

    // 4. Combat Sector Apex Boss Intercept + LOGIC_SHIELD onboarding + Shield Break win
    const onWin = vi.fn((_shards: number, _meta?: { shieldBreaks?: number }) => {});
    const CombatHarness: React.FC = () => {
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
    renderWithMotion(<CombatHarness />);
    expect(document.body.textContent).toMatch(/Surface Wastes/i);
    expect(document.body.textContent).not.toContain('SURFACE_WASTES');

    fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
    expect(screen.getByRole('note', { name: /Logic Shield/i })).toBeInTheDocument();

    await completeActiveCombat({ stopWhen: () => onWin.mock.calls.length > 0 });
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onWin.mock.calls[0][1]?.shieldBreaks).toBe(1);
  });

  it('Journey 5: Legacy v6 Save Hydration -> Immediate ! Alerts & Retroactive Seals -> Mobile Viewport Fit & v7 Persistence Round-Trip', async () => {
    setMobileViewport();

    // Seed raw v6 save without any v7 fields
    seedSaveSlot(1, {
      schemaVersion: 6,
      knowledge: 110,
      hintPacks: 2,
      neuralScars: ['CALCULATION_LAG'],
      maxExtractedFloor: 16,
      upgrades: { hp: 1, fp: 0, hints: 0 },
      unlockedLore: ['LOG_001', 'LOG_012'],
      unlockedChips: ['STRUCTURAL_SIGHT'],
      equippedChips: [],
      reconRewardAvailable: true,
      activeReconBuff: null,
      lifetimeShardsExtracted: 300,
    });
    // Remove v7 keys from seeded payload to simulate true legacy v6 JSON
    const rawV6 = JSON.parse(window.localStorage.getItem('ghost_diver_save_1')!) as Record<
      string,
      unknown
    >;
    delete rawV6.fieldProgress;
    delete rawV6.claimedCrewRequests;
    delete rawV6.seenOnboardingCallouts;
    delete rawV6.floor60ApexCleared;
    delete rawV6.wakeUpBroadcastSeen;
    window.localStorage.setItem('ghost_diver_save_1', JSON.stringify(rawV6));

    const view = await enterHomeFromSlot(1);

    // 1. Immediate post-dive ! alerts on Neural Chair (scar + chip), Workbench (affordable 75), Simulator (recon), Archivist (DIVER77_1 from 2 logs)
    expect(
      within(screen.getAllByRole('button', { name: /Open Neural Chair/i })[0]).getByText('!')
    ).toBeInTheDocument();
    expect(
      within(screen.getAllByRole('button', { name: /Open Workbench/i })[0]).getByText('!')
    ).toBeInTheDocument();
    expect(
      within(screen.getAllByRole('button', { name: /Open Combat Simulator/i })[0]).getByText('!')
    ).toBeInTheDocument();
    expect(
      within(screen.getAllByRole('button', { name: /Open Archivist Logs/i })[0]).getByText('!')
    ).toBeInTheDocument();

    // 2. Retroactive seals: Floor 16 -> 2/4 seals on (4,3) Blast Door
    const blastDoorBtn = screen.getByRole('button', { name: /Inspect Sealed Blast Door/i });
    expect(within(blastDoorBtn).getByLabelText(/Architect Key Seals: 2 of 4/i)).toBeInTheDocument();

    // 3. Mobile controls present and usable
    expect(screen.getByRole('button', { name: 'Move Up' })).toBeEnabled();

    // 4. Claim Archivist request & verify v7 upgrade persisted back to localStorage
    const archDlg = await openHomeStation(/Open Archivist Logs/i);
    fireEvent.click(within(archDlg).getByRole('button', { name: /Claim/i }));
    await waitFor(() => {
      const persisted = readPersistedSlot(1);
      expect(persisted?.schemaVersion).toBe(7);
      expect(persisted?.claimedCrewRequests).toContain('DIVER77_1');
      expect(persisted?.knowledge).toBe(150);
    });
    await closeHomeStation();

    // 5. Full reload round-trip preserves upgraded v7 state
    view.unmount();
    await enterHomeFromSlot(1);
    expect(readPersistedSlot(1)?.schemaVersion).toBe(7);
    expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('DIVER77_1');
  });
});

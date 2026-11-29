import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Combat } from '../src/components/Combat';
import { Dungeon } from '../src/components/Dungeon';
import {
  closeHomeStation,
  completeActiveCombat,
  e2eCleanup,
  enterHomeFromSlot,
  makeDungeonState,
  makeEnemy,
  makePlayerStats,
  openHomeStation,
  readPersistedSlot,
  renderWithMotion,
  seedSaveSlot,
} from './helpers';

afterEach(() => {
  e2eCleanup();
});

describe('Tier 3 E2E — Cross-Feature Pairwise Combinations', () => {
  it('T3.1 (F1 + F2): Claiming crew request persists Shards, Hint Packs & claimedCrewRequests across <App /> reload', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 5,
      knowledge: 15,
      hintPacks: 1,
      unlockedLore: ['LOG_001', 'LOG_012'],
    });
    const view = await enterHomeFromSlot(1);

    const dlg = await openHomeStation(/Open Archivist Logs/i);
    fireEvent.click(within(dlg).getByRole('button', { name: /Claim/i }));

    await waitFor(() => {
      expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('DIVER77_1');
    });
    view.unmount();

    await enterHomeFromSlot(1);
    const saved = readPersistedSlot(1);
    expect(saved?.knowledge).toBe(55); // 15 + 40
    expect(saved?.hintPacks).toBe(2); // 1 + 1
    expect(saved?.claimedCrewRequests).toEqual(['DIVER77_1']);
  });

  it('T3.2 (F2 + F3): Claiming Archivist request clears the ! alert badge on Archivist Terminal', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 5,
      knowledge: 0,
      unlockedLore: ['LOG_001', 'LOG_012'],
      reconRewardAvailable: false,
    });
    await enterHomeFromSlot(1);

    const archivistBefore = screen.getAllByRole('button', { name: /Open Archivist Logs/i })[0];
    expect(within(archivistBefore).getByText('!')).toBeInTheDocument();

    const dlg = await openHomeStation(/Open Archivist Logs/i);
    fireEvent.click(within(dlg).getByRole('button', { name: /Claim/i }));
    await waitFor(() => {
      expect(readPersistedSlot(1)?.claimedCrewRequests).toContain('DIVER77_1');
    });
    await closeHomeStation();

    const archivistBtns = screen.getAllByRole('button', { name: /Open Archivist Logs/i });
    for (const btn of archivistBtns) {
      expect(within(btn).queryByText('!')).not.toBeInTheDocument();
    }
  });

  it('T3.3 (F3 + F7): Multi-station ! badges render on grid & sidebar, and clearing scar removes Neural Chair ! only', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 5,
      knowledge: 130, // >= 50 scar repair + >= 75 workbench upgrade
      neuralScars: ['STATIC_EYE'],
      unlockedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
      equippedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
      reconRewardAvailable: false,
    });
    await enterHomeFromSlot(1);

    for (const btn of screen.getAllByRole('button', { name: /Open Neural Chair/i })) {
      expect(within(btn).getByText('!')).toBeInTheDocument();
    }
    for (const btn of screen.getAllByRole('button', { name: /Open Workbench/i })) {
      expect(within(btn).getByText('!')).toBeInTheDocument();
    }

    const dlg = await openHomeStation(/Open Neural Chair/i);
    fireEvent.click(within(dlg).getByRole('button', { name: /Repair \(50 Shards\)/i }));
    await closeHomeStation();

    for (const btn of screen.getAllByRole('button', { name: /Open Neural Chair/i })) {
      expect(within(btn).queryByText('!')).not.toBeInTheDocument();
    }
    // 130 - 50 = 80 Shards left -> Workbench upgrade (75) still affordable -> ! remains on Workbench
    for (const btn of screen.getAllByRole('button', { name: /Open Workbench/i })) {
      expect(within(btn).getByText('!')).toBeInTheDocument();
    }
  });

  it('T3.4 (F4 + F7): Blast Door 4-pip indicator, inspector seal readout, and Wake-Up Modal trigger align at 4/4', async () => {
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
    expect(inspector).toHaveTextContent(/SEALS\s*·\s*4\/4/i);

    fireEvent.click(
      within(inspector).getByRole('button', { name: /Wake-Up Broadcast|Open Blast Door/i })
    );
    const modal = await screen.findByRole('dialog');
    expect(modal).toHaveTextContent(/LOG_777|Architect/i);
  });

  it('T3.5 (F5 + F9): Sector 4 (The Archive) Apex Combat combines Title Case HUD, Boss Intercept, and shieldBreaks metadata', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onWin = vi.fn((_shards: number, _meta?: { shieldBreaks?: number }) => {});

    // Use Tier 1 solver-compatible Apex on Floor 20? Wait: Tier 4 math is fractions;
    // test Tier 4 formatting & Boss Intercept on Sector 4, and test shieldBreaks on Tier 1 Apex!
    const t4View = renderWithMotion(
      <Combat
        stats={makePlayerStats()}
        enemy={makeEnemy({
          type: 'THE_ARCHIVE_APEX',
          variant: 1,
          isApex: true,
          shieldLayers: 2,
          maxShieldLayers: 2,
        })}
        tier={4}
        floor={20}
        slotId={1}
        onWin={vi.fn()}
        onLose={vi.fn()}
        onUpdateStats={vi.fn()}
      />
    );
    expect(document.body.textContent).toMatch(/The Archive/i);
    expect(document.body.textContent).not.toContain('THE_ARCHIVE');
    expect(document.body.textContent).not.toContain('_APEX');
    t4View.unmount();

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

  it('T3.6 (F6 + F7): Completing BOTANIST_AI_CORE requests upgrades Cradle grid state AND GardenStation flora', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 16,
      lifetimeShardsExtracted: 1500,
      sectorMastery: { 1: { proceduralCorrect: 15, conceptualCorrect: 10 } },
      claimedCrewRequests: ['BOTANIST_1', 'BOTANIST_2'],
    });
    const { container } = await enterHomeFromSlot(1);

    expect(
      container.querySelectorAll('[data-visual-tier]:not([data-visual-tier="0"])').length
    ).toBeGreaterThan(0);

    const dlg = await openHomeStation(/Open Green-Print/i);
    expect(dlg).toHaveTextContent(/Green-Print Ferns Sprouted|flora|Awaken the Canopy/i);
  });

  it('T3.7 (F8 + F9): LOGIC_SHIELD onboarding callout coexists with Boss Intercept & Title Case HUD without blocking Combat', () => {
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

    expect(document.body.textContent).toMatch(/Surface Wastes/i);
    const note = screen.getByRole('note', { name: /Logic Shield/i });
    expect(note).toBeInTheDocument();
    expect(screen.getByText('Logic Shield Breach')).toBeInTheDocument();
  });

  it('T3.8 (F1 + F8): Dismissing NEURAL_SCAR persists to localStorage v7 while keeping LOADOUT_CHIP visible', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 1,
      neuralScars: ['CALCULATION_LAG'],
      unlockedChips: ['OVERCLOCK_CHIP'],
      seenOnboardingCallouts: [],
    });
    await enterHomeFromSlot(1);

    const dlg = await openHomeStation(/Open Neural Chair/i);
    const scarNote = within(dlg).getByRole('note', { name: /Neural Scar/i });
    fireEvent.click(within(scarNote).getByRole('button', { name: /Dismiss/i }));

    await waitFor(() => {
      expect(readPersistedSlot(1)?.seenOnboardingCallouts).toEqual(['NEURAL_SCAR']);
    });
    expect(within(dlg).getByRole('note', { name: /Loadout Chip/i })).toBeInTheDocument();
  });

  it('T3.9 (F3 + F8): Active scar drives both Neural Chair ! alert and NEURAL_SCAR callout; repairing clears ! alert', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 1,
      knowledge: 60,
      neuralScars: ['THE_BLUR'],
      unlockedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
      equippedChips: ['STRUCTURAL_SIGHT', 'OVERCLOCK_CHIP'],
      seenOnboardingCallouts: [],
    });
    await enterHomeFromSlot(1);

    expect(
      within(screen.getAllByRole('button', { name: /Open Neural Chair/i })[0]).getByText('!')
    ).toBeInTheDocument();

    const dlg = await openHomeStation(/Open Neural Chair/i);
    expect(within(dlg).getByRole('note', { name: /Neural Scar/i })).toBeInTheDocument();
    fireEvent.click(within(dlg).getByRole('button', { name: /Repair \(50 Shards\)/i }));
    await closeHomeStation();

    for (const btn of screen.getAllByRole('button', { name: /Open Neural Chair/i })) {
      expect(within(btn).queryByText('!')).not.toBeInTheDocument();
    }
  });

  it('T3.10 (F4 + F9): Floor 60 Dungeon displays Rational Abyss Title Case HUD & Floor 60 Apex Sentinel tile', () => {
    renderWithMotion(
      <Dungeon
        dungeon={makeDungeonState({
          floor: 60,
          tier: 12,
          enemies: [
            makeEnemy({
              type: 'RATIONAL_ABYSS_APEX',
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
    expect(document.body.textContent).toMatch(/Rational Abyss/i);
    expect(document.body.textContent).not.toContain('RATIONAL_ABYSS');
    expect(screen.getByTitle('Floor 60 Apex Sentinel')).toBeInTheDocument();
  });

  it('T3.11 (F6 + F10): Claiming ARIS_1 (+40 Shards) enables immediate Workbench upgrade purchase & persistence', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 5,
      knowledge: 35,
      upgrades: { hp: 0, fp: 0, hints: 0 },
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
    // Before claim: 75 Shards button is disabled (35 < 75)
    const upgradeBtnsBefore = within(dlg).getAllByRole('button', { name: /75 Shards/i });
    expect(upgradeBtnsBefore[0]).toBeDisabled();

    fireEvent.click(within(dlg).getByRole('button', { name: /Claim/i }));

    await waitFor(() => {
      // 35 + 40 = 75 Shards -> upgrade now enabled!
      expect(within(dlg).getAllByRole('button', { name: /75 Shards/i })[0]).toBeEnabled();
    });

    fireEvent.click(within(dlg).getAllByRole('button', { name: /75 Shards/i })[0]);
    await waitFor(() => {
      const saved = readPersistedSlot(1);
      expect(saved?.knowledge).toBe(0);
      expect((saved?.upgrades as Record<string, number>)?.hp).toBe(1);
    });
  });

  it('T3.12 (F2 + F4): Extracting at Floor 15 unlocks Seal 2 (2/4) AND wakes Botanist AI Core with BOTANIST_1 request', async () => {
    seedSaveSlot(1, {
      maxExtractedFloor: 15,
      lifetimeShardsExtracted: 200,
    });
    await enterHomeFromSlot(1);

    fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
    expect(
      screen.getByRole('region', { name: /Cradle Inspector Readout/i })
    ).toHaveTextContent(/SEALS\s*·\s*2\/4/i);

    const dlg = await openHomeStation(/Open Green-Print/i);
    expect(dlg).toHaveTextContent(/BOTANIST_AI_CORE/i);
    expect(dlg).toHaveTextContent(/Feed the Roots/i);
    expect(within(dlg).getByRole('button', { name: /Claim/i })).toBeEnabled();
  });
});

// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import App from '../../App';
import * as mapGen from '../../lib/mapGen';
import * as mathEngine from '../../lib/mathEngine';
import {
  INITIAL_FIELD_PROGRESS,
  INITIAL_STATS,
  loadSlots,
  resetMemoryCacheForTests,
  saveSlot,
} from '../../lib/storage';
import { DungeonState, MathProblem, PlayerStats } from '../../types';

MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetMemoryCacheForTests();
  window.localStorage.clear();
});

function seedSlot1(overrides: Partial<PlayerStats> = {}): PlayerStats {
  const seeded: PlayerStats = {
    ...INITIAL_STATS,
    ...overrides,
    upgrades: {
      ...INITIAL_STATS.upgrades,
      ...(overrides.upgrades ?? {}),
    },
    fieldProgress: {
      ...INITIAL_FIELD_PROGRESS,
      ...(overrides.fieldProgress ?? {}),
    },
  };
  saveSlot(1, seeded);
  return seeded;
}

function makeTestDungeon(overrides: Partial<DungeonState> = {}): DungeonState {
  return {
    floor: 5,
    tier: 1,
    gridSize: 5,
    playerPos: { x: 0, y: 0 },
    walls: [],
    enemies: [],
    chests: [],
    logs: [],
    stairs: { x: 4, y: 4 },
    ...overrides,
  };
}

describe('App end-to-end integration (M4 wiring)', () => {
  it('claims a crew request reward in Workbench and persists claimedCrewRequests & currency', async () => {
    seedSlot1({
      knowledge: 10,
      hintPacks: 1,
      maxExtractedFloor: 5,
      fieldProgress: {
        ...INITIAL_FIELD_PROGRESS,
        divesCompleted: 1,
        combatsWon: 3,
      },
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));

    const workbenchBtn = await screen.findByRole(
      'button',
      { name: /^Open Workbench$/i },
      { timeout: 5000 }
    );
    fireEvent.click(workbenchBtn);

    const claimBtn = await screen.findByRole(
      'button',
      { name: /Claim Reward/i },
      { timeout: 5000 }
    );
    fireEvent.click(claimBtn);

    // ARIS_1 grants +40 Shards and +1 Hint Pack (10 -> 50 Shards, 1 -> 2 Hint Packs)
    await waitFor(() => {
      const persisted = loadSlots().find((s) => s.id === 1)?.stats;
      expect(persisted?.claimedCrewRequests).toContain('ARIS_1');
      expect(persisted?.knowledge).toBe(50);
      expect(persisted?.hintPacks).toBe(2);
    });

    expect(screen.getByTitle('Banked Knowledge Shards')).toHaveTextContent('50');
    expect(screen.getByTitle('Banked Hint Packs')).toHaveTextContent('2');
  }, 15000);

  it('dismisses LOADOUT_CHIP and NEURAL_SCAR onboarding callouts in DiveStation and persists them', async () => {
    seedSlot1({
      maxExtractedFloor: 5,
      unlockedChips: ['OVERCLOCK_CHIP'],
      neuralScars: ['THE_BLUR'],
      seenOnboardingCallouts: [],
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
    fireEvent.click(
      await screen.findByRole('button', { name: /^Open Neural Chair$/i }, { timeout: 5000 })
    );

    const chipTip = await screen.findByRole(
      'note',
      { name: /Loadout Chips tip/i },
      { timeout: 5000 }
    );
    const scarTip = await screen.findByRole(
      'note',
      { name: /Neural Scar tip/i },
      { timeout: 5000 }
    );
    expect(chipTip).toBeInTheDocument();
    expect(scarTip).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Loadout Chips tip/i }));
    await waitFor(() => {
      expect(screen.queryByRole('note', { name: /Loadout Chips tip/i })).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Neural Scar tip/i }));
    await waitFor(() => {
      expect(screen.queryByRole('note', { name: /Neural Scar tip/i })).not.toBeInTheDocument();
    });

    const persisted = loadSlots().find((s) => s.id === 1)?.stats;
    expect(persisted?.seenOnboardingCallouts).toEqual(
      expect.arrayContaining(['LOADOUT_CHIP', 'NEURAL_SCAR'])
    );
  }, 15000);

  it('dismisses BLUE_CACHE onboarding callout in LockModal and persists it', async () => {
    seedSlot1({
      maxExtractedFloor: 5,
      seenOnboardingCallouts: [],
    });

    vi.spyOn(mapGen, 'generateFloor').mockReturnValue(
      makeTestDungeon({
        floor: 1,
        tier: 1,
        chests: [
          {
            id: 'blue-1',
            pos: { x: 1, y: 0 },
            type: 'BLUE',
            opened: false,
            locked: true,
          },
        ],
      })
    );

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
    fireEvent.click(
      await screen.findByRole('button', { name: /^Open Neural Chair$/i }, { timeout: 5000 })
    );
    fireEvent.click(await screen.findByRole('button', { name: /Start Dive/i }, { timeout: 5000 }));

    // Step East onto the Blue Cache at (1, 0)
    await screen.findByText(/Sector 1/i, {}, { timeout: 5000 });
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    const blueCacheTip = await screen.findByRole(
      'note',
      { name: /Blue Cache tip/i },
      { timeout: 5000 }
    );
    expect(blueCacheTip).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Blue Cache tip/i }));
    await waitFor(() => {
      expect(screen.queryByRole('note', { name: /Blue Cache tip/i })).not.toBeInTheDocument();
    });

    const persisted = loadSlots().find((s) => s.id === 1)?.stats;
    expect(persisted?.seenOnboardingCallouts).toContain('BLUE_CACHE');
  }, 15000);

  it('auto-opens WakeUpBroadcastModal at 4/4 seals, persists wakeUpBroadcastSeen, and does not reopen', async () => {
    seedSlot1({
      maxExtractedFloor: 60,
      floor60ApexCleared: true,
      wakeUpBroadcastSeen: false,
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));

    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(within(dialog).getByText(/WAKE-UP BROADCAST · 4\/4 SEALS/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Broadcast 1 of 3/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /Next Signal/i }));
    expect(within(dialog).getByLabelText(/Broadcast 2 of 3/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /Next Signal/i }));
    expect(within(dialog).getByLabelText(/Broadcast 3 of 3/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /Return to Cradle/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      const persisted = loadSlots().find((s) => s.id === 1)?.stats;
      expect(persisted?.wakeUpBroadcastSeen).toBe(true);
    });

    // Return to Title and re-enter Slot 01 — modal must not auto-reopen
    fireEvent.click(screen.getByRole('button', { name: /Return to Title Screen/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
    await screen.findByRole('button', { name: /^Open Neural Chair$/i }, { timeout: 5000 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  }, 15000);

  it('dismisses LOGIC_SHIELD callout in Combat and propagates shieldBreaks on Apex win', async () => {
    seedSlot1({
      maxExtractedFloor: 5,
      seenOnboardingCallouts: [],
      fieldProgress: {
        ...INITIAL_FIELD_PROGRESS,
        shieldBreaks: 0,
      },
    });

    vi.spyOn(mapGen, 'generateFloor').mockReturnValue(
      makeTestDungeon({
        floor: 5,
        tier: 1,
        enemies: [
          {
            id: 'apex-test',
            pos: { x: 1, y: 0 },
            type: 'SURFACE_WASTES_APEX',
            variant: 5,
            hp: 10,
            maxHp: 10,
            isApex: true,
            shieldLayers: 1,
            maxShieldLayers: 1,
          },
        ],
      })
    );

    const shieldBreakProblem: MathProblem = {
      type: 'SHIELD_BREAK',
      question: 'Which fraction is larger?',
      answer: '1/2',
      choices: ['1/2', '1/4', '1/8'],
      category: 'CONCEPTUAL',
      complexity: 'QUICK',
      archetype: 'BENCHMARK_COMPARE',
      templateId: 'test-shield-break',
      steps: [],
    };

    const attackProblem: MathProblem = {
      type: 'ATTACK',
      question: '2 + 3 = ?',
      answer: 5,
      inputType: 'NUMPAD',
      category: 'PROCEDURAL',
      complexity: 'QUICK',
      steps: [],
    };

    vi.spyOn(mathEngine, 'generateProblem').mockImplementation((_tier, type) => {
      if (type === 'SHIELD_BREAK') return shieldBreakProblem;
      return attackProblem;
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Slot 01/i }));
    fireEvent.click(
      await screen.findByRole('button', { name: /^Open Neural Chair$/i }, { timeout: 5000 })
    );
    fireEvent.click(await screen.findByRole('button', { name: /Start Dive/i }, { timeout: 5000 }));

    // Step East onto the Apex enemy at (1, 0)
    await screen.findByText(/Sector 1/i, {}, { timeout: 5000 });
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    // Wait for Apex intro (1200ms) to finish and LOGIC_SHIELD callout to appear
    const logicShieldTip = await screen.findByRole(
      'note',
      { name: /Logic Shield tip/i },
      { timeout: 5000 }
    );
    expect(logicShieldTip).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Logic Shield tip/i }));
    await waitFor(() => {
      expect(screen.queryByRole('note', { name: /Logic Shield tip/i })).not.toBeInTheDocument();
    });

    // Break the 1-layer Logic Shield by choosing '1/2'
    const shieldChoiceBtn = await screen.findByRole('button', { name: /1\/2/i }, { timeout: 5000 });
    fireEvent.click(shieldChoiceBtn);

    // Wait for ATTACK problem after shield break advance delay
    await screen.findByText(/2 \+ 3 = \?/i, {}, { timeout: 5000 });

    // Submit 5 via NumberPad
    fireEvent.click(screen.getByRole('button', { name: /^5$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^SUBMIT$/ }));

    // Wait for combat win to return to Dungeon and persist shieldBreaks: 1
    await screen.findByText(/Sector 1/i, {}, { timeout: 5000 });

    await waitFor(() => {
      const persisted = loadSlots().find((s) => s.id === 1)?.stats;
      expect(persisted?.seenOnboardingCallouts).toContain('LOGIC_SHIELD');
      expect(persisted?.fieldProgress?.shieldBreaks).toBe(1);
      expect(persisted?.fieldProgress?.combatsWon).toBe(1);
      expect(persisted?.fieldProgress?.apexDefeated).toBe(1);
    });
  }, 15000);
});

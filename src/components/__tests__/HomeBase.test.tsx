// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { HomeBase } from '../HomeBase';
import { CrewRequestId, OnboardingCalloutId, PlayerStats } from '../../types';
import { GardenStation } from '../stations/GardenStation';

MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeStats(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return {
    hp: 100,
    maxHp: 100,
    fp: 50,
    maxFp: 50,
    knowledge: 0,
    hintPacks: 2,
    runKnowledge: 0,
    runHintPacks: 0,
    runBuffs: [],
    neuralScars: [],
    maxExtractedFloor: 0,
    upgrades: { hp: 0, fp: 0, hints: 0 },
    unlockedLore: [],
    encounteredTiers: [],
    unlockedDemos: [],
    activeReconBuff: null,
    reconRewardAvailable: false,
    archetypeStats: {},
    conceptSchedule: {},
    conceptStepCounter: 0,
    unlockedChips: [],
    equippedChips: [],
    sectorMastery: {},
    lifetimeShardsExtracted: 0,
    ...overrides,
  };
}

interface HomeBaseCallbacks {
  onClaimCrewRequest?: (requestId: CrewRequestId) => void;
  onDismissCallout?: (calloutId: OnboardingCalloutId) => void;
  onTriggerWakeUpBroadcast?: () => void;
}

function renderHomeBase(stats: PlayerStats, callbacks: HomeBaseCallbacks = {}) {
  return render(
    <MotionConfig reducedMotion="always">
      <HomeBase
        stats={stats}
        onStartDive={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onUpgrade={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onClaimCrewRequest={callbacks.onClaimCrewRequest}
        onDismissCallout={callbacks.onDismissCallout}
        onTriggerWakeUpBroadcast={callbacks.onTriggerWakeUpBroadcast}
        onLogout={vi.fn()}
      />
    </MotionConfig>
  );
}

describe('HomeBase (Slice 1 & Slice 2 Cradle Hub)', () => {
  it('shows standby hints in-panel (no modal) for offline stations on Dive 1 and cycles props/CRADLE_SYS', () => {
    renderHomeBase(makeStats());

    // Default readout is CRADLE_SYS Dive 1 welcome
    const readout = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
    expect(readout).toHaveTextContent(/CRADLE_SYS/i);
    expect(readout).toHaveTextContent(/first dive/i);

    // Clicking an offline station (Workbench) shows standby hint in-panel without opening a dialog
    fireEvent.click(screen.getByRole('button', { name: /Workbench \(Standby\)/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(readout).toHaveTextContent(/Workbench is on standby/i);

    // Clicking a Bunker Prop displays its flavor text and repeat-click cycles to the next line
    const powerBtn = screen.getByRole('button', { name: /Inspect Main Power Conduit/i });
    fireEvent.click(powerBtn);
    const firstLine = readout.textContent;
    expect(firstLine).toMatch(/low power/i);

    fireEvent.click(powerBtn);
    expect(readout.textContent).not.toBe(firstLine);
  });

  it('opens unlocked stations at Floor 10+ and displays arrived Crew Resident banners', async () => {
    renderHomeBase(
      makeStats({
        maxExtractedFloor: 10,
        knowledge: 150,
        lifetimeShardsExtracted: 250,
        unlockedLore: ['LOG_001'],
      })
    );

    // Open Workbench -> shows Dr. Aris Thorne
    fireEvent.click(screen.getByRole('button', { name: /Open Workbench/i }));
    const workbenchDialog = screen.getByRole('dialog');
    expect(workbenchDialog).toBeInTheDocument();
    expect(workbenchDialog).toHaveTextContent(/Dr\. Aris Thorne/i);
    expect(workbenchDialog).toHaveTextContent(/Rig Engineer/i);

    fireEvent.click(screen.getByRole('button', { name: /Close station panel/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Open Combat Simulator at Floor 10 -> shows COMBAT_ANALYST_V
    fireEvent.click(screen.getByRole('button', { name: /Open Combat Simulator/i }));
    const simDialog = screen.getByRole('dialog');
    expect(simDialog).toBeInTheDocument();
    expect(simDialog).toHaveTextContent(/COMBAT_ANALYST_V/i);
    expect(simDialog).toHaveTextContent(/Sentinel Tactician/i);
  });
});

describe('HomeBase M2 (Alerts, Crew Requests, Blast Door Seals, Onboarding & Sector Polish)', () => {
  it('shows ! alert badges only on unlocked stations and clears them when resolved', () => {
    const { rerender } = renderHomeBase(
      makeStats({
        maxExtractedFloor: 0,
        knowledge: 0,
        neuralScars: ['STATIC_DRIFT'],
      })
    );

    // Neural Chair is unlocked and has a scar -> alert badge appears
    expect(screen.getByLabelText(/Neural Chair alert/i)).toHaveTextContent('!');
    // Workbench is locked at Dive 1 -> never shows ! alert
    expect(screen.queryByLabelText(/Workbench alert/i)).not.toBeInTheDocument();

    // Resolve the scar -> Neural Chair alert clears
    rerender(
      <MotionConfig reducedMotion="always">
        <HomeBase
          stats={makeStats({ maxExtractedFloor: 0, knowledge: 0, neuralScars: [] })}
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
      </MotionConfig>
    );
    expect(screen.queryByLabelText(/Neural Chair alert/i)).not.toBeInTheDocument();
  });

  it('opens an unlocked station and claims a Crew Request via CrewRequestCard', () => {
    const onClaimCrewRequest = vi.fn();
    renderHomeBase(
      makeStats({
        maxExtractedFloor: 5,
        knowledge: 20,
        fieldProgress: {
          divesCompleted: 1,
          combatsWon: 3,
          apexDefeated: 1,
          shieldBreaks: 0,
          blueCachesOpened: 0,
          scarsCleared: 0,
          signalSweepsCompleted: 0,
        },
      }),
      { onClaimCrewRequest }
    );

    fireEvent.click(screen.getByRole('button', { name: /Open Workbench/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent(/Power Up the Rig/i);

    fireEvent.click(screen.getByRole('button', { name: /Claim Reward/i }));
    expect(onClaimCrewRequest).toHaveBeenCalledWith('ARIS_1');
  });

  it('displays 4 Architect Key Seal pips on Sealed Blast Door and supports Wake-Up Broadcast modal + replay', async () => {
    const onTriggerWakeUpBroadcast = vi.fn();

    // Partial seals (2/4 unlocked at Floor 15)
    const { rerender } = renderHomeBase(
      makeStats({ maxExtractedFloor: 15 }),
      { onTriggerWakeUpBroadcast }
    );

    expect(
      screen.getByLabelText(/Architect Key Seals: 2 of 4 unlocked/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inspect Sealed Blast Door/i }));
    const readout = screen.getByRole('region', { name: /Cradle Inspector Readout/i });
    expect(readout).toHaveTextContent(/F5.*OPEN/i);
    expect(readout).toHaveTextContent(/F15.*OPEN/i);
    expect(readout).toHaveTextContent(/F30.*SEALED/i);
    expect(readout).toHaveTextContent(/F60.*SEALED/i);
    expect(screen.queryByRole('button', { name: /Wake-Up Broadcast/i })).not.toBeInTheDocument();

    // All 4 seals unlocked & not yet seen -> auto-opens WakeUpBroadcastModal
    rerender(
      <MotionConfig reducedMotion="always">
        <HomeBase
          stats={makeStats({
            maxExtractedFloor: 60,
            floor60ApexCleared: true,
            wakeUpBroadcastSeen: false,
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
          onTriggerWakeUpBroadcast={onTriggerWakeUpBroadcast}
          onLogout={vi.fn()}
        />
      </MotionConfig>
    );

    const modal = screen.getByRole('dialog');
    expect(modal).toHaveTextContent(/Four Logic Locks Aligned/i);

    fireEvent.click(screen.getByRole('button', { name: /Next Signal/i }));
    expect(modal).toHaveTextContent(/I Never Meant to Lock the Door/i);

    fireEvent.click(screen.getByRole('button', { name: /Next Signal/i }));
    expect(modal).toHaveTextContent(/The Wake-Up Broadcast Begins/i);

    fireEvent.click(screen.getByRole('button', { name: /Return to Cradle/i }));
    expect(onTriggerWakeUpBroadcast).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Replayable from Blast Door inspector readout
    const replayBtn = screen.getByRole('button', { name: /Wake-Up Broadcast/i });
    fireEvent.click(replayBtn);
    expect(screen.getByRole('dialog')).toHaveTextContent(/Four Logic Locks Aligned/i);
  });

  it('renders LOADOUT_CHIP and NEURAL_SCAR OnboardingCallouts in DiveStation and calls onDismissCallout', () => {
    const onDismissCallout = vi.fn();
    renderHomeBase(
      makeStats({
        unlockedChips: ['OVERCLOCK_CHIP'],
        neuralScars: ['STATIC_DRIFT'],
        seenOnboardingCallouts: [],
      }),
      { onDismissCallout }
    );

    fireEvent.click(screen.getByRole('button', { name: /Open Neural Chair/i }));
    expect(screen.getByRole('note', { name: /Loadout Chips tip/i })).toBeInTheDocument();
    expect(screen.getByRole('note', { name: /Neural Scar tip/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Loadout Chips tip/i }));
    expect(onDismissCallout).toHaveBeenCalledWith('LOADOUT_CHIP');

    fireEvent.click(screen.getByRole('button', { name: /Dismiss Neural Scar tip/i }));
    expect(onDismissCallout).toHaveBeenCalledWith('NEURAL_SCAR');
  });

  it('displays Title Case sector names in ArchivistStation without raw underscores', () => {
    renderHomeBase(
      makeStats({
        maxExtractedFloor: 10,
        sectorMastery: {
          1: { proceduralCorrect: 3, conceptualCorrect: 2 },
          2: { proceduralCorrect: 1, conceptualCorrect: 4 },
        },
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /Open Archivist Logs/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Sector Mastery/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent(/Surface Wastes/i);
    expect(dialog).toHaveTextContent(/Logic Core/i);
    expect(dialog).not.toHaveTextContent(/SURFACE_WASTES/);
    expect(dialog).not.toHaveTextContent(/LOGIC_CORE/);
  });

  it('safely handles undefined claimedCrewRequests in GardenStation and renders flora upgrades', () => {
    // Undefined claimedCrewRequests should not throw
    const { rerender } = render(
      <GardenStation
        lifetimeShardsExtracted={500}
        sectorMastery={{ 1: { proceduralCorrect: 5, conceptualCorrect: 5 } }}
        stats={makeStats({ lifetimeShardsExtracted: 500, claimedCrewRequests: undefined })}
      />
    );
    expect(screen.getByText(/Restoration Level:/i)).toBeInTheDocument();
    expect(screen.queryByText(/Flora Tier/i)).not.toBeInTheDocument();

    // Claimed BOTANIST_1 renders Flora Tier 1
    rerender(
      <GardenStation
        lifetimeShardsExtracted={500}
        sectorMastery={{ 1: { proceduralCorrect: 5, conceptualCorrect: 5 } }}
        stats={makeStats({
          lifetimeShardsExtracted: 500,
          claimedCrewRequests: ['BOTANIST_1'],
        })}
      />
    );
    expect(screen.getByText(/Flora Tier 1/i)).toBeInTheDocument();
  });
});

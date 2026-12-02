import '@testing-library/jest-dom/vitest';
import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import App from '../src/App';
import { Combat } from '../src/components/Combat';
import { HomeBase } from '../src/components/HomeBase';
import { LockModal } from '../src/components/LockModal';
import { Sanctuary } from '../src/components/Sanctuary';
import { CoordinateGrid } from '../src/components/CoordinateGrid';
import { ProblemInputRouter } from '../src/components/inputs/ProblemInputRouter';
import { useCombatInput } from '../src/hooks/useCombatInput';
import { validateAnswer } from '../src/lib/answerValidator';
import { hydrateSaveData, INITIAL_STATS, resetMemoryCacheForTests } from '../src/lib/storage';
import { MAX_FLOOR } from '../src/lib/tierBounds';
import { PlayerStats } from '../src/types';
import {
  advanceTestTime,
  closeHomeStation,
  completeActiveCombat,
  e2eCleanup,
  enterHomeFromSlot,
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
  submitWrongVisiblePrompt,
} from './helpers';

afterEach(() => {
  e2eCleanup();
});

async function selectDiveFloor(targetFloor: number): Promise<void> {
  const incBtn = screen.getByRole('button', { name: /Increase starting floor/i });
  for (let i = 1; i < targetFloor; i++) {
    fireEvent.click(incBtn);
  }
  await screen.findByText(new RegExp(`^Floor\\s+${targetFloor}$`, 'i'));
}

function stepTowardsCell(
  cells: ReturnType<typeof readDungeonGrid>['cells'],
  start: { x: number; y: number },
  targetTypes: Set<string>,
  avoidTypes: Set<string> = new Set()
): { next: { x: number; y: number }; targetType: string } | null {
  const queue: { x: number; y: number }[] = [start];
  const parent = new Map<string, { x: number; y: number } | null>([
    [`${start.x},${start.y}`, null],
  ]);
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  let found: { x: number; y: number; type: string } | null = null;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const type = cells[cur.y][cur.x].type;
    if (!(cur.x === start.x && cur.y === start.y) && targetTypes.has(type)) {
      found = { x: cur.x, y: cur.y, type };
      break;
    }
    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx < 0 || nx >= 10 || ny < 0 || ny >= 10) continue;
      const k = `${nx},${ny}`;
      if (parent.has(k)) continue;
      const nt = cells[ny][nx].type;
      if (nt === 'WALL') continue;
      if (avoidTypes.has(nt) && !targetTypes.has(nt)) continue;
      parent.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!found) return null;
  let step: { x: number; y: number } = { x: found.x, y: found.y };
  while (true) {
    const prev = parent.get(`${step.x},${step.y}`);
    if (!prev) return null;
    if (prev.x === start.x && prev.y === start.y) {
      return { next: step, targetType: found.type };
    }
    step = prev;
  }
}

describe('Tier 5 E2E — Adversarial Engine, State-Machine & UI Hardening', () => {
  // ─── Challenger 1: T5.1 – T5.10 ───────────────────────────────────────────

  it('T5.1: rapid double-click Start Dive on Floor 5 (60 Shards) never produces negative knowledge', async () => {
    seedSaveSlot(1, { maxExtractedFloor: 5, knowledge: 60 });
    await enterHomeFromSlot(1);

    await openHomeStation(/Open Neural Chair/i);
    await selectDiveFloor(5);

    const startBtn = screen.getByRole('button', { name: /Start Dive/i });
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);

    await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });
    expect(screen.getByText(/^Floor\s+5$/i)).toBeInTheDocument();

    const persisted = readPersistedSlot(1);
    expect(persisted?.knowledge).toBe(0);
  });

  it('T5.2: locked Exit Node enforcement on culmination Floor 5 blocks Sanctuary & keeps progress unchanged', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    seedSaveSlot(1, { maxExtractedFloor: 5, knowledge: 500 });
    await enterHomeFromSlot(1);

    let exitLockedAlertShown = false;
    for (let diveAttempt = 0; diveAttempt < 5 && !exitLockedAlertShown; diveAttempt++) {
      await openHomeStation(/Open Neural Chair/i);
      await selectDiveFloor(5);
      fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
      await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });

      for (let step = 0; step < 80; step++) {
        if (screen.queryByText(/Exit Node Locked/i)) {
          exitLockedAlertShown = true;
          break;
        }
        const { cells, playerPos } = readDungeonGrid();
        expect(playerPos).not.toBeNull();
        const hasLockedExit = cells.some((row) => row.some((c) => c.type === 'EXIT_LOCKED'));
        if (!hasLockedExit) break;

        const move =
          stepTowardsCell(
            cells,
            playerPos!,
            new Set(['EXIT_LOCKED']),
            new Set(['APEX_ENEMY', 'PATROL_ENEMY', 'BLUE_CACHE', 'RED_CACHE', 'DATA_LOG'])
          ) ??
          stepTowardsCell(cells, playerPos!, new Set(['EXIT_LOCKED']), new Set(['APEX_ENEMY'])) ??
          stepTowardsCell(cells, playerPos!, new Set(['EMPTY']), new Set(['APEX_ENEMY', 'PATROL_ENEMY'])) ??
          stepTowardsCell(cells, playerPos!, new Set(['EMPTY']));
        expect(move).not.toBeNull();

        const dx = move!.next.x - playerPos!.x;
        const dy = move!.next.y - playerPos!.y;
        const key =
          dx === 1 ? 'ArrowRight' : dx === -1 ? 'ArrowLeft' : dy === 1 ? 'ArrowDown' : 'ArrowUp';
        fireEvent.keyDown(window, { key });
        await act(async () => {
          await Promise.resolve();
        });

        if (screen.queryByText(/Exit Node Locked/i)) {
          exitLockedAlertShown = true;
          break;
        }
        if (
          screen.queryByRole('button', { name: /Skip battle intro/i }) ||
          screen.queryByText(/Cipher Attack|Logic Shield Breach/i)
        ) {
          // If an enemy intercepted, disconnect and re-enter Slot 01 for a fresh Floor 5 layout
          fireEvent.click(screen.getByRole('button', { name: /Open combat systems menu/i }));
          fireEvent.click(screen.getByRole('button', { name: /Abort Dive|Force Disconnect|Emergency Eject/i }));
          const returnBtn = await screen.findByRole('button', { name: /Return to Title/i });
          fireEvent.click(returnBtn);
          const slotBtn = await screen.findByRole('button', { name: /Slot 01/i });
          fireEvent.click(slotBtn);
          const skipBtn = screen.queryByRole('button', { name: /Skip intro briefing/i });
          if (skipBtn) fireEvent.click(skipBtn);
          await screen.findByText(/The Cradle Bunker/i);
          break;
        } else if (screen.queryByText(/Blue Cache Lock/i)) {
          for (let lockAttempt = 0; lockAttempt < 3; lockAttempt++) {
            if (!screen.queryByText(/Blue Cache Lock/i)) break;
            const contBtn = screen.queryByRole('button', { name: /Continue/i });
            if (contBtn) {
              fireEvent.click(contBtn);
              break;
            }
            solveVisiblePrompt();
            await advanceTestTime(1200);
          }
          const postCont = screen.queryByRole('button', { name: /Continue/i });
          if (postCont) fireEvent.click(postCont);
        } else if (screen.queryByRole('heading', { name: /Cache Extracted|Data Log Recovered/i })) {
          fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
        }
      }

      if (!exitLockedAlertShown && screen.queryByRole('button', { name: /Open system menu/i })) {
        fireEvent.click(screen.getByRole('button', { name: /Open system menu/i }));
        fireEvent.click(screen.getByRole('button', { name: /Emergency Eject/i }));
        await screen.findByText(/The Cradle Bunker/i);
      }
    }

    expect(exitLockedAlertShown).toBe(true);
    expect(screen.queryByRole('button', { name: /Extract to Bunker/i })).not.toBeInTheDocument();
    expect(readPersistedSlot(1)?.maxExtractedFloor).toBe(5);
  });

  it('T5.3: non-lethal Blue Cache fail at low HP (hp=3 <= 5) calls onMiss(5) and remains retryable', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSuccess = vi.fn();
    const onMiss = vi.fn();
    const onClose = vi.fn();

    renderWithMotion(
      <LockModal
        tier={1}
        playerHp={3}
        playerMaxHp={100}
        onSuccess={onSuccess}
        onMiss={onMiss}
        onClose={onClose}
        seenCallouts={['BLUE_CACHE']}
      />
    );

    submitWrongVisiblePrompt();
    expect(onMiss).toHaveBeenCalledWith(5);

    await advanceTestTime(1700);
    // Modal remains open and retryable
    expect(screen.getByText(/Blue Cache Lock/i)).toBeInTheDocument();
    solveVisiblePrompt();
    await advanceTestTime(1000);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('T5.4: Floor 60 Patrol win does NOT set floor60ApexCleared, whereas Floor 60 Apex win immediately persists it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    seedSaveSlot(1, {
      maxExtractedFloor: 60,
      knowledge: 1000,
      floor60ApexCleared: false,
      maxHp: 2000,
      hp: 2000,
      maxFp: 200,
      upgrades: { hp: 5, fp: 5, hints: 3 },
      unlockedChips: ['OVERCLOCK_CHIP', 'SYNC_MATRIX'],
      equippedChips: ['OVERCLOCK_CHIP', 'SYNC_MATRIX'],
    });
    await enterHomeFromSlot(1);

    await openHomeStation(/Open Neural Chair/i);
    await selectDiveFloor(60);
    fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
    await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });

    const evalArith = (raw: string): number => {
      const cleaned = raw.replace(/×/g, '*').replace(/÷/g, '/').trim();
      const tokens = cleaned.match(/\(|\)|-?\d+(?:\.\d+)?|[+\-*/]/g);
      if (!tokens || tokens.length === 0) return Number.NaN;
      let pos = 0;
      const parseExpr = (): number => {
        let val = parseTerm();
        while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
          const op = tokens[pos++];
          const rhs = parseTerm();
          val = op === '+' ? val + rhs : val - rhs;
        }
        return val;
      };
      const parseTerm = (): number => {
        let val = parseFactor();
        while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
          const op = tokens[pos++];
          const rhs = parseFactor();
          val = op === '*' ? val * rhs : val / rhs;
        }
        return val;
      };
      const parseFactor = (): number => {
        if (tokens[pos] === '-') {
          pos++;
          return -parseFactor();
        }
        if (tokens[pos] === '(') {
          pos++;
          const val = parseExpr();
          if (tokens[pos] === ')') pos++;
          return val;
        }
        return Number(tokens[pos++]);
      };
      const res = parseExpr();
      return Number.isFinite(res) ? Number(res.toFixed(6)) : Number.NaN;
    };

    const enterPadChars = (str: string) => {
      for (const ch of str) {
        const escaped = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const btn = screen.queryByRole('button', { name: new RegExp(`^${escaped}$`) });
        if (btn) fireEvent.click(btn);
        else fireEvent.keyDown(window, { key: ch });
      }
    };

    const enterFractionAndSubmit = async (numVal: number, denVal: number, submitBtn: HTMLElement | null) => {
      const sign = (numVal < 0) !== (denVal < 0) ? -1 : 1;
      const normNum = sign * Math.abs(numVal);
      const normDen = Math.abs(denVal);
      enterPadChars(String(normNum));
      const swapBtn = screen.queryByRole('button', { name: 'SWAP' });
      if (swapBtn) {
        fireEvent.click(swapBtn);
      } else {
        await act(async () => {
          fireEvent.keyDown(window, { key: '/' });
        });
      }
      enterPadChars(String(normDen));
      await act(async () => {
        await Promise.resolve();
      });
      if (submitBtn) fireEvent.click(submitBtn);
    };

    const solvePromptWithHighTierFallback = async (
      submitBtn: HTMLElement | null,
      relBtns: HTMLElement[],
      choiceBtns: HTMLElement[]
    ) => {
      try {
        solveVisiblePrompt();
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        const quoteMatch = errMsg.match(/"([^"]+)"/);
        const rawPrompt = (quoteMatch ? quoteMatch[1] : errMsg).trim();

            if (relBtns.length > 0) {
              // COMPARE: (lhs) _ (rhs) with fractions/negatives/×/÷
              const body = rawPrompt.replace(/^[^:]*:\s*/, '');
              const parts = body.split(/\s+_\s+/);
              if (parts.length !== 2) {
                throw new Error(`Unable to parse Tier 12 relationship prompt (${errMsg})`);
              }
              const lhs = evalArith(parts[0]);
              const rhs = evalArith(parts[1]);
              if (Number.isNaN(lhs) || Number.isNaN(rhs)) {
                throw new Error(`Unable to evaluate Tier 12 relationship prompt (${errMsg})`);
              }
              const sym = Math.abs(lhs - rhs) < 1e-6 ? '=' : lhs < rhs ? '<' : '>';
              const targetBtn = relBtns.find((btn) =>
                (btn.getAttribute('aria-label') ?? '').startsWith(`${sym} `)
              );
              if (!targetBtn) {
                throw new Error(`Relationship button "${sym}" not found (${errMsg})`);
              }
              fireEvent.click(targetBtn);
            } else if (choiceBtns.length > 0) {
              const labelOf = (btn: HTMLElement) =>
                (btn.textContent ?? '').replace(/^\[[A-D]\]\s*/, '').trim();

              const signFlipMatch = rawPrompt.match(/FLIPPING\s+(\d+)\s+SIGN/i);
              const signOpMatch = rawPrompt.match(/SIGN OF:\s*(POS|NEG)\s*[*\/÷×]\s*(POS|NEG)/i);
              const signsMatchQ = rawPrompt.match(/DO SIGNS MATCH IN\s+(POS|NEG)\s*[*\/÷×]\s*(POS|NEG)/i);
              const resultingSignQ = rawPrompt.match(/RESULTING SIGN OF\s+(POS|NEG)\s*[*\/÷×]\s*(POS|NEG)/i);
              const predictSignQ = rawPrompt.match(/PREDICT THE SIGN OF:\s*(.+)/i);
              const notEquivQ = rawPrompt.match(/WHICH FRACTION IS NOT EQUIVALENT TO\s+(.+)\?/i);
              const exprEquivQ = rawPrompt.match(/WHICH EXPRESSION EQUALS\s+(.+)\?/i);

              let matchBtn: HTMLElement | undefined;

              if (signFlipMatch) {
                const count = Number(signFlipMatch[1]);
                const targetRegex =
                  count % 2 === 0 ? /Keeps the sign unchanged/i : /Flips the sign/i;
                matchBtn = choiceBtns.find((b) => targetRegex.test(labelOf(b)));
              } else if (signOpMatch) {
                const expectedSign =
                  signOpMatch[1].toUpperCase() === signOpMatch[2].toUpperCase() ? 'POS' : 'NEG';
                matchBtn = choiceBtns.find((b) => labelOf(b).toUpperCase() === expectedSign);
              } else if (signsMatchQ) {
                const expected =
                  signsMatchQ[1].toUpperCase() === signsMatchQ[2].toUpperCase() ? 'YES' : 'NO';
                matchBtn = choiceBtns.find((b) => labelOf(b).toUpperCase() === expected);
              } else if (resultingSignQ) {
                const expected =
                  resultingSignQ[1].toUpperCase() === resultingSignQ[2].toUpperCase() ? 'POS' : 'NEG';
                matchBtn = choiceBtns.find((b) => labelOf(b).toUpperCase() === expected);
              } else if (predictSignQ) {
                const negCount = (predictSignQ[1].match(/-/g) || []).length;
                const expected = negCount % 2 === 0 ? 'POSITIVE' : 'NEGATIVE';
                matchBtn = choiceBtns.find((b) => labelOf(b).toUpperCase() === expected);
              } else if (/SPOT THE GLITCH/i.test(rawPrompt)) {
                const stepList = screen.queryByRole('list', { name: /Solution steps to inspect/i });
                const stepLines = stepList
                  ? Array.from(stepList.querySelectorAll('li')).map((li) => li.textContent?.trim() ?? '')
                  : [];
                let targetStep: string | undefined;
                if (stepLines[0] && /Flip the first fraction/i.test(stepLines[0])) {
                  targetStep = 'Step 1';
                } else if (
                  stepLines[2] &&
                  /Keep answer NEGATIVE|both were negative/i.test(stepLines[2])
                ) {
                  targetStep = 'Step 3';
                }
                if (targetStep) {
                  matchBtn = choiceBtns.find(
                    (b) => labelOf(b).toLowerCase() === targetStep!.toLowerCase()
                  );
                }
              } else if (/BEST FIRST MOVE FOR/i.test(rawPrompt)) {
                const targetRegex = /÷/.test(rawPrompt)
                  ? /Multiply by the reciprocal of the second fraction/i
                  : /Count negatives/i;
                matchBtn = choiceBtns.find((b) => targetRegex.test(labelOf(b)));
              } else if (notEquivQ) {
                const targetVal = evalArith(notEquivQ[1]);
                matchBtn = choiceBtns.find((b) => {
                  const v = evalArith(labelOf(b));
                  return !Number.isNaN(v) && Math.abs(v - targetVal) > 1e-6;
                });
              } else if (exprEquivQ) {
                const targetVal = evalArith(exprEquivQ[1]);
                matchBtn = choiceBtns.find((b) => {
                  const v = evalArith(labelOf(b));
                  return !Number.isNaN(v) && Math.abs(v - targetVal) < 1e-6;
                });
              }

              if (!matchBtn) {
                throw new Error(`Unable to solve Tier 12 choice prompt (${errMsg})`);
              }
              fireEvent.click(matchBtn);
            } else {
              // Numeric or FractionInput prompts
              const isFractionWidget = Boolean(screen.queryByRole('button', { name: 'SWAP' }));
              const recipMatch = rawPrompt.match(/RECIPROCAL OF\s+(-?\d+)\/(-?\d+)/i);
              const tensMatch = rawPrompt.match(/FIND TENS DIGIT:\s*\?\s*\*\s*(\d+)\s*<=\s*(\d+)/i);

              if (recipMatch) {
                const origNum = Number(recipMatch[1]);
                const origDen = Number(recipMatch[2]);
                await enterFractionAndSubmit(origDen * (origNum < 0 ? -1 : 1), Math.abs(origNum), submitBtn);
              } else if (tensMatch) {
                const ans = Math.floor(Number(tensMatch[2]) / Number(tensMatch[1]));
                enterPadChars(String(ans));
                await act(async () => {
                  await Promise.resolve();
                });
                if (submitBtn) fireEvent.click(submitBtn);
              } else if (isFractionWidget) {
                const addFracMatch = rawPrompt.match(
                  /(-?\d+)\/(-?\d+)\s*\+\s*\((-?\d+)\/(-?\d+)\)/i
                );
                const mulFracMatch = rawPrompt.match(
                  /\((-?\d+)\/(-?\d+)\)\s*\*\s*\((-?\d+)\/(-?\d+)\)/i
                );
                const divFracMatch = rawPrompt.match(
                  /\((-?\d+)\/(-?\d+)\)\s*\/\s*\((-?\d+)\/(-?\d+)\)/i
                );

                if (addFracMatch && addFracMatch[2] === addFracMatch[4]) {
                  const numVal = Number(addFracMatch[1]) + Number(addFracMatch[3]);
                  const denVal = Number(addFracMatch[2]);
                  await enterFractionAndSubmit(numVal, denVal, submitBtn);
                } else if (mulFracMatch) {
                  const numVal = Number(mulFracMatch[1]) * Number(mulFracMatch[3]);
                  const denVal = Number(mulFracMatch[2]) * Number(mulFracMatch[4]);
                  await enterFractionAndSubmit(numVal, denVal, submitBtn);
                } else if (divFracMatch) {
                  const n1 = Number(divFracMatch[1]);
                  const d1 = Number(divFracMatch[2]);
                  const n2 = Number(divFracMatch[3]);
                  const d2 = Number(divFracMatch[4]);
                  const recipN = n2 < 0 ? -d2 : d2;
                  const recipD = Math.abs(n2);
                  await enterFractionAndSubmit(n1 * recipN, d1 * recipD, submitBtn);
                } else {
                  // e.g. "MULTIPLY DENOMINATORS (d1 * recipD) & WRITE FRACTION": read DIVIDE question from DOM
                  const domText = document.body.textContent ?? '';
                  const domDivMatch = domText.match(
                    /DIVIDE:\s*\((-?\d+)\/(-?\d+)\)\s*\/\s*\((-?\d+)\/(-?\d+)\)/i
                  );
                  if (!domDivMatch) {
                    throw new Error(`Unable to solve Tier 12 fraction prompt (${errMsg})`);
                  }
                  const n1 = Number(domDivMatch[1]);
                  const d1 = Number(domDivMatch[2]);
                  const n2 = Number(domDivMatch[3]);
                  const d2 = Number(domDivMatch[4]);
                  const recipN = n2 < 0 ? -d2 : d2;
                  const recipD = Math.abs(n2);
                  await enterFractionAndSubmit(n1 * recipN, d1 * recipD, submitBtn);
                }
              } else {
                // Standard NumberPad arithmetic prompt (strip prefix up to first ': ')
                const promptBody = rawPrompt.replace(/^[^:]+:\s*/, '').trim();
                const rawAns = evalArith(promptBody);
                const ans = Object.is(rawAns, -0) ? 0 : rawAns;
                if (!Number.isFinite(ans)) {
                  throw new Error(`Unable to solve Tier 12 prompt (${errMsg})`);
                }
                enterPadChars(String(ans));
                await act(async () => {
                  await Promise.resolve();
                });
                if (submitBtn) fireEvent.click(submitBtn);
              }
            }
      }
    };

    const completeCombatWithHighTierFallback = async () => {
      const skipIntroBtn = screen.queryByRole('button', { name: /Skip battle intro/i });
      if (skipIntroBtn) fireEvent.click(skipIntroBtn);

      for (let turn = 0; turn < 120; turn++) {
        if (screen.queryByRole('button', { name: /Open system menu/i })) return;
        if (screen.queryByText(/Neural Link Severed/i)) {
          throw new Error('Defeated in Tier 12 combat');
        }
        const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
        const relBtns = screen.queryAllByRole('button', { name: /\(shortcut/i });
        const choiceBtns = screen
          .queryAllByRole('button')
          .filter((btn) => /^\[[A-D]\]/.test(btn.textContent?.trim() ?? ''));
        const hasInput =
          (submitBtn && !(submitBtn as HTMLButtonElement).disabled) ||
          relBtns.some((b) => !(b as HTMLButtonElement).disabled) ||
          choiceBtns.some((b) => !(b as HTMLButtonElement).disabled);

        if (hasInput) {
          await solvePromptWithHighTierFallback(submitBtn, relBtns, choiceBtns);
        }
        await advanceTestTime(1400);
      }
      throw new Error('Tier 12 combat did not finish');
    };

    const solveLockModalWithHighTierFallback = async () => {
      for (let lockAttempt = 0; lockAttempt < 5; lockAttempt++) {
        if (!screen.queryByText(/Blue Cache Lock/i)) break;
        const contBtn = screen.queryByRole('button', { name: /Continue/i });
        if (contBtn) {
          fireEvent.click(contBtn);
          break;
        }
        const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
        const relBtns = screen.queryAllByRole('button', { name: /\(shortcut/i });
        const choiceBtns = screen
          .queryAllByRole('button')
          .filter((btn) => /^\[[A-D]\]/.test(btn.textContent?.trim() ?? ''));
        const hasInput =
          (submitBtn && !(submitBtn as HTMLButtonElement).disabled) ||
          relBtns.some((b) => !(b as HTMLButtonElement).disabled) ||
          choiceBtns.some((b) => !(b as HTMLButtonElement).disabled);

        if (hasInput) {
          await solvePromptWithHighTierFallback(submitBtn, relBtns, choiceBtns);
        }
        await advanceTestTime(1200);
      }
      const postCont = screen.queryByRole('button', { name: /Continue/i });
      if (postCont) {
        fireEvent.click(postCont);
      }
    };

    let wonPatrol = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const patrolRes = await navigateDungeonTo(['PATROL_ENEMY'], 100);
      if (patrolRes === 'COMBAT') {
        await completeCombatWithHighTierFallback();
        await screen.findByRole('button', { name: /Open system menu/i });
        wonPatrol = true;
        break;
      } else if (patrolRes === 'CHEST_LOOT') {
        fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
      } else if (patrolRes === 'LOCK_MODAL') {
        await solveLockModalWithHighTierFallback();
      }
    }
    expect(wonPatrol).toBe(true);

    expect(readPersistedSlot(1)?.floor60ApexCleared).toBe(false);

    // Now defeat the Floor 60 Apex Sentinel
    let defeatedApex = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const { cells } = readDungeonGrid();
      const hasApex = cells.some((row) => row.some((c) => c.type === 'APEX_ENEMY'));
      if (!hasApex) {
        defeatedApex = true;
        break;
      }
      const res = await navigateDungeonTo(['APEX_ENEMY'], 100);
      if (res === 'COMBAT') {
        await completeCombatWithHighTierFallback();
        await screen.findByRole('button', { name: /Open system menu/i });
      } else if (res === 'CHEST_LOOT') {
        fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
      } else if (res === 'LOCK_MODAL') {
        await solveLockModalWithHighTierFallback();
      }
    }
    const { cells: postApexCells } = readDungeonGrid();
    expect(
      defeatedApex || !postApexCells.some((row) => row.some((c) => c.type === 'APEX_ENEMY'))
    ).toBe(true);

    expect(readPersistedSlot(1)?.floor60ApexCleared).toBe(true);
  });

  it('T5.5: MAX_FLOOR Sanctuary blocks descending past max depth while Bank & Exit extracts cleanly', async () => {
    const onBankAndExit = vi.fn();
    const onDiveDeeper = vi.fn();
    const stats = makePlayerStats({
      maxExtractedFloor: MAX_FLOOR,
      floor60ApexCleared: true,
      runKnowledge: 120,
    });

    renderWithMotion(
      <Sanctuary
        stats={stats}
        floor={MAX_FLOOR}
        onBankAndExit={onBankAndExit}
        onDiveDeeper={onDiveDeeper}
      />
    );

    expect(screen.queryByRole('button', { name: /Dive Deeper|Descend Deeper/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Maximum archive depth reached/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Extract to Bunker/i }));
    expect(onBankAndExit).toHaveBeenCalledTimes(1);
    expect(onDiveDeeper).not.toHaveBeenCalled();
  });

  it('T5.6: adversarial save hydration clamps out-of-bounds floors, rejects negative floats/type confusion, and deduplicates IDs', async () => {
    resetMemoryCacheForTests();
    const adversarialRaw = {
      ...INITIAL_STATS,
      schemaVersion: 7,
      maxExtractedFloor: 999,
      fieldProgress: {
        divesCompleted: 2.9,
        combatsWon: -4.9,
        apexDefeated: 1,
        shieldBreaks: 'bad',
        blueCachesOpened: 0,
        scarsCleared: 0,
        signalSweepsCompleted: 0,
      },
      floor60ApexCleared: 'true',
      wakeUpBroadcastSeen: 1,
      claimedCrewRequests: ['ARIS_2', 'ARIS_1', 'ARIS_1', 'FAKE_ID'],
      seenOnboardingCallouts: ['LOGIC_SHIELD', 'LOGIC_SHIELD', 'UNKNOWN'],
    };

    const hydrated = hydrateSaveData(adversarialRaw);
    expect(hydrated).not.toBeNull();
    expect(hydrated!.maxExtractedFloor).toBe(MAX_FLOOR);
    expect(hydrated!.fieldProgress?.divesCompleted).toBe(2);
    expect(hydrated!.fieldProgress?.combatsWon).toBe(0);
    expect(hydrated!.fieldProgress?.shieldBreaks).toBe(0);
    expect(hydrated!.floor60ApexCleared).toBe(false);
    expect(hydrated!.wakeUpBroadcastSeen).toBe(false);
    expect(hydrated!.claimedCrewRequests).toEqual(['ARIS_2', 'ARIS_1']);
    expect(hydrated!.seenOnboardingCallouts).toEqual(['LOGIC_SHIELD']);

    // Also verify loading it in <App /> does not crash
    window.localStorage.setItem('ghost_diver_save_1', JSON.stringify(adversarialRaw));
    await enterHomeFromSlot(1);
    expect(screen.getByText(/The Cradle Bunker/i)).toBeInTheDocument();
  });

  it('T5.7: DIVE ! alert suppresses when 2/2 chips are maxed, and persists for unequipped chip after scar repair', () => {
    const maxedStats = makePlayerStats({
      unlockedChips: ['OVERCLOCK_CHIP', 'SYNC_MATRIX', 'PATTERN_LENS'],
      equippedChips: ['OVERCLOCK_CHIP', 'SYNC_MATRIX'],
      neuralScars: [],
      seenOnboardingCallouts: ['LOADOUT_CHIP'],
    });

    const { rerender } = renderWithMotion(
      <HomeBase
        stats={maxedStats}
        onStartDive={vi.fn()}
        onUpgrade={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    const chairBtn1 = screen.getByRole('button', { name: /Open Neural Chair/i });
    expect(chairBtn1).not.toHaveTextContent('!');

    // Scar + unequipped chip -> ! alert active
    const scarAndChipStats = makePlayerStats({
      unlockedChips: ['OVERCLOCK_CHIP'],
      equippedChips: [],
      neuralScars: ['THE_BLUR'],
    });
    rerender(
      <HomeBase
        stats={scarAndChipStats}
        onStartDive={vi.fn()}
        onUpgrade={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /Open Neural Chair/i })).toHaveTextContent('!');

    // Scar repaired, chip still unequipped -> ! remains active
    const repairedChipStats = makePlayerStats({
      unlockedChips: ['OVERCLOCK_CHIP'],
      equippedChips: [],
      neuralScars: [],
    });
    rerender(
      <HomeBase
        stats={repairedChipStats}
        onStartDive={vi.fn()}
        onUpgrade={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /Open Neural Chair/i })).toHaveTextContent('!');
  });

  it('T5.8: Combat Pattern Lens shield-break bonus damage clamps enemy HP >= 1 and reports shieldBreaks: 1 on win', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onWin = vi.fn();
    const stats = makePlayerStats({
      equippedChips: ['PATTERN_LENS'],
      seenOnboardingCallouts: ['LOGIC_SHIELD'],
    });
    const enemy = makeEnemy({
      id: 'apex_lens_test',
      hp: 5,
      maxHp: 50,
      shieldLayers: 1,
      maxShieldLayers: 1,
      variant: 1,
    });

    renderWithMotion(
      <Combat
        stats={stats}
        enemy={enemy}
        tier={1}
        floor={5}
        onWin={onWin}
        onLose={vi.fn()}
        onUpdateStats={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
    solveVisiblePrompt();
    await advanceTestTime(1300);

    // Enemy HP must clamp >= 1 and not skip onWin
    expect(onWin).not.toHaveBeenCalled();
    expect(screen.getByText(/1\s*\/\s*50/)).toBeInTheDocument();

    // Now finish with ATTACK
    solveVisiblePrompt();
    await advanceTestTime(1300);
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onWin.mock.calls[0][1]).toEqual({ shieldBreaks: 1 });
  });

  it('T5.9: Combat Direct Strike miss consumes RECON_SHIELD (0 HP lost) and falls back to Combo Step 1', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onUpdateStats = vi.fn();
    const stats = makePlayerStats({
      hp: 80,
      maxHp: 100,
      runBuffs: ['RECON_SHIELD'],
    });
    const enemy = makeEnemy({
      id: 'combo_fallback_test',
      hp: 300,
      maxHp: 300,
      variant: 3,
    });

    renderWithMotion(
      <Combat
        stats={stats}
        enemy={enemy}
        tier={1}
        floor={3}
        onWin={vi.fn()}
        onLose={vi.fn()}
        onUpdateStats={onUpdateStats}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));
    for (let i = 0; i < 6; i++) {
      if (screen.queryByRole('button', { name: /Direct Strike/i })) break;
      solveVisiblePrompt();
      await advanceTestTime(1400);
    }
    const directStrikeBtn = screen.getByRole('button', { name: /Direct Strike/i });
    expect(directStrikeBtn).not.toBeDisabled();
    fireEvent.click(directStrikeBtn);

    submitWrongVisiblePrompt();

    expect(onUpdateStats).toHaveBeenCalled();
    const updated = onUpdateStats.mock.calls.at(-1)?.[0] as PlayerStats;
    expect(updated.hp).toBe(80);
    expect(updated.runBuffs).not.toContain('RECON_SHIELD');

    await advanceTestTime(2000);
    expect(screen.queryByRole('button', { name: /Direct Strike/i })).not.toBeInTheDocument();
  });

  it('T5.10: validateAnswer rejects adversarial math boundaries (div-by-zero, 0/5, NaN, Infinity, RATIO :0, exact isChoice)', () => {
    expect(validateAnswer('1/0', '1/0', { inputType: 'FRACTION' })).toBe(false);
    expect(validateAnswer('0/5', '0', { inputType: 'FRACTION', requireSimplified: true })).toBe(false);
    expect(validateAnswer('0', '0', { inputType: 'FRACTION', requireSimplified: true })).toBe(true);
    expect(validateAnswer('NaN', '0')).toBe(false);
    expect(validateAnswer('Infinity', '0')).toBe(false);
    expect(validateAnswer('-1/2', '1/-2', { inputType: 'FRACTION', requireSimplified: false })).toBe(true);
    expect(validateAnswer('2/4', '1/2', { inputType: 'FRACTION', requireSimplified: true })).toBe(false);
    expect(validateAnswer('5:0', '10:0', { inputType: 'RATIO' })).toBe(false);
    expect(validateAnswer('2:3', '4:6', { inputType: 'RATIO', isChoice: true })).toBe(false);
    expect(validateAnswer('2/4', '1/2', { inputType: 'FRACTION', isChoice: true })).toBe(false);
  });

  // ─── Challenger 2: T5.UI1 – T5.UI7 ────────────────────────────────────────

  it('T5.UI1: HomeBase defers WakeUpBroadcastModal while isOverlayOpen is true and opens once false', () => {
    const sealedStats = makePlayerStats({
      maxExtractedFloor: 60,
      floor60ApexCleared: true,
      wakeUpBroadcastSeen: false,
    });

    const { rerender } = renderWithMotion(
      <HomeBase
        stats={sealedStats}
        isOverlayOpen={true}
        onStartDive={vi.fn()}
        onUpgrade={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    expect(screen.queryByText(/WAKE-UP BROADCAST/i)).not.toBeInTheDocument();

    rerender(
      <HomeBase
        stats={sealedStats}
        isOverlayOpen={false}
        onStartDive={vi.fn()}
        onUpgrade={vi.fn()}
        onHealScar={vi.fn()}
        onCalibrateScar={vi.fn()}
        onToggleEquipChip={vi.fn()}
        onUnlockDemo={vi.fn()}
        onRecordConceptOutcome={vi.fn()}
        onRecordArchetypeStats={vi.fn()}
        onClaimReconBuff={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    expect(screen.getByText(/WAKE-UP BROADCAST/i)).toBeInTheDocument();
  });

  it('T5.UI2: Combat rapid Shift+H (CLUE) + Submit in same tick does not clobber Hint Pack deduction', () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let latestStats: PlayerStats | null = null;

    const CombatHarness: React.FC = () => {
      const [stats, setStats] = useState<PlayerStats>(() =>
        makePlayerStats({
          hintPacks: 2,
          runHintPacks: 0,
        })
      );
      latestStats = stats;
      return (
        <Combat
          stats={stats}
          enemy={makeEnemy({ id: 'clue_race', hp: 100, maxHp: 100, variant: 2 })}
          tier={1}
          floor={2}
          onWin={vi.fn()}
          onLose={vi.fn()}
          onUpdateStats={(next) => {
            latestStats = next;
            setStats(next);
          }}
        />
      );
    };

    renderWithMotion(<CombatHarness />);
    fireEvent.click(screen.getByRole('button', { name: /Skip battle intro/i }));

    // Trigger Shift+H (CLUE) and immediately submit in the same tick
    fireEvent.keyDown(window, { key: 'H', shiftKey: true });
    solveVisiblePrompt();

    expect(latestStats).not.toBeNull();
    expect(latestStats!.hintPacks + latestStats!.runHintPacks).toBe(1);
  });

  it('T5.UI3: CoordinateGrid disables all cell buttons and Plot button when disabled is true', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();

    renderWithMotion(
      <CoordinateGrid value="2,3" onChange={onChange} onSubmit={onSubmit} disabled={true} />
    );

    const cellBtn = screen.getByRole('button', { name: 'Plot coordinate (1, 1)' });
    const plotBtn = screen.getByRole('button', { name: 'Plot' });
    expect(cellBtn).toBeDisabled();
    expect(plotBtn).toBeDisabled();

    fireEvent.click(cellBtn);
    fireEvent.click(plotBtn);
    expect(onChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('T5.UI4: Dungeon rapid double-move race before re-render opens COMBAT cleanly without double-processing', async () => {
    seedSaveSlot(1, { maxExtractedFloor: 1, knowledge: 0 });
    await enterHomeFromSlot(1);

    await openHomeStation(/Open Neural Chair/i);
    fireEvent.click(screen.getByRole('button', { name: /Start Dive/i }));
    await screen.findByRole('button', { name: /Open system menu/i }, { timeout: 5000 });

    // Walk until 1 step adjacent to a stationary cache/log or PATROL_ENEMY
    let adjacentKey: string | null = null;
    for (let step = 0; step < 120; step++) {
      const { cells, playerPos } = readDungeonGrid();
      expect(playerPos).not.toBeNull();
      const move =
        stepTowardsCell(cells, playerPos!, new Set(['BLUE_CACHE'])) ??
        stepTowardsCell(cells, playerPos!, new Set(['RED_CACHE', 'DATA_LOG'])) ??
        stepTowardsCell(cells, playerPos!, new Set(['PATROL_ENEMY']));
      expect(move).not.toBeNull();

      const dx = move!.next.x - playerPos!.x;
      const dy = move!.next.y - playerPos!.y;
      const key =
        dx === 1 ? 'ArrowRight' : dx === -1 ? 'ArrowLeft' : dy === 1 ? 'ArrowDown' : 'ArrowUp';

      const targetCellType = cells[move!.next.y][move!.next.x].type;
      if (
        targetCellType === 'BLUE_CACHE' ||
        targetCellType === 'RED_CACHE' ||
        targetCellType === 'DATA_LOG' ||
        targetCellType === 'PATROL_ENEMY'
      ) {
        adjacentKey = key;
        break;
      }

      fireEvent.keyDown(window, { key });
      await act(async () => {
        await Promise.resolve();
      });

      if (
        screen.queryByRole('button', { name: /Skip battle intro/i }) ||
        screen.queryByText(/Blue Cache Lock/i) ||
        screen.queryByRole('heading', { name: /Cache Extracted|Data Log Recovered/i })
      ) {
        adjacentKey = key;
        break;
      }
    }

    expect(adjacentKey).not.toBeNull();
    // Fire two synchronous moves in the same tick
    fireEvent.keyDown(window, { key: adjacentKey! });
    fireEvent.keyDown(window, { key: adjacentKey! });

    await waitFor(() => {
      const inCombat = Boolean(screen.queryByRole('button', { name: /Skip battle intro/i }));
      const inLockModal = Boolean(screen.queryByText(/Blue Cache Lock/i));
      const inLoot = Boolean(screen.queryByRole('heading', { name: /Cache Extracted|Data Log Recovered/i }));
      expect(inCombat || inLockModal || inLoot).toBe(true);
    });
  });

  it('T5.UI5: LockModal rapid double-submit and unmount cleans up pending timeout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSuccess = vi.fn();
    const onMiss = vi.fn();
    const onClose = vi.fn();

    const { unmount } = renderWithMotion(
      <LockModal
        tier={1}
        playerHp={100}
        playerMaxHp={100}
        onSuccess={onSuccess}
        onMiss={onMiss}
        onClose={onClose}
        seenCallouts={['BLUE_CACHE']}
      />
    );

    // Solve once, then immediately attempt a second submit during feedback delay
    solveVisiblePrompt();
    const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
    if (submitBtn) {
      expect(submitBtn).toBeDisabled();
      fireEvent.click(submitBtn);
    }

    // Unmount before the success timer fires; useSafeTimeout must cancel pending timeout
    unmount();

    await advanceTestTime(2000);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('T5.UI6: FractionInput advances focus from num to den on Enter/SUBMIT when den is empty', () => {
    const onSubmit = vi.fn();

    const FractionHarness: React.FC = () => {
      const [input, setInput] = useState('');
      const [fractionInput, setFractionInput] = useState({ num: '1', den: '' });
      const [fractionFocus, setFractionFocus] = useState<'num' | 'den'>('num');

      useCombatInput({
        showSystemMenu: false,
        setShowSystemMenu: vi.fn(),
        feedback: 'IDLE',
        isIntro: false,
        currentInputType: 'FRACTION',
        setInput,
        handleSubmit: onSubmit,
        fractionInput,
        setFractionInput,
        fractionFocus,
        setFractionFocus,
      });

      return (
        <div>
          <span data-testid="focus-indicator">{fractionFocus}</span>
          <ProblemInputRouter
            currentInputType="FRACTION"
            input={input}
            setInput={setInput}
            selectedOptions={[]}
            onToggleOption={vi.fn()}
            fractionInput={fractionInput}
            setFractionInput={setFractionInput}
            fractionFocus={fractionFocus}
            setFractionFocus={setFractionFocus}
            onSubmit={onSubmit}
            disabled={false}
          />
        </div>
      );
    };

    renderWithMotion(<FractionHarness />);
    expect(screen.getByTestId('focus-indicator')).toHaveTextContent('num');

    // Enter with num="1", den="" advances focus to den without submitting
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByTestId('focus-indicator')).toHaveTextContent('den');
    expect(onSubmit).not.toHaveBeenCalled();

    // Switch back to num via '/', click SUBMIT button -> also advances to den without submitting
    fireEvent.keyDown(window, { key: '/' });
    expect(screen.getByTestId('focus-indicator')).toHaveTextContent('num');
    fireEvent.click(screen.getByRole('button', { name: 'SUBMIT' }));
    expect(screen.getByTestId('focus-indicator')).toHaveTextContent('den');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('T5.UI7: WakeUpBroadcastModal keyboard slide navigation on mobile 375x667 persists wakeUpBroadcastSeen', async () => {
    setMobileViewport();
    seedSaveSlot(1, {
      maxExtractedFloor: 60,
      floor60ApexCleared: true,
      wakeUpBroadcastSeen: false,
    });
    await enterHomeFromSlot(1);

    await screen.findByText(/WAKE-UP BROADCAST/i);
    expect(screen.getByLabelText('Broadcast 1 of 3')).toBeInTheDocument();

    // ArrowLeft on slide 0 is a no-op
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByLabelText('Broadcast 1 of 3')).toBeInTheDocument();

    // ArrowRight twice to slide 3 of 3
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByLabelText('Broadcast 2 of 3')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByLabelText('Broadcast 3 of 3')).toBeInTheDocument();

    // ArrowLeft back to 2 of 3, then ArrowRight + Enter to complete
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByLabelText('Broadcast 2 of 3')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByLabelText('Broadcast 3 of 3')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Enter' });
    await waitFor(() => {
      expect(screen.queryByText(/WAKE-UP BROADCAST/i)).not.toBeInTheDocument();
    });

    expect(readPersistedSlot(1)?.wakeUpBroadcastSeen).toBe(true);
  });
});

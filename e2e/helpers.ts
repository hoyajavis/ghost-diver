import '@testing-library/jest-dom/vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { expect, vi } from 'vitest';
import App from '../src/App';
import {
  hydrateSaveData,
  INITIAL_STATS,
  resetMemoryCacheForTests,
} from '../src/lib/storage';
import { DungeonState, Enemy, PlayerStats, Position } from '../src/types';

MotionGlobalConfig.skipAnimations = true;

const DEFAULT_VIEWPORT_WIDTH = 1024;
const DEFAULT_VIEWPORT_HEIGHT = 768;

export function setViewport(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height,
  });
  window.dispatchEvent(new Event('resize'));
}

export function setMobileViewport(): void {
  setViewport(375, 667);
}

export function setDesktopViewport(): void {
  setViewport(1280, 800);
}

export function restoreViewport(): void {
  setViewport(DEFAULT_VIEWPORT_WIDTH, DEFAULT_VIEWPORT_HEIGHT);
}

export function e2eCleanup(): void {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetMemoryCacheForTests();
  window.localStorage.clear();
  restoreViewport();
}

export function renderWithMotion(ui: React.ReactElement) {
  return render(React.createElement(MotionConfig, { reducedMotion: 'always' }, ui));
}

export async function advanceTestTime(ms: number): Promise<void> {
  await act(async () => {
    if (vi.isFakeTimers()) {
      await vi.advanceTimersByTimeAsync(ms);
    } else {
      await new Promise((resolve) => setTimeout(resolve, ms));
    }
  });
}

export function buildSavePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...INITIAL_STATS,
    schemaVersion: 7,
    anonymousId: 'gd-e2e00001-0001',
    updatedAtDay: '2026-11-27',
    maxExtractedFloor: 1,
    fieldProgress: {
      divesCompleted: 0,
      combatsWon: 0,
      apexDefeated: 0,
      shieldBreaks: 0,
      blueCachesOpened: 0,
      scarsCleared: 0,
      signalSweepsCompleted: 0,
    },
    claimedCrewRequests: [],
    seenOnboardingCallouts: [],
    floor60ApexCleared: false,
    wakeUpBroadcastSeen: false,
    ...overrides,
  };
}

export function seedSaveSlot(
  slotId: 1 | 2 | 3,
  overrides: Record<string, unknown> = {},
  options?: { legacyKey?: boolean }
): Record<string, unknown> {
  resetMemoryCacheForTests();
  const payload = buildSavePayload(overrides);
  const keyPrefix = options?.legacyKey ? 'extraction_academy_save_' : 'ghost_diver_save_';
  window.localStorage.setItem(`${keyPrefix}${slotId}`, JSON.stringify(payload));
  return payload;
}

export function readPersistedSlot(slotId: 1 | 2 | 3): Record<string, unknown> | null {
  const raw = window.localStorage.getItem(`ghost_diver_save_${slotId}`);
  if (!raw) return null;
  return JSON.parse(raw) as Record<string, unknown>;
}

export function hydrateTestStats(overrides: Record<string, unknown> = {}): PlayerStats {
  return hydrateSaveData(buildSavePayload(overrides)) ?? INITIAL_STATS;
}

export function makePlayerStats(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return {
    ...INITIAL_STATS,
    ...overrides,
  };
}

export function makeEnemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 'e_test_1',
    pos: { x: 2, y: 2 },
    hp: 30,
    maxHp: 30,
    type: 'SURFACE_WASTES',
    variant: 1,
    ...overrides,
  };
}

export function makeDungeonState(overrides: Partial<DungeonState> = {}): DungeonState {
  return {
    floor: 1,
    tier: 1,
    gridSize: 10,
    walls: [],
    enemies: [makeEnemy()],
    chests: [],
    logs: [],
    stairs: { x: 9, y: 9 },
    playerPos: { x: 0, y: 0 },
    ...overrides,
  };
}

export async function enterHomeFromSlot(
  slotId: 1 | 2 | 3,
  options: { dismissColdOpen?: boolean } = {}
): Promise<ReturnType<typeof renderWithMotion>> {
  const { dismissColdOpen = true } = options;
  const view = renderWithMotion(React.createElement(App));
  const slotBtn = await screen.findByRole('button', { name: new RegExp(`Slot 0${slotId}`, 'i') });
  fireEvent.click(slotBtn);

  if (dismissColdOpen) {
    const skipBtn = screen.queryByRole('button', { name: /Skip intro briefing/i });
    if (skipBtn) {
      fireEvent.click(skipBtn);
    }
  }

  await screen.findByText(/The Cradle Bunker/i);
  return view;
}

export async function openHomeStation(stationLabelRegex: RegExp): Promise<HTMLElement> {
  const buttons = screen.getAllByRole('button', { name: stationLabelRegex });
  fireEvent.click(buttons[0]);
  return screen.findByRole('dialog');
}

export async function closeHomeStation(): Promise<void> {
  const closeBtn = screen.getByRole('button', { name: /Close station panel/i });
  fireEvent.click(closeBtn);
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
}

export type DungeonCellType =
  | 'PLAYER'
  | 'EXIT_LOCKED'
  | 'EXIT_UNLOCKED'
  | 'WALL'
  | 'APEX_ENEMY'
  | 'PATROL_ENEMY'
  | 'BLUE_CACHE'
  | 'RED_CACHE'
  | 'DATA_LOG'
  | 'EMPTY';

export interface DungeonCellInfo {
  x: number;
  y: number;
  type: DungeonCellType;
  element: HTMLElement;
}

export function readDungeonGrid(): {
  cells: DungeonCellInfo[][];
  playerPos: Position | null;
} {
  const gridEl = document.querySelector<HTMLElement>('[style*="repeat(10"]');
  if (!gridEl) {
    throw new Error('Could not locate 10x10 Dungeon grid in DOM');
  }

  const children = Array.from(gridEl.children) as HTMLElement[];
  if (children.length !== 100) {
    throw new Error(`Expected 100 dungeon cells, found ${children.length}`);
  }

  const cells: DungeonCellInfo[][] = [];
  let playerPos: Position | null = null;

  for (let y = 0; y < 10; y++) {
    const row: DungeonCellInfo[] = [];
    for (let x = 0; x < 10; x++) {
      const el = children[y * 10 + x];
      let type: DungeonCellType = 'EMPTY';

      if (el.querySelector('.lucide-user')) {
        type = 'PLAYER';
        playerPos = { x, y };
      } else if (el.querySelector('[title*="unlock Exit Node"]')) {
        type = 'EXIT_LOCKED';
      } else if (el.querySelector('[title*="Apex Sentinel"]') && el.querySelector('.lucide-skull')) {
        type = 'APEX_ENEMY';
      } else if (
        el.querySelector('.bg-neon-magenta.animate-pulse') ||
        (el.querySelector('.lucide-zap') && el.querySelector('.bg-neon-magenta'))
      ) {
        type = 'EXIT_UNLOCKED';
      } else if (el.querySelector('[title*="Locked Blue Cache"]')) {
        type = 'BLUE_CACHE';
      } else if (el.querySelector('.lucide-box') || el.querySelector('.border-amber-500')) {
        type = 'RED_CACHE';
      } else if (el.querySelector('.lucide-file-text') || el.querySelector('.border-neon-green')) {
        type = 'DATA_LOG';
      } else if (el.querySelector('.lucide-skull')) {
        type = 'PATROL_ENEMY';
      } else if (el.querySelector('.dither-heavy')) {
        type = 'WALL';
      }

      row.push({ x, y, type, element: el });
    }
    cells.push(row);
  }

  return { cells, playerPos };
}

function isBlockingForTarget(cellType: DungeonCellType, targets: Set<DungeonCellType>): boolean {
  if (cellType === 'WALL') return true;
  if (targets.has(cellType)) return false;
  return (
    cellType === 'PATROL_ENEMY' ||
    cellType === 'APEX_ENEMY' ||
    cellType === 'BLUE_CACHE' ||
    cellType === 'RED_CACHE' ||
    cellType === 'DATA_LOG' ||
    cellType === 'EXIT_LOCKED' ||
    cellType === 'EXIT_UNLOCKED'
  );
}

function findNextStepBfs(
  cells: DungeonCellInfo[][],
  start: Position,
  targets: Set<DungeonCellType>,
  allowHazards: boolean
): Position | null {
  const key = (p: Position) => `${p.x},${p.y}`;
  const queue: Position[] = [start];
  const parent = new Map<string, Position | null>([[key(start), null]]);
  const dirs: Position[] = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  let found: Position | null = null;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cellType = cells[cur.y][cur.x].type;
    if (!(cur.x === start.x && cur.y === start.y) && targets.has(cellType)) {
      found = cur;
      break;
    }

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx < 0 || nx >= 10 || ny < 0 || ny >= 10) continue;
      const nk = `${nx},${ny}`;
      if (parent.has(nk)) continue;
      const nextType = cells[ny][nx].type;
      if (nextType === 'WALL') continue;
      if (!allowHazards && isBlockingForTarget(nextType, targets)) continue;
      parent.set(nk, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  if (!found) return null;

  let step = found;
  while (true) {
    const prev = parent.get(key(step));
    if (!prev) return null;
    if (prev.x === start.x && prev.y === start.y) {
      return step;
    }
    step = prev;
  }
}

function getCurrentDungeonFloor(): number | null {
  const header = document.querySelector('header');
  const match = header?.textContent?.match(/Floor\s+(\d+)/i);
  return match ? Number(match[1]) : null;
}

export async function navigateDungeonTo(
  targetTypes: DungeonCellType[],
  maxSteps = 80
): Promise<'COMBAT' | 'LOCK_MODAL' | 'CHEST_LOOT' | 'SANCTUARY' | 'NEXT_FLOOR' | 'TIMEOUT'> {
  const targetSet = new Set<DungeonCellType>(targetTypes);
  const initialFloor = getCurrentDungeonFloor();

  const detectScreenEvent = ():
    | 'COMBAT'
    | 'LOCK_MODAL'
    | 'CHEST_LOOT'
    | 'SANCTUARY'
    | 'NEXT_FLOOR'
    | null => {
    if (
      screen.queryByRole('button', { name: /Skip battle intro/i }) ||
      screen.queryByText(/Cipher Attack|Logic Shield Breach/i)
    ) {
      return 'COMBAT';
    }
    if (screen.queryByText(/Blue Cache Lock/i)) {
      return 'LOCK_MODAL';
    }
    if (screen.queryByRole('heading', { name: /Cache Extracted|Data Log Recovered/i })) {
      return 'CHEST_LOOT';
    }
    if (screen.queryByRole('button', { name: /Extract to Bunker/i })) {
      return 'SANCTUARY';
    }
    const currentFloor = getCurrentDungeonFloor();
    if (initialFloor !== null && currentFloor !== null && currentFloor !== initialFloor) {
      return 'NEXT_FLOOR';
    }
    return null;
  };

  for (let step = 0; step < maxSteps; step++) {
    const existing = detectScreenEvent();
    if (existing) return existing;

    const { cells, playerPos } = readDungeonGrid();
    if (!playerPos) {
      throw new Error('Player position not found in Dungeon grid');
    }

    const next =
      findNextStepBfs(cells, playerPos, targetSet, false) ??
      findNextStepBfs(cells, playerPos, targetSet, true);
    if (!next) {
      throw new Error(`No path found from (${playerPos.x},${playerPos.y}) to ${targetTypes.join(',')}`);
    }

    const dx = next.x - playerPos.x;
    const dy = next.y - playerPos.y;
    const arrowKey =
      dx === 1 ? 'ArrowRight' : dx === -1 ? 'ArrowLeft' : dy === 1 ? 'ArrowDown' : 'ArrowUp';

    fireEvent.keyDown(window, { key: arrowKey });
    await act(async () => {
      await Promise.resolve();
    });

    const afterEvent = detectScreenEvent();
    if (afterEvent) return afterEvent;
  }

  return 'TIMEOUT';
}

function parseNumToken(token: string): number {
  return Number(token.replace(/,/g, '').trim());
}

function evalSimpleExpression(expr: string): number {
  const cleaned = expr.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').trim();
  const halfMatch = cleaned.match(/^HALF OF (\d+(?:\.\d+)?)$/i);
  if (halfMatch) {
    return Number(halfMatch[1]) / 2;
  }

  // Evaluate parenthesized or flat + / - / * / / arithmetic expression safely without eval()
  const tokens = cleaned.match(/\(|\)|[+-]?\d+(?:\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return NaN;

  // Handle simple expressions with optional parentheses using recursive descent
  let pos = 0;
  function parseExpr(): number {
    let val = parseTerm();
    while (pos < tokens!.length && (tokens![pos] === '+' || tokens![pos] === '-')) {
      const op = tokens![pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }
  function parseTerm(): number {
    let val = parseFactor();
    while (pos < tokens!.length && (tokens![pos] === '*' || tokens![pos] === '/')) {
      const op = tokens![pos++];
      const rhs = parseFactor();
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  }
  function parseFactor(): number {
    if (tokens![pos] === '(') {
      pos++;
      const val = parseExpr();
      if (tokens![pos] === ')') pos++;
      return val;
    }
    return Number(tokens![pos++]);
  }
  return parseExpr();
}

function solveRelationshipFromText(questionText: string): '<' | '=' | '>' {
  // Formats:
  // COMPARE: 45 × 100  _  4,500
  // COMPARE: 295 + 390  _  700
  // COMPARE: 50  _  HALF OF 100
  const body = questionText.replace(/^COMPARE:\s*/i, '').trim();
  const parts = body.split(/\s+_\s+/);
  if (parts.length !== 2) {
    throw new Error(`Unable to parse relationship prompt: "${questionText}"`);
  }
  const lhs = evalSimpleExpression(parts[0]);
  const rhs = evalSimpleExpression(parts[1]);
  if (Number.isNaN(lhs) || Number.isNaN(rhs)) {
    throw new Error(`NaN evaluating relationship prompt: "${questionText}"`);
  }
  if (lhs < rhs) return '<';
  if (lhs > rhs) return '>';
  return '=';
}

function solveSpotTheGlitch(questionText: string, stepLines: string[]): string {
  // Check common Tier 1 glitch patterns purely from rendered step text
  const roundMatch = stepLines[0]?.match(/Round\s+(\d+)\s+up\s+to\s+(\d+)\s+\(\+(\d+)\)/i);
  if (roundMatch) {
    const subMatch = stepLines[1]?.match(/Subtract\s+(\d+)\s*-\s*(\d+)\s*=\s*(\d+)/i);
    if (subMatch) {
      const a = Number(subMatch[1]);
      const r = Number(subMatch[2]);
      const claimed = Number(subMatch[3]);
      if (a - r !== claimed) {
        return 'Step 2';
      }
    }
    if (stepLines[2]?.match(/Adjust\s+\d+\s*-\s*\d+/i)) {
      return 'Step 3';
    }
  }

  // Foundational place value glitches
  if (stepLines[0]?.match(/Line up\s+\d+\s+under the hundreds digit/i)) {
    return 'Step 1';
  }
  if (stepLines[1]?.match(/Also add\s+\d+\s+to tens/i)) {
    return 'Step 2';
  }

  throw new Error(`Unrecognized SPOT THE GLITCH prompt: ${questionText} / ${stepLines.join(' | ')}`);
}

function solveChoicePrompt(questionText: string, stepLines: string[], choices: string[]): string {
  if (/SPOT THE GLITCH/i.test(questionText)) {
    const targetStep = solveSpotTheGlitch(questionText, stepLines);
    const match = choices.find((c) => c.trim().toLowerCase() === targetStep.toLowerCase());
    if (match) return match;
  }

  // ESTIMATE: A + B IS CLOSEST TO...
  const estMatch = questionText.match(/ESTIMATE:\s*(\d+)\s*\+\s*(\d+)\s+IS CLOSEST TO/i);
  if (estMatch) {
    const actual = Number(estMatch[1]) + Number(estMatch[2]);
    let bestChoice = choices[0];
    let bestDist = Infinity;
    for (const c of choices) {
      const val = parseNumToken(c);
      if (!Number.isNaN(val)) {
        const dist = Math.abs(val - actual);
        if (dist < bestDist) {
          bestDist = dist;
          bestChoice = c;
        }
      }
    }
    return bestChoice;
  }

  // IN A + B, IF YOU ADD D TO A, THE SUM...
  const addDeltaMatch = questionText.match(/IF YOU ADD (\d+) TO \d+,\s*THE SUM/i);
  if (addDeltaMatch) {
    const target = `Increases by ${addDeltaMatch[1]}`;
    const match = choices.find((c) => c.trim().toLowerCase() === target.toLowerCase());
    if (match) return match;
  }

  // WHEN YOU MULTIPLY B BY M, ITS DIGITS SHIFT...
  const shiftMatch = questionText.match(/WHEN YOU MULTIPLY \d+ BY (\d+),\s*ITS DIGITS SHIFT/i);
  if (shiftMatch) {
    const mult = Number(shiftMatch[1]);
    const target = mult === 10 ? '1 place left' : '2 places left';
    const match = choices.find((c) => c.trim().toLowerCase() === target.toLowerCase());
    if (match) return match;
  }

  // IF YOU MULTIPLY N BY F, ITS VALUE BECOMES...
  const scaleMatch = questionText.match(/IF YOU MULTIPLY \d+ BY (\d+),\s*ITS VALUE BECOMES/i);
  if (scaleMatch) {
    const target = `${scaleMatch[1]}× as large`;
    const match = choices.find((c) => c.trim().toLowerCase() === target.toLowerCase());
    if (match) return match;
  }

  // IN A + B, ADD K TO A AND SUBTRACT K FROM B. THE SUM...
  if (/ADD \d+ TO \d+ AND SUBTRACT \d+ FROM \d+/i.test(questionText)) {
    const match = choices.find((c) => /stays the same/i.test(c));
    if (match) return match;
  }

  // WHICH EXPRESSION EQUALS ... / WHICH REGROUPING EQUALS ...
  const equivMatch = questionText.match(/WHICH (?:EXPRESSION|REGROUPING) EQUALS (.+)\?/i);
  if (equivMatch) {
    const targetVal = evalSimpleExpression(equivMatch[1]);
    const match = choices.find((c) => Math.abs(evalSimpleExpression(c) - targetVal) < 1e-6);
    if (match) return match;
  }

  // FASTEST MENTAL STRATEGY FOR N + O:
  const stratAddMatch = questionText.match(/FASTEST MENTAL STRATEGY FOR (\d+)\s*\+\s*(\d+)/i);
  if (stratAddMatch) {
    const near = Number(stratAddMatch[1]);
    const match = choices.find((c) => {
      const m = c.match(/Add (\d+),\s*then subtract (\d+)/i);
      return m ? Number(m[1]) - Number(m[2]) === near : false;
    });
    if (match) return match;
  }

  // FASTEST MENTAL STRATEGY FOR S - SUB:
  const stratSubMatch = questionText.match(/FASTEST MENTAL STRATEGY FOR (\d+)\s*-\s*(\d+)/i);
  if (stratSubMatch) {
    const sub = Number(stratSubMatch[2]);
    const match = choices.find((c) => {
      const m = c.match(/Subtract (\d+),\s*then add (\d+)/i);
      return m ? Number(m[1]) - Number(m[2]) === sub : false;
    });
    if (match) return match;
  }

  // SQUADS EACH CARRY ... WHICH OPERATION FINDS THE TOTAL?
  if (/WHICH OPERATION FINDS THE TOTAL/i.test(questionText)) {
    const match = choices.find((c) => /^Multiply$/i.test(c.trim()));
    if (match) return match;
  }

  // SPLIT EQUALLY ... WHICH OPERATION FINDS EACH SHARE?
  if (/WHICH OPERATION FINDS EACH SHARE/i.test(questionText)) {
    const match = choices.find((c) => /^Divide$/i.test(c.trim()));
    if (match) return match;
  }

  throw new Error(`Unable to solve choice prompt: "${questionText}" [${choices.join(', ')}]`);
}

function solveNumericPromptText(promptText: string): number {
  const cleaned = promptText.trim();

  // PLACE VALUE: 42 * 100 or 4200 / 100
  let m = cleaned.match(/PLACE VALUE:\s*(\d+)\s*\*\s*(\d+)/i);
  if (m) return Number(m[1]) * Number(m[2]);

  m = cleaned.match(/PLACE VALUE:\s*(\d+)\s*\/\s*(\d+)/i);
  if (m) return Number(m[1]) / Number(m[2]);

  m = cleaned.match(/IDENTIFY BASE IN\s*(\d+)\s*\*\s*\d+/i);
  if (m) return Number(m[1]);

  m = cleaned.match(/IDENTIFY DIVIDEND IN\s*(\d+)\s*\/\s*\d+/i);
  if (m) return Number(m[1]);

  m = cleaned.match(/COUNT ZEROS IN\s*(\d+)/i);
  if (m) return (m[1].match(/0/g) || []).length;

  m = cleaned.match(/SHIFT \d+ LEFT \d+ PLACES \((\d+)\s*\*\s*(\d+)\)/i);
  if (m) return Number(m[1]) * Number(m[2]);

  m = cleaned.match(/SHIFT \d+ RIGHT \d+ PLACES \((\d+)\s*\/\s*(\d+)\)/i);
  if (m) return Number(m[1]) / Number(m[2]);

  // Rounding
  m = cleaned.match(/Round (\d+) to nearest (\d+)/i);
  if (m) {
    const n = Number(m[1]);
    const p = Number(m[2]);
    return Math.round(n / p) * p;
  }

  m = cleaned.match(/IDENTIFY TARGET DIGIT \((\d+)s\) IN (\d+)/i);
  if (m) {
    const p = Number(m[1]);
    const n = Number(m[2]);
    return Math.floor((n % (p * 10)) / p);
  }

  m = cleaned.match(/CHECK (\d+)s DIGIT IN (\d+)/i);
  if (m) {
    const q = Number(m[1]);
    const n = Number(m[2]);
    return Math.floor((n % (q * 10)) / q);
  }

  // COMPILE / DECOMPILE / Combo steps
  m = cleaned.match(/COMPILE:\s*(\d+)\s*\+\s*(\d+)/i);
  if (m) return Number(m[1]) + Number(m[2]);

  m = cleaned.match(/DECOMPILE:\s*(\d+)\s*-\s*(\d+)/i);
  if (m) return Number(m[1]) - Number(m[2]);

  m = cleaned.match(/ROUND (\d+) UP TO NEAREST 100/i);
  if (m) return Math.ceil(Number(m[1]) / 100) * 100;

  m = cleaned.match(/(?:ADD ROUNDED|ADD HUNDREDS|ADD REMAINING|ADD OVERSHOOT):\s*(\d+)\s*\+\s*(\d+)/i);
  if (m) return Number(m[1]) + Number(m[2]);

  m = cleaned.match(/SUM COMPONENTS:\s*\((\d+)\s*\+\s*(\d+)\)/i);
  if (m) return Number(m[1]) + Number(m[2]);

  m = cleaned.match(/(?:SUBTRACT OVERSHOOT|SUBTRACT ROUNDED):\s*(\d+)\s*-\s*(\d+)/i);
  if (m) return Number(m[1]) - Number(m[2]);

  throw new Error(`Unable to solve numeric prompt: "${cleaned}"`);
}

function getPromptTextsFromDom(): {
  mainPrompt: string;
  stepLines: string[];
} {
  const stepList = screen.queryByRole('list', { name: /Solution steps to inspect/i });
  const stepLines = stepList
    ? Array.from(stepList.querySelectorAll('li')).map((li) => li.textContent?.trim() ?? '')
    : [];

  // Prefer active step / big prompt text inside ProblemPromptCard
  const largePrompts = Array.from(document.querySelectorAll('.text-base.sm\\:text-xl'));
  if (largePrompts.length > 0) {
    const text = largePrompts[largePrompts.length - 1].textContent?.trim() ?? '';
    if (text) return { mainPrompt: text, stepLines };
  }

  // Conceptual with promptLines uses .text-sm.sm:text-base
  const mediumPrompts = Array.from(document.querySelectorAll('.text-sm.sm\\:text-base'));
  for (const el of mediumPrompts) {
    const txt = el.textContent?.trim() ?? '';
    if (txt && !txt.startsWith('Blue Cache') && !txt.startsWith('Recalibrate')) {
      return { mainPrompt: txt, stepLines };
    }
  }

  throw new Error('Could not find rendered prompt text in DOM');
}

export function enterNumberPadValue(value: number | string): void {
  const str = String(value);
  for (const ch of str) {
    const escaped = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const btn = screen.getByRole('button', { name: new RegExp(`^${escaped}$`) });
    fireEvent.click(btn);
  }
  fireEvent.click(screen.getByRole('button', { name: /^SUBMIT$/ }));
}

export function solveVisiblePrompt(): string {
  const skipIntroBtn = screen.queryByRole('button', { name: /Skip battle intro/i });
  if (skipIntroBtn) {
    fireEvent.click(skipIntroBtn);
  }

  const { mainPrompt, stepLines } = getPromptTextsFromDom();

  // 1. Relationship buttons
  const relButtons = screen.queryAllByRole('button', { name: /\(shortcut/i });
  if (relButtons.length > 0) {
    const sym = solveRelationshipFromText(mainPrompt);
    const targetBtn = relButtons.find((btn) =>
      (btn.getAttribute('aria-label') ?? '').startsWith(`${sym} `)
    );
    if (!targetBtn) {
      throw new Error(`Relationship button for "${sym}" not found`);
    }
    fireEvent.click(targetBtn);
    return sym;
  }

  // 2. Choice buttons ([A] .. [D])
  const allButtons = screen.queryAllByRole('button');
  const choiceButtons = allButtons.filter((btn) => /^\[[A-D]\]/.test(btn.textContent?.trim() ?? ''));
  if (choiceButtons.length > 0) {
    const choiceMap = choiceButtons.map((btn) => ({
      btn,
      label: (btn.textContent ?? '').replace(/^\[[A-D]\]\s*/, '').trim(),
    }));
    const answerLabel = solveChoicePrompt(
      mainPrompt,
      stepLines,
      choiceMap.map((c) => c.label)
    );
    const match = choiceMap.find((c) => c.label === answerLabel);
    if (!match) {
      throw new Error(`Choice button for "${answerLabel}" not found`);
    }
    fireEvent.click(match.btn);
    return answerLabel;
  }

  // 3. NumberPad
  const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
  if (submitBtn) {
    const answerNum = solveNumericPromptText(mainPrompt);
    enterNumberPadValue(answerNum);
    return String(answerNum);
  }

  throw new Error(`No supported input widget found for prompt "${mainPrompt}"`);
}

export function submitWrongVisiblePrompt(): void {
  const skipIntroBtn = screen.queryByRole('button', { name: /Skip battle intro/i });
  if (skipIntroBtn) {
    fireEvent.click(skipIntroBtn);
  }

  const { mainPrompt, stepLines } = getPromptTextsFromDom();

  const relButtons = screen.queryAllByRole('button', { name: /\(shortcut/i });
  if (relButtons.length > 0) {
    const correctSym = solveRelationshipFromText(mainPrompt);
    const wrongBtn = relButtons.find(
      (btn) => !(btn.getAttribute('aria-label') ?? '').startsWith(`${correctSym} `)
    );
    if (wrongBtn) {
      fireEvent.click(wrongBtn);
      return;
    }
  }

  const allButtons = screen.queryAllByRole('button');
  const choiceButtons = allButtons.filter((btn) => /^\[[A-D]\]/.test(btn.textContent?.trim() ?? ''));
  if (choiceButtons.length > 0) {
    const choiceMap = choiceButtons.map((btn) => ({
      btn,
      label: (btn.textContent ?? '').replace(/^\[[A-D]\]\s*/, '').trim(),
    }));
    const correctLabel = solveChoicePrompt(
      mainPrompt,
      stepLines,
      choiceMap.map((c) => c.label)
    );
    const wrong = choiceMap.find((c) => c.label !== correctLabel) ?? choiceMap[0];
    fireEvent.click(wrong.btn);
    return;
  }

  const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
  if (submitBtn) {
    const correctNum = solveNumericPromptText(mainPrompt);
    enterNumberPadValue(correctNum + 999);
    return;
  }

  throw new Error(`Unable to submit wrong answer for prompt "${mainPrompt}"`);
}

export async function completeActiveCombat(
  optionsOrMaxTurns: number | { maxTurns?: number; stopWhen?: () => boolean } = 25
): Promise<void> {
  const maxTurns = typeof optionsOrMaxTurns === 'number' ? optionsOrMaxTurns : (optionsOrMaxTurns.maxTurns ?? 25);
  const stopWhen = typeof optionsOrMaxTurns === 'number' ? undefined : optionsOrMaxTurns.stopWhen;

  const skipIntroBtn = screen.queryByRole('button', { name: /Skip battle intro/i });
  if (skipIntroBtn) {
    fireEvent.click(skipIntroBtn);
  }

  for (let i = 0; i < maxTurns; i++) {
    if (stopWhen?.()) {
      return;
    }
    // Check if we exited Combat (back in Dungeon or Sanctuary or GameOver)
    if (
      screen.queryByRole('button', { name: /Open system menu/i }) ||
      screen.queryByRole('button', { name: /Extract to Bunker/i }) ||
      screen.queryByText(/Neural Link Severed/i)
    ) {
      return;
    }

    const submitBtn = screen.queryByRole('button', { name: 'SUBMIT' });
    const relBtns = screen.queryAllByRole('button', { name: /\(shortcut/i });
    const choiceBtns = screen
      .queryAllByRole('button')
      .filter((btn) => /^\[[A-D]\]/.test(btn.textContent?.trim() ?? ''));

    const hasEnabledInput =
      (submitBtn && !(submitBtn as HTMLButtonElement).disabled) ||
      relBtns.some((b) => !(b as HTMLButtonElement).disabled) ||
      choiceBtns.some((b) => !(b as HTMLButtonElement).disabled);

    if (hasEnabledInput) {
      solveVisiblePrompt();
    }

    await advanceTestTime(1400);
    if (stopWhen?.()) {
      return;
    }
  }

  throw new Error('Combat did not finish within maxTurns');
}

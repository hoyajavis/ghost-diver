import React, { useState, useEffect, useRef } from 'react';
import {
  CombatMode,
  ConceptualArchetype,
  OnboardingCalloutId,
  PlayerStats,
  Enemy,
  MathProblem,
  ProblemType,
} from '../types';
import { generateProblem } from '../lib/mathEngine';
import { applyConceptOutcomeToStats } from '../lib/conceptSpacedRep';
import { ConceptualGenerationOptions } from '../lib/generators/conceptual';
import { formatEnemyName } from '../lib/enemyData';
import {
  advanceSyncOnConceptual,
  APEX_INTRO_MS,
  applyFocusScanSuccess,
  applyMeditationRecovery,
  applyTacticalHint,
  calculateCombatReward,
  calculateParryDamage,
  canToggleDirectStrike,
  canUseFocusScan,
  CombatTurnState,
  consumeSyncOnProcedural,
  createCombatTurnState,
  formatMultiSelectAnswer,
  getAtkUpStacks,
  getEffectiveEnemyTier,
  getInitialEnemyShieldLayers,
  getMeditationHealAmount,
  getTotalHints,
  INITIAL_SYNC_MATRIX_STATE,
  isApexEnemy,
  isEchoEnemy,
  MEDITATION_FP_COST,
  PATROL_INTRO_MS,
  PROBLEM_ADVANCE_MS,
  resolveCorrectAttack,
  resolveShieldBreakHit,
  resolveWrongAttack,
  SYNC_MATRIX_DAMAGE_BONUS_PER_LEVEL,
  SyncMatrixState,
  toggleStrikeMode,
  WrongResolution,
} from '../lib/combatLogic';
import { getPatrolBaseHpForTier } from '../lib/dungeonLogic';
import { hasEquippedChip, recordSectorMastery } from '../lib/loadoutChips';
import { RECON_BUFF_RUN_TOKENS, removeRunBuff } from '../lib/signalSweepLogic';
import {
  assembleSubmittedAnswer,
  getActiveChoices,
  getActiveMultiSelectOptions,
  getCurrentStep,
  getExpectedAnswer,
  getRequireSimplified,
  inferInputType,
} from '../lib/inputUtils';
import { validateAnswer } from '../lib/answerValidator';
import { recordProblemTelemetry } from '../lib/storage';
import { Zap } from 'lucide-react';
import { CombatArenaPanel } from './combat/CombatArenaPanel';
import { CombatIntroOverlay } from './combat/CombatIntroOverlay';
import { CombatSystemMenuModal } from './combat/CombatSystemMenuModal';
import { CombatTopHud } from './combat/CombatTopHud';
import { ProblemInputRouter } from './inputs/ProblemInputRouter';
import { ProblemPromptCard } from './ProblemPromptCard';
import { OnboardingCallout } from './OnboardingCallout';
import { useCombatInput } from '../hooks/useCombatInput';
import { useSafeTimeout } from '../hooks/useSafeTimeout';

interface Props {
  stats: PlayerStats;
  enemy: Enemy;
  tier: number;
  floor: number;
  slotId?: number | null;
  onWin: (knowledgeGained: number, meta?: { shieldBreaks?: number }) => void;
  onLose: () => void;
  onUpdateStats: (newStats: PlayerStats) => void;
  seenCallouts?: OnboardingCalloutId[];
  onDismissCallout?: (id: OnboardingCalloutId) => void;
}

interface PendingParryState {
  parryProblem: MathProblem;
  originalMode: CombatMode;
  originalProblem: MathProblem;
  wrongRes: WrongResolution;
  rawDamage: number;
}

function getProblemTypeForMode(combatMode: CombatMode): ProblemType {
  if (combatMode === 'ATTACK') return 'ATTACK';
  if (combatMode === 'SHIELD_BREAK') return 'SHIELD_BREAK';
  return 'MEDITATION';
}

export const Combat: React.FC<Props> = ({
  stats,
  enemy,
  tier,
  floor,
  slotId,
  onWin,
  onLose,
  onUpdateStats,
  seenCallouts,
  onDismissCallout,
}) => {
  const isApex = isApexEnemy(enemy);
  const isEcho = isEchoEnemy(enemy);
  const effectiveTier = getEffectiveEnemyTier(enemy, tier);
  const isBossIntro = isApex || floor % 5 === 0;
  const patrolBaseHp = getPatrolBaseHpForTier(tier);
  const atkUpStacks = getAtkUpStacks(stats.runBuffs);
  const hasReconShield = stats.runBuffs.includes(RECON_BUFF_RUN_TOKENS.FREE_SHIELD);
  const hasReconShard = stats.runBuffs.includes(RECON_BUFF_RUN_TOKENS.SHARD_BONUS_15);
  const hasOverclock = hasEquippedChip(stats.equippedChips, 'OVERCLOCK_CHIP');
  const hasPatternLens = hasEquippedChip(stats.equippedChips, 'PATTERN_LENS');
  const hasSyncMatrix = hasEquippedChip(stats.equippedChips, 'SYNC_MATRIX');
  const hasStructuralSight = hasEquippedChip(stats.equippedChips, 'STRUCTURAL_SIGHT');
  const hasNeuralDampener = hasEquippedChip(stats.equippedChips, 'NEURAL_DAMPENER');
  const directStrikeBonusPercent = hasOverclock ? 100 : 50;
  const initialShieldLayers = getInitialEnemyShieldLayers(enemy);
  const maxShieldLayers = enemy.maxShieldLayers ?? initialShieldLayers;
  const initialMode: CombatMode = initialShieldLayers > 0 ? 'SHIELD_BREAK' : 'ATTACK';

  const [currentEnemyHp, setCurrentEnemyHp] = useState(enemy.hp);
  const [shieldLayers, setShieldLayers] = useState<number>(initialShieldLayers);
  const [isVulnerable, setIsVulnerable] = useState<boolean>(false);
  const [focusScanUsed, setFocusScanUsed] = useState<boolean>(false);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [mode, setMode] = useState<CombatMode>(initialMode);
  const [problem, setProblem] = useState<MathProblem>(() =>
    initialMode === 'ATTACK'
      ? generateProblem(effectiveTier, 'ATTACK', enemy.variant)
      : generateProblem(effectiveTier, getProblemTypeForMode(initialMode), enemy.variant, {
          conceptSchedule: stats.conceptSchedule,
          conceptStepCounter: stats.conceptStepCounter,
        })
  );
  const [turn, setTurn] = useState<CombatTurnState>(() =>
    createCombatTurnState({
      problem,
      mode: initialMode,
      isApex,
      runBuffs: stats.runBuffs,
    })
  );
  const [syncState, setSyncState] = useState<SyncMatrixState>(INITIAL_SYNC_MATRIX_STATE);
  const bestSyncShardBonusRef = useRef<number>(0);
  const shieldBreaksRef = useRef<number>(0);
  const statsRef = useRef<PlayerStats>(stats);
  statsRef.current = stats;
  const commitStats = (nextStats: PlayerStats) => {
    statsRef.current = nextStats;
    onUpdateStats(nextStats);
  };
  const [pendingParry, setPendingParry] = useState<PendingParryState | null>(null);
  const [hintShieldActive, setHintShieldActive] = useState(false);
  const effectiveShieldActive = hintShieldActive || hasReconShield;
  const [activeClue, setActiveClue] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isIntro, setIsIntro] = useState(true);
  const [isAttacking, setIsAttacking] = useState<'PLAYER' | 'ENEMY' | null>(null);
  const [showSystemMenu, setShowSystemMenu] = useState(false);

  const { scheduleTimeout, clearAllTimeouts } = useSafeTimeout();
  const totalHints = getTotalHints(stats);
  const problemStartTimeRef = useRef<number>(Date.now());
  const hadWrongAttemptRef = useRef<boolean>(false);

  // Encounter-scoped anti-repeat tracking for conceptual checks (Shield Break, Focus Scan, Meditation)
  const seenConceptQuestionsRef = useRef<Set<string>>(
    new Set(initialMode !== 'ATTACK' ? [problem.question] : [])
  );
  const seenConceptTemplateIdsRef = useRef<Set<string>>(
    new Set(initialMode !== 'ATTACK' && problem.templateId ? [problem.templateId] : [])
  );
  const lastConceptArchetypeRef = useRef<ConceptualArchetype | null>(
    initialMode !== 'ATTACK' ? (problem.archetype ?? null) : null
  );
  const lastConceptTemplateIdRef = useRef<string | null>(
    initialMode !== 'ATTACK' ? (problem.templateId ?? null) : null
  );

  const generateCombatProblem = (nextMode: CombatMode): MathProblem => {
    const problemType = getProblemTypeForMode(nextMode);
    if (problemType === 'ATTACK') {
      return generateProblem(effectiveTier, 'ATTACK', enemy.variant);
    }

    const latestStats = statsRef.current;
    const excludeTemplateIds =
      seenConceptTemplateIdsRef.current.size > 0
        ? seenConceptTemplateIdsRef.current
        : lastConceptTemplateIdRef.current
          ? new Set([lastConceptTemplateIdRef.current])
          : undefined;
    const conceptualOptions: ConceptualGenerationOptions = {
      conceptSchedule: latestStats.conceptSchedule,
      conceptStepCounter: latestStats.conceptStepCounter,
      excludeQuestions:
        seenConceptQuestionsRef.current.size > 0 ? seenConceptQuestionsRef.current : undefined,
      excludeArchetypes: lastConceptArchetypeRef.current
        ? new Set([lastConceptArchetypeRef.current])
        : undefined,
      excludeTemplateIds,
    };

    const nextProblem = generateProblem(
      effectiveTier,
      problemType,
      enemy.variant,
      conceptualOptions
    );
    seenConceptQuestionsRef.current.add(nextProblem.question);
    if (nextProblem.templateId) {
      seenConceptTemplateIdsRef.current.add(nextProblem.templateId);
    }
    lastConceptArchetypeRef.current = nextProblem.archetype ?? null;
    lastConceptTemplateIdRef.current = nextProblem.templateId ?? null;
    return nextProblem;
  };

  const withConceptOutcome = (
    nextStats: PlayerStats,
    activeMode: CombatMode,
    activeProblem: MathProblem,
    correct: boolean
  ): PlayerStats => {
    if (activeMode === 'ATTACK' || !activeProblem.archetype) {
      return nextStats;
    }
    const updated = applyConceptOutcomeToStats(nextStats, {
      tier: effectiveTier,
      archetype: activeProblem.archetype,
      correct,
    });
    if (!correct) {
      return updated;
    }
    return {
      ...updated,
      sectorMastery: recordSectorMastery(updated.sectorMastery, effectiveTier, 'CONCEPTUAL'),
    };
  };

  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [fractionInput, setFractionInput] = useState({ num: '', den: '' });
  const [fractionFocus, setFractionFocus] = useState<'num' | 'den'>('num');

  const resetInputs = () => {
    setInput('');
    setSelectedOptions([]);
    setFractionInput({ num: '', den: '' });
    setFractionFocus('num');
  };

  const skipIntro = () => {
    if (!isIntro) return;
    clearAllTimeouts();
    setIsIntro(false);
    problemStartTimeRef.current = Date.now();
    hadWrongAttemptRef.current = false;
  };

  useEffect(() => {
    const introDelayMs = isBossIntro ? APEX_INTRO_MS : PATROL_INTRO_MS;
    scheduleTimeout(() => {
      setIsIntro(false);
      problemStartTimeRef.current = Date.now();
      hadWrongAttemptRef.current = false;
    }, introDelayMs);
  }, [scheduleTimeout, isBossIntro]);

  const emitProblemTelemetry = (
    firstTryCorrect: boolean,
    activeMode: CombatMode,
    activeProblem: MathProblem
  ) => {
    const solveMs = Math.max(0, Date.now() - problemStartTimeRef.current);
    recordProblemTelemetry({
      tierVariant: activeMode === 'ATTACK' ? `${effectiveTier}-${enemy.variant}` : undefined,
      archetype:
        activeMode !== 'ATTACK'
          ? (activeProblem.archetype ?? activeMode)
          : undefined,
      solveMs,
      firstTryCorrect,
    });
  };

  const displayProblem = pendingParry ? pendingParry.parryProblem : problem;
  const displayStrikeMode = pendingParry ? 'DIRECT' : turn.strikeMode;
  const displayStepIndex = pendingParry
    ? null
    : turn.strikeMode === 'COMBO'
      ? turn.stepIndex
      : null;
  const currentStep = getCurrentStep(displayProblem, displayStepIndex);
  const expectedAnswer = getExpectedAnswer(displayProblem, displayStepIndex);
  const currentInputType = inferInputType(displayProblem, currentStep);
  const activeChoices = getActiveChoices(displayProblem, currentStep);
  const activeMultiSelectOptions = getActiveMultiSelectOptions(displayProblem, currentStep);
  const requireSimplified = getRequireSimplified(displayProblem, currentStep);
  const directStrikeAvailable = !pendingParry && canToggleDirectStrike({ problem, mode, turn });
  const focusScanAvailable = !pendingParry && canUseFocusScan({ focusScanUsed, mode, shieldLayers });
  const includeInclusiveRelationship =
    expectedAnswer === '≤' ||
    expectedAnswer === '≥' ||
    displayProblem.question.includes('≤') ||
    displayProblem.question.includes('≥');

  const diverLabel = `Diver 0${slotId ?? 1}`;
  const enemyDisplayName = formatEnemyName(effectiveTier, enemy.variant, isApex);

  const scheduleNextProblem = (
    nextMode: CombatMode,
    delayMs: number,
    runBuffs: string[],
    clearPhaseBanner = false
  ) => {
    scheduleTimeout(() => {
      const nextProblem = generateCombatProblem(nextMode);
      setMode(nextMode);
      setFeedback('IDLE');
      setFeedbackMessage(null);
      setIsAttacking(null);
      setActiveClue(null);
      if (clearPhaseBanner) {
        setPhaseBanner(null);
      }
      setProblem(nextProblem);
      setTurn(
        createCombatTurnState({
          problem: nextProblem,
          mode: nextMode,
          isApex,
          runBuffs,
        })
      );
      resetInputs();
      problemStartTimeRef.current = Date.now();
      hadWrongAttemptRef.current = false;
    }, delayMs);
  };

  const handleToggleOption = (option: string) => {
    setSelectedOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const handleToggleDirectStrike = () => {
    if (feedback !== 'IDLE' || isIntro || !directStrikeAvailable) return;
    setTurn((prev) => toggleStrikeMode(problem, mode, prev));
    setActiveClue(null);
    resetInputs();
  };

  const handleSubmit = (overrideInput?: string) => {
    if (feedback !== 'IDLE' || isIntro) return;

    const valueToSubmit = assembleSubmittedAnswer({
      currentInputType,
      input,
      overrideInput,
      slotInput: fractionInput,
      selectedOptions,
      isMultiSelect: Boolean(activeMultiSelectOptions),
      formatMultiSelect: formatMultiSelectAnswer,
    });
    if (!valueToSubmit) {
      return;
    }

    const isCorrect = validateAnswer(valueToSubmit, expectedAnswer, {
      inputType: currentInputType,
      requireSimplified,
      isMultiSelect: Boolean(activeMultiSelectOptions),
      isChoice: Boolean(activeChoices),
    });

    if (pendingParry) {
      const latestStats = statsRef.current;
      const activeParry = pendingParry;
      const finalDamage = calculateParryDamage(activeParry.rawDamage, isCorrect);
      const newPlayerHp = Math.max(0, latestStats.hp - finalDamage);
      const isDefeat = newPlayerHp <= 0;

      emitProblemTelemetry(isCorrect, 'SHIELD_BREAK', activeParry.parryProblem);
      if (isCorrect) {
        setSyncState((prev) => advanceSyncOnConceptual(prev, latestStats.equippedChips));
      }

      commitStats(
        withConceptOutcome(
          {
            ...latestStats,
            hp: newPlayerHp,
          },
          'SHIELD_BREAK',
          activeParry.parryProblem,
          isCorrect
        )
      );

      setTurn(activeParry.wrongRes.nextTurn);
      setPendingParry(null);
      setFeedback(isCorrect ? 'CORRECT' : 'WRONG');
      setIsAttacking(isCorrect ? null : 'ENEMY');

      const originalExpectedAnswer = getExpectedAnswer(
        activeParry.originalProblem,
        turn.strikeMode === 'COMBO' ? turn.stepIndex : null
      );
      const parryPrefix = isCorrect
        ? `Counter-Hack Parry! Damage halved: -${finalDamage} HP`
        : `Parry Failed: -${finalDamage} HP`;
      const parrySuffix = activeParry.wrongRes.fellBackToCombo
        ? ' · Falling back to Combo Step 1'
        : activeParry.wrongRes.revealAnswer
          ? turn.strikeMode === 'COMBO'
            ? ` · Step Answer: ${originalExpectedAnswer}`
            : ` · Answer: ${originalExpectedAnswer}`
          : activeParry.wrongRes.keepSameProblem
            ? ' · Retry Step'
            : '';
      setFeedbackMessage(`${parryPrefix}${parrySuffix}`);

      if (isDefeat) {
        emitProblemTelemetry(false, activeParry.originalMode, activeParry.originalProblem);
        scheduleTimeout(onLose, activeParry.wrongRes.delayMs);
        return;
      }

      if (activeParry.wrongRes.keepSameProblem) {
        scheduleTimeout(() => {
          setFeedback('IDLE');
          setFeedbackMessage(null);
          setIsAttacking(null);
          if (activeParry.wrongRes.fellBackToCombo) {
            setActiveClue(null);
          }
          resetInputs();
        }, activeParry.wrongRes.delayMs);
        return;
      }

      emitProblemTelemetry(false, activeParry.originalMode, activeParry.originalProblem);
      const nextModeAfterMiss: CombatMode =
        activeParry.originalMode === 'FOCUS_SCAN'
          ? shieldLayers > 0
            ? 'SHIELD_BREAK'
            : 'ATTACK'
          : activeParry.originalMode;
      scheduleNextProblem(nextModeAfterMiss, activeParry.wrongRes.delayMs, stats.runBuffs);
      return;
    }

    if (isCorrect) {
      setFeedback('CORRECT');

      if (mode === 'ATTACK') {
        setIsAttacking('PLAYER');
        const syncConsume = consumeSyncOnProcedural(syncState, stats.equippedChips);
        setSyncState(syncConsume.nextState);
        if (syncConsume.shardBonus > bestSyncShardBonusRef.current) {
          bestSyncShardBonusRef.current = syncConsume.shardBonus;
        }

        const res = resolveCorrectAttack({
          problem,
          turn,
          currentEnemyHp,
          patrolBaseHp,
          neuralScars: stats.neuralScars,
          isApex,
          runBuffs: stats.runBuffs,
          isVulnerable,
          equippedChips: stats.equippedChips,
          syncDamageMultiplier: syncConsume.damageMultiplier,
        });

        setCurrentEnemyHp(res.newEnemyHp);
        setTurn(res.nextTurn);
        const syncSuffix = syncConsume.triggered
          ? ` · SYNC ×${syncConsume.damageMultiplier}`
          : '';
        setFeedbackMessage(
          res.skippedFinalStepWithOverclock
            ? `Overclock Surge: -${res.damage} INT · Apex Step Skipped${syncSuffix}`
            : res.nextTurn.directStrikeUsedOnKill
              ? `Direct Strike Kill: -${res.damage} INT (+${directStrikeBonusPercent}% Shards)${syncSuffix}`
              : res.nextTurn.comboStreak >= 2
                ? `${res.nextTurn.comboStreak}× Combo Hit: -${res.damage} INT${syncSuffix}`
                : isVulnerable
                  ? `2× Vulnerable Hit: -${res.damage} INT${syncSuffix}`
                  : `Critical Hit: -${res.damage} INT${syncSuffix}`
        );

        const latestStats = statsRef.current;
        const completedProblem = res.isVictory || !res.advanceToNextStep;
        commitStats({
          ...latestStats,
          fp: Math.min(latestStats.maxFp, latestStats.fp + res.fpGain),
          sectorMastery: completedProblem
            ? recordSectorMastery(latestStats.sectorMastery, effectiveTier, 'PROCEDURAL')
            : latestStats.sectorMastery,
        });

        if (res.isVictory) {
          emitProblemTelemetry(!hadWrongAttemptRef.current, 'ATTACK', problem);
          const victorySyncBonus = Math.max(
            bestSyncShardBonusRef.current,
            syncConsume.shardBonus
          );
          scheduleTimeout(() => {
            onWin(
              calculateCombatReward({
                tier,
                directStrikeBonus: res.nextTurn.directStrikeUsedOnKill,
                runBuffs: stats.runBuffs,
                isApex,
                isEcho,
                equippedChips: stats.equippedChips,
                syncShardBonus: victorySyncBonus,
              }),
              { shieldBreaks: shieldBreaksRef.current }
            );
          }, res.delayMs);
          return;
        }

        if (res.advanceToNextStep) {
          scheduleTimeout(() => {
            setFeedback('IDLE');
            setFeedbackMessage(null);
            setIsAttacking(null);
            setActiveClue(null);
            resetInputs();
          }, res.delayMs);
          return;
        }

        emitProblemTelemetry(!hadWrongAttemptRef.current, 'ATTACK', problem);
        scheduleNextProblem('ATTACK', res.delayMs, stats.runBuffs);
        return;
      }

      if (mode === 'SHIELD_BREAK') {
        setIsAttacking('PLAYER');
        emitProblemTelemetry(!hadWrongAttemptRef.current, 'SHIELD_BREAK', problem);
        const res = resolveShieldBreakHit({
          shieldLayers,
          neuralScars: stats.neuralScars,
          equippedChips: stats.equippedChips,
          patrolBaseHp,
        });
        setShieldLayers(res.newShieldLayers);
        setSyncState((prev) => advanceSyncOnConceptual(prev, stats.equippedChips));
        if (res.bonusEnemyDamage > 0) {
          setCurrentEnemyHp((prevHp) => Math.max(1, prevHp - res.bonusEnemyDamage));
        }
        const latestStats = statsRef.current;
        const lensDamageTag = res.bonusEnemyDamage > 0 ? ` · -${res.bonusEnemyDamage} INT` : '';
        commitStats(
          withConceptOutcome(
            {
              ...latestStats,
              fp: Math.min(latestStats.maxFp, latestStats.fp + res.fpGain),
            },
            'SHIELD_BREAK',
            problem,
            true
          )
        );

        if (res.shieldBroken) {
          shieldBreaksRef.current += 1;
          setIsVulnerable(true);
          setPhaseBanner('SHIELD BROKEN — 2× VULNERABLE');
          setFeedbackMessage(
            `Logic Shield Shattered! +${res.fpGain} FP${lensDamageTag} · 2× Vulnerable`
          );
          scheduleNextProblem('ATTACK', 1200, stats.runBuffs, true);
        } else {
          setFeedbackMessage(
            `Logic Shield Cracked (${res.newShieldLayers}/${maxShieldLayers}) · +${res.fpGain} FP${lensDamageTag}`
          );
          scheduleNextProblem('SHIELD_BREAK', PROBLEM_ADVANCE_MS, stats.runBuffs);
        }
        return;
      }

      if (mode === 'FOCUS_SCAN') {
        const latestStats = statsRef.current;
        emitProblemTelemetry(!hadWrongAttemptRef.current, 'FOCUS_SCAN', problem);
        const res = applyFocusScanSuccess(latestStats, shieldLayers, patrolBaseHp);
        setSyncState((prev) => advanceSyncOnConceptual(prev, latestStats.equippedChips));
        if (res.bonusEnemyDamage > 0) {
          setCurrentEnemyHp((prevHp) => Math.max(1, prevHp - res.bonusEnemyDamage));
        }
        const lensDamageTag = res.bonusEnemyDamage > 0 ? ` · -${res.bonusEnemyDamage} INT` : '';
        commitStats(withConceptOutcome(res.nextStats, 'FOCUS_SCAN', problem, true));
        setShieldLayers(res.newShieldLayers);

        if (res.shieldBroken) {
          shieldBreaksRef.current += 1;
          setIsVulnerable(true);
          setPhaseBanner('SHIELD BROKEN — 2× VULNERABLE');
          setFeedbackMessage(
            `Focus Scan Shattered Shield! +${res.fpGain} FP${lensDamageTag} · 2× Vulnerable`
          );
          scheduleNextProblem('ATTACK', 1200, res.nextStats.runBuffs, true);
        } else {
          setFeedbackMessage(
            shieldLayers > 0
              ? `Focus Scan: +${res.fpGain} FP · Shield Cracked${lensDamageTag}`
              : `Focus Scan Complete: +${res.fpGain} FP`
          );
          const nextMode: CombatMode = res.newShieldLayers > 0 ? 'SHIELD_BREAK' : 'ATTACK';
          scheduleNextProblem(nextMode, PROBLEM_ADVANCE_MS, res.nextStats.runBuffs);
        }
        return;
      }

      const latestStats = statsRef.current;
      emitProblemTelemetry(!hadWrongAttemptRef.current, 'MEDITATION', problem);
      setSyncState((prev) => advanceSyncOnConceptual(prev, latestStats.equippedChips));
      const healAmount = getMeditationHealAmount(latestStats.maxHp);
      commitStats(withConceptOutcome(applyMeditationRecovery(latestStats), 'MEDITATION', problem, true));
      setFeedbackMessage(`Emergency Heal Complete: +${healAmount} HP`);
      const nextModeAfterHeal: CombatMode = shieldLayers > 0 ? 'SHIELD_BREAK' : 'ATTACK';
      scheduleNextProblem(nextModeAfterHeal, PROBLEM_ADVANCE_MS, latestStats.runBuffs);
      return;
    }

    hadWrongAttemptRef.current = true;

    const latestStats = statsRef.current;
    const res = resolveWrongAttack({
      problem,
      mode,
      turn,
      tier,
      isApex,
      currentPlayerHp: latestStats.hp,
      shieldActive: effectiveShieldActive,
    });

    const canParry = hasPatternLens && !effectiveShieldActive && !pendingParry && res.damage > 0;
    if (canParry) {
      if (mode !== 'ATTACK') {
        commitStats(withConceptOutcome(latestStats, mode, problem, false));
      }
      const parryProblem = generateCombatProblem('SHIELD_BREAK');
      setPendingParry({
        parryProblem,
        originalMode: mode,
        originalProblem: problem,
        wrongRes: res,
        rawDamage: res.damage,
      });
      setFeedback('IDLE');
      setIsAttacking(null);
      setFeedbackMessage('COUNTER-HACK PARRY! Solve to halve incoming damage.');
      resetInputs();
      problemStartTimeRef.current = Date.now();
      return;
    }

    setFeedback('WRONG');
    setIsAttacking('ENEMY');

    let nextRunBuffs = latestStats.runBuffs;
    if (res.shieldAbsorbed) {
      if (hintShieldActive) {
        setHintShieldActive(false);
      } else if (hasReconShield) {
        nextRunBuffs = removeRunBuff(latestStats.runBuffs, RECON_BUFF_RUN_TOKENS.FREE_SHIELD);
      }
    }

    setTurn(res.nextTurn);
    commitStats(
      withConceptOutcome(
        {
          ...latestStats,
          hp: res.newPlayerHp,
          runBuffs: nextRunBuffs,
        },
        mode,
        problem,
        false
      )
    );

    const hitPrefix = res.shieldAbsorbed
      ? 'Shield Absorbed Counter-Hit (0 HP)'
      : `Counter Hit: -${res.damage} HP`;
    const hitSuffix = res.fellBackToCombo
      ? ' · Falling back to Combo Step 1'
      : res.revealAnswer
        ? turn.strikeMode === 'COMBO'
          ? ` · Step Answer: ${expectedAnswer}`
          : ` · Answer: ${expectedAnswer}`
        : res.keepSameProblem
          ? ' · Retry Step'
          : '';
    setFeedbackMessage(`${hitPrefix}${hitSuffix}`);

    if (res.isDefeat) {
      emitProblemTelemetry(false, mode, problem);
      scheduleTimeout(onLose, res.delayMs);
      return;
    }

    if (res.keepSameProblem) {
      scheduleTimeout(() => {
        setFeedback('IDLE');
        setFeedbackMessage(null);
        setIsAttacking(null);
        if (res.fellBackToCombo) {
          setActiveClue(null);
        }
        resetInputs();
      }, res.delayMs);
      return;
    }

    emitProblemTelemetry(false, mode, problem);
    const nextModeAfterMiss: CombatMode =
      mode === 'FOCUS_SCAN'
        ? shieldLayers > 0
          ? 'SHIELD_BREAK'
          : 'ATTACK'
        : mode;
    scheduleNextProblem(nextModeAfterMiss, res.delayMs, nextRunBuffs);
  };

  const handleFocusScanClick = () => {
    if (pendingParry || !focusScanAvailable || feedback !== 'IDLE' || isIntro) return;
    clearAllTimeouts();
    const nextProblem = generateCombatProblem('FOCUS_SCAN');
    setFocusScanUsed(true);
    setMode('FOCUS_SCAN');
    setProblem(nextProblem);
    setTurn(
      createCombatTurnState({
        problem: nextProblem,
        mode: 'FOCUS_SCAN',
        isApex,
        runBuffs: stats.runBuffs,
      })
    );
    setActiveClue(null);
    setFeedback('IDLE');
    setFeedbackMessage(null);
    problemStartTimeRef.current = Date.now();
    hadWrongAttemptRef.current = false;
    resetInputs();
  };

  const handleMeditationClick = () => {
    if (
      !pendingParry &&
      stats.fp >= MEDITATION_FP_COST &&
      mode !== 'MEDITATION' &&
      feedback === 'IDLE' &&
      !isIntro
    ) {
      clearAllTimeouts();
      const nextProblem = generateCombatProblem('MEDITATION');
      setMode('MEDITATION');
      setProblem(nextProblem);
      setTurn(
        createCombatTurnState({
          problem: nextProblem,
          mode: 'MEDITATION',
          isApex,
          runBuffs: stats.runBuffs,
        })
      );
      setActiveClue(null);
      setFeedback('IDLE');
      setFeedbackMessage(null);
      problemStartTimeRef.current = Date.now();
      hadWrongAttemptRef.current = false;
      resetInputs();
    }
  };

  const handleHintClick = () => {
    if (pendingParry || totalHints <= 0 || mode !== 'ATTACK' || feedback !== 'IDLE' || isIntro) {
      return;
    }

    const latestStats = statsRef.current;
    const hintResult = applyTacticalHint({
      stats: latestStats,
      problem,
      turn,
      currentEnemyHp,
      patrolBaseHp,
      isApex,
      shieldActive: effectiveShieldActive,
      isVulnerable,
    });

    const statsAfterHint = hintResult.nextStats;
    setHintShieldActive(hintResult.nextShieldActive);
    if (hintResult.clueText) {
      setActiveClue(hintResult.clueText);
    }

    if (hintResult.autoCompletedStep && hintResult.attackResolution) {
      const res = hintResult.attackResolution;
      setFeedback('CORRECT');
      setIsAttacking('PLAYER');
      setCurrentEnemyHp(res.newEnemyHp);
      setTurn(res.nextTurn);
      setFeedbackMessage(
        res.skippedFinalStepWithOverclock
          ? `Tactical Breach + Overclock Skip: -${res.damage} INT · Shield Armed`
          : `Tactical Breach: -${res.damage} INT · Shield Armed`
      );

      const completedProblem = res.isVictory || !res.advanceToNextStep;
      commitStats({
        ...statsAfterHint,
        fp: Math.min(statsAfterHint.maxFp, statsAfterHint.fp + res.fpGain),
        sectorMastery: completedProblem
          ? recordSectorMastery(statsAfterHint.sectorMastery, effectiveTier, 'PROCEDURAL')
          : statsAfterHint.sectorMastery,
      });

      if (res.isVictory) {
        emitProblemTelemetry(!hadWrongAttemptRef.current, 'ATTACK', problem);
        scheduleTimeout(() => {
          onWin(
            calculateCombatReward({
              tier,
              directStrikeBonus: res.nextTurn.directStrikeUsedOnKill,
              runBuffs: statsAfterHint.runBuffs,
              isApex,
              isEcho,
              equippedChips: statsAfterHint.equippedChips,
              syncShardBonus: bestSyncShardBonusRef.current,
            }),
            { shieldBreaks: shieldBreaksRef.current }
          );
        }, res.delayMs);
        return;
      }

      if (res.advanceToNextStep) {
        scheduleTimeout(() => {
          setFeedback('IDLE');
          setFeedbackMessage(null);
          setIsAttacking(null);
          setActiveClue(null);
          resetInputs();
        }, res.delayMs);
        return;
      }

      emitProblemTelemetry(!hadWrongAttemptRef.current, 'ATTACK', problem);
      scheduleNextProblem('ATTACK', res.delayMs, statsAfterHint.runBuffs);
      return;
    }

    commitStats(statsAfterHint);
    setFeedbackMessage('Tactical Shield Armed · Next Counter-Hit Blocked');
  };

  useCombatInput({
    showSystemMenu,
    setShowSystemMenu,
    feedback,
    isIntro,
    onSkipIntro: skipIntro,
    onToggleDirectStrike: directStrikeAvailable ? handleToggleDirectStrike : undefined,
    onTacticalHint: handleHintClick,
    onFocusScan: handleFocusScanClick,
    onMeditation: handleMeditationClick,
    activeChoices,
    activeMultiSelectOptions,
    onToggleOption: handleToggleOption,
    currentInputType,
    includeInclusiveRelationship,
    setInput,
    handleSubmit,
    fractionInput,
    setFractionInput,
    fractionFocus,
    setFractionFocus,
  });

  const actionBarProps = {
    onHintClick: handleHintClick,
    onFocusScanClick: handleFocusScanClick,
    onMeditationClick: handleMeditationClick,
    totalHints,
    hintDisabled:
      Boolean(pendingParry) || totalHints <= 0 || mode !== 'ATTACK' || feedback !== 'IDLE' || isIntro,
    focusScanDisabled: Boolean(pendingParry) || !focusScanAvailable || feedback !== 'IDLE' || isIntro,
    focusScanUsed,
    meditationDisabled:
      Boolean(pendingParry) ||
      stats.fp < MEDITATION_FP_COST ||
      mode === 'MEDITATION' ||
      feedback !== 'IDLE' ||
      isIntro,
    shieldActive: effectiveShieldActive,
  };

  const modeLabel = pendingParry
    ? 'Counter-Hack Parry'
    : mode === 'SHIELD_BREAK'
      ? 'Logic Shield Breach'
      : mode === 'FOCUS_SCAN'
        ? 'Focus Scan'
        : mode === 'MEDITATION'
          ? 'Emergency Heal'
          : 'Cipher Attack';
  const promptAccent: 'cyan' | 'purple' =
    pendingParry || mode === 'SHIELD_BREAK' || mode === 'FOCUS_SCAN' ? 'purple' : 'cyan';

  const autoStructuralClue =
    !pendingParry &&
    hasStructuralSight &&
    mode === 'ATTACK' &&
    turn.strikeMode === 'COMBO' &&
    turn.stepIndex === 0
      ? (problem.steps?.[0]?.clue ?? null)
      : null;
  const displayedClue = pendingParry ? null : (activeClue ?? autoStructuralClue);
  const syncMultiplierDisplay =
    hasSyncMatrix && syncState.armed && syncState.chainLevel > 0
      ? Number((1 + syncState.chainLevel * SYNC_MATRIX_DAMAGE_BONUS_PER_LEVEL).toFixed(2))
      : null;

  return (
    <div className="flex flex-col h-full bg-gb-0 text-gb-3 scanlines overflow-hidden terminal-text">
      <CombatIntroOverlay
        isIntro={isIntro}
        isBossIntro={isBossIntro}
        isEcho={isEcho}
        enemyDisplayName={enemyDisplayName}
        effectiveTier={effectiveTier}
        tier={tier}
        floor={floor}
        onSkipIntro={skipIntro}
      />

      <CombatTopHud
        diverLabel={diverLabel}
        tier={tier}
        floor={floor}
        isEcho={isEcho}
        effectiveTier={effectiveTier}
        enemyDisplayName={enemyDisplayName}
        onOpenSystemMenu={() => setShowSystemMenu(true)}
      />

      <CombatSystemMenuModal
        open={showSystemMenu}
        neuralScars={stats.neuralScars}
        equippedChips={stats.equippedChips}
        atkUpStacks={atkUpStacks}
        hasReconShard={hasReconShard}
        hasReconShield={hasReconShield}
        onClose={() => setShowSystemMenu(false)}
        onForceDisconnect={() => {
          clearAllTimeouts();
          onLose();
        }}
      />

      {/* Main Split Body (Desktop side-by-side / Mobile stacked without overflow) */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 wireframe-bg dither-heavy overflow-hidden">
        <CombatArenaPanel
          hp={stats.hp}
          maxHp={stats.maxHp}
          fp={stats.fp}
          maxFp={stats.maxFp}
          effectiveShieldActive={effectiveShieldActive}
          isAttacking={isAttacking}
          feedback={feedback}
          feedbackMessage={feedbackMessage}
          isIntro={isIntro}
          isBossIntro={isBossIntro}
          isApex={isApex}
          mode={mode}
          tier={tier}
          floor={floor}
          shieldLayers={shieldLayers}
          maxShieldLayers={maxShieldLayers}
          currentEnemyHp={currentEnemyHp}
          enemyMaxHp={enemy.maxHp}
          enemyDisplayName={enemyDisplayName}
          phaseBanner={phaseBanner}
        />

        {/* Right / Bottom: Problem & Input Terminal */}
        <div className="lg:col-span-6 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 lg:p-6 bg-gb-1 border-t-2 lg:border-t-0 border-gb-3 dither flex flex-col justify-start lg:justify-center">
          <div className="w-full max-w-md mx-auto flex flex-col gap-1.5 lg:gap-3">
            {mode === 'SHIELD_BREAK' && !isIntro && !pendingParry && (
              <OnboardingCallout
                calloutId="LOGIC_SHIELD"
                seenCallouts={seenCallouts ?? stats.seenOnboardingCallouts}
                onDismiss={onDismissCallout}
                accent="cyan"
              />
            )}
            {syncMultiplierDisplay !== null && (
              <div className="flex justify-end">
                <span
                  role="status"
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-purple-400 bg-purple-400/15 text-purple-200 text-[11px] font-black uppercase tracking-wider tabular-nums"
                >
                  <Zap className="w-3 h-3 text-purple-300" />
                  SYNC ×{syncMultiplierDisplay}
                </span>
              </div>
            )}

            <ProblemPromptCard
              problem={displayProblem}
              modeLabel={modeLabel}
              strikeMode={displayStrikeMode}
              stepIndex={displayStepIndex}
              effectiveStepCount={pendingParry ? 0 : turn.effectiveStepCount}
              comboStreak={pendingParry ? 0 : turn.comboStreak}
              solvedBreadcrumbs={pendingParry ? [] : turn.solvedBreadcrumbs}
              activeClue={displayedClue}
              isBlurred={stats.neuralScars.includes('THE_BLUR')}
              blurSoftened={hasNeuralDampener}
              directStrikeBonusPercent={directStrikeBonusPercent}
              feedback={feedback}
              accent={promptAccent}
            />

            {directStrikeAvailable && (
              <button
                type="button"
                disabled={feedback !== 'IDLE' || isIntro}
                onClick={handleToggleDirectStrike}
                aria-pressed={turn.strikeMode === 'DIRECT'}
                className={`w-full min-h-8 lg:min-h-10 px-2.5 py-1 lg:px-3 lg:py-1.5 border text-[11px] lg:text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 lg:gap-2 transition-colors disabled:opacity-40 ${
                  turn.strikeMode === 'DIRECT'
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200 hover:bg-amber-400/30'
                    : 'bg-gb-0 border-amber-400/60 text-amber-300 hover:bg-amber-400/15'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {turn.strikeMode === 'DIRECT'
                    ? `Direct Strike ARMED · 1-Shot · +${directStrikeBonusPercent}% Shards · Click for Combo`
                    : `Direct Strike · 1-Shot · +${directStrikeBonusPercent}% Shards`}
                </span>
                <kbd className="hidden sm:inline-block px-1 py-0.5 text-[10px] font-mono border border-current/40 opacity-80 leading-none">
                  ⇧D
                </kbd>
              </button>
            )}

            <ProblemInputRouter
              choices={activeChoices}
              multiSelectOptions={activeMultiSelectOptions}
              currentInputType={currentInputType}
              includeInclusiveRelationship={includeInclusiveRelationship}
              input={input}
              setInput={setInput}
              selectedOptions={selectedOptions}
              onToggleOption={handleToggleOption}
              fractionInput={fractionInput}
              setFractionInput={setFractionInput}
              fractionFocus={fractionFocus}
              setFractionFocus={setFractionFocus}
              onSubmit={handleSubmit}
              disabled={feedback !== 'IDLE' || isIntro}
              actionBarProps={actionBarProps}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../../data/scenarios.js';
import { selectInterruptionVariant } from '../../data/interruptions.js';
import {
  appendUniqueEvent,
  applyEnvironmentMutation,
  computePostInterruptionMetrics,
  computeTrialTimings,
  createContextCapsule,
  createInteractionEvent,
  detectEnvironmentChanges,
  EVENT_TYPES,
  getMonotonicMs,
  getNextRequiredTrial,
  hasDuplicateTrial,
  isResumptionStopEvent,
  isValidParticipantId,
  normalizeParticipantId,
  PROTOCOL_VERSION,
  RECORD_SCHEMA_VERSION,
  SESSION_STATUSES,
  SESSION_TYPES,
  TRIAL_STATES,
  transitionTrialState,
  triggerFileDownload,
  VALID_EVENT_TYPE_SET
} from '../../engine/index.js';
import {
  loadEvaluationSessions,
  readStoredJson,
  removeStoredKey,
  saveEvaluationSession,
  STORAGE_KEYS,
  STORAGE_SCHEMA_VERSION,
  validateDraftShape,
  writeStoredJson
} from '../../state/storage.js';
import { Button } from '../common/Button.jsx';
import { ExitSessionDialog } from '../common/ExitSessionDialog.jsx';
import { NoticeBanner } from '../common/NoticeBanner.jsx';
import { QuestionnaireForm } from '../evaluation/QuestionnaireForm.jsx';
import { InterruptionOverlay } from '../interruption/InterruptionOverlay.jsx';
import { ContextRecoveryPanel } from '../recovery/ContextRecoveryPanel.jsx';
import { TaskWorkspace } from '../task/TaskWorkspace.jsx';

const DEFAULT_MIN_INTERRUPTION_SEC = 10;
const REQUIRED_INITIAL_QUOTE = 200;
const VALID_TRIAL_STATE_SET = new Set(Object.values(TRIAL_STATES));

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * RC-003: Comprehensive validation of restored active-session payload
 * so malformed drafts (e.g., draftSnapshot.stepIndex = 99) never crash TaskWorkspace.
 */
function validateActiveSessionPayload(val) {
  if (!isPlainObject(val)) return { valid: false, reason: 'invalid_shape' };
  if (val.schemaVersion !== STORAGE_SCHEMA_VERSION) return { valid: false, reason: 'unsupported_schema' };
  if (val.protocolVersion !== PROTOCOL_VERSION) return { valid: false, reason: 'unsupported_protocol' };
  if (typeof val.trialId !== 'string' || !val.trialId.trim()) return { valid: false, reason: 'missing_trial_id' };
  if (val.mode !== 'A' && val.mode !== 'B') return { valid: false, reason: 'invalid_mode' };
  if (!SCENARIOS[val.scenarioId]) return { valid: false, reason: 'invalid_scenario' };
  if (!VALID_TRIAL_STATE_SET.has(val.state)) return { valid: false, reason: 'invalid_state' };
  if (!isPlainObject(val.liveEnv) || typeof val.liveEnv.unitCap !== 'number') {
    return { valid: false, reason: 'invalid_env' };
  }
  if (val.draftSnapshot !== null && val.draftSnapshot !== undefined) {
    const snap = val.draftSnapshot;
    const draftCheck = validateDraftShape(
      {
        schemaVersion: STORAGE_SCHEMA_VERSION,
        scenarioId: val.scenarioId,
        stepIndex: snap.stepIndex,
        values: snap.values || {},
        status: snap.status || 'in_progress'
      },
      val.scenarioId
    );
    if (!draftCheck.valid) return { valid: false, reason: `invalid_draft_${draftCheck.reason}` };
    if (
      snap.visitedMaxStep !== undefined &&
      (!Number.isInteger(snap.visitedMaxStep) || snap.visitedMaxStep < 0 || snap.visitedMaxStep > 3)
    ) {
      return { valid: false, reason: 'invalid_visited_step' };
    }
  }
  if (val.events !== undefined) {
    if (!Array.isArray(val.events)) return { valid: false, reason: 'invalid_events' };
    for (const evt of val.events) {
      if (!evt || typeof evt.eventId !== 'string' || !VALID_EVENT_TYPE_SET.has(evt.type)) {
        return { valid: false, reason: 'invalid_event' };
      }
    }
  }
  return { valid: true, reason: 'ok' };
}

function readActiveTrialCheck() {
  return readStoredJson(STORAGE_KEYS.ACTIVE_SESSION, null, validateActiveSessionPayload);
}

export function TrialRunner({
  minInterruptionSec = DEFAULT_MIN_INTERRUPTION_SEC,
  initialDemoMode = null,
  onClearDemo = null
}) {
  const initialReadRef = useRef(null);
  if (initialReadRef.current === null) {
    initialReadRef.current = readActiveTrialCheck();
  }

  const [corruptActivePayload, setCorruptActivePayload] = useState(() => {
    const r = initialReadRef.current;
    return !r.ok && r.reason !== 'empty' && r.reason !== 'unavailable' ? r.reason : null;
  });

  const [setupParticipantId, setSetupParticipantId] = useState(initialDemoMode ? 'DEMO1' : 'P01');
  const [setupSessionType, setSetupSessionType] = useState(SESSION_TYPES.DEMO);
  const [setupConsent, setSetupConsent] = useState(false);
  const [setupMode, setSetupMode] = useState(initialDemoMode === 'B' ? 'B' : 'A');
  const [setupScenarioId, setSetupScenarioId] = useState('S1');
  const [setupError, setSetupError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [cleanupWarning, setCleanupWarning] = useState(() => {
    const r = initialReadRef.current;
    if (r.ok && r.value) {
      const historyRes = loadEvaluationSessions();
      const history = Array.isArray(historyRes.value) ? historyRes.value : [];
      if (history.some((s) => s.sessionId === r.value.trialId)) {
        const cleaned = removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
        if (!cleaned.ok) {
          return 'A previously finalized active session could not be removed from browser storage. Clear site storage manually before starting another session.';
        }
      }
    }
    return '';
  });
  const [saveFailure, setSaveFailure] = useState(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [demoConflict, setDemoConflict] = useState(false);

  const [trial, setTrial] = useState(() => {
    const r = initialReadRef.current;
    if (!r.ok || !r.value) return null;
    const saved = r.value;
    // FINAL-04: Never reopen an already-finalized active session or duplicate its questionnaire
    const historyRes = loadEvaluationSessions();
    const history = Array.isArray(historyRes.value) ? historyRes.value : [];
    if (history.some((s) => s.sessionId === saved.trialId)) {
      return null;
    }
    const inFlight =
      saved.state === TRIAL_STATES.ACTIVE ||
      saved.state === TRIAL_STATES.INTERRUPTED ||
      saved.state === TRIAL_STATES.RETURNED;
    return inFlight
      ? {
          ...saved,
          timingInvalidated: true,
          reloadedNotice: true
        }
      : saved;
  });

  // RC-004: Trigger conflict on ANY active session mismatch when launching Quick Demo
  // (including Mode B Demo vs existing Mode A Demo), and never reopen after user chooses Resume/Cancel.
  const handledDemoIntentRef = useRef(null);
  useEffect(() => {
    if (!initialDemoMode) {
      handledDemoIntentRef.current = null;
      return;
    }
    if (handledDemoIntentRef.current === initialDemoMode) return;
    if (trial) {
      const modeMismatch = trial.mode !== initialDemoMode;
      const typeMismatch = !trial.isDemo;
      if (modeMismatch || typeMismatch) {
        handledDemoIntentRef.current = initialDemoMode;
        setDemoConflict(true);
      }
    } else {
      handledDemoIntentRef.current = initialDemoMode;
      setSetupSessionType(SESSION_TYPES.DEMO);
      setSetupParticipantId('DEMO1');
      setSetupMode(initialDemoMode === 'B' ? 'B' : 'A');
      setSetupConsent(false);
    }
  }, [initialDemoMode, trial]);

  const [focusRequest, setFocusRequest] = useState(null);
  const [anchoredFieldId, setAnchoredFieldId] = useState(null);
  const [showRecoveryPanel, setShowRecoveryPanel] = useState(() => {
    const r = initialReadRef.current;
    const saved = r.ok ? r.value : null;
    return Boolean(saved && saved.mode === 'B' && saved.state === TRIAL_STATES.RETURNED && !saved.recoveryDismissed);
  });

  const latestDraftRef = useRef(trial?.draftSnapshot || null);
  const lastFieldIdRef = useRef(trial?.lastFieldId || null);
  const interruptionTriggeredRef = useRef(Boolean(trial?.interruptionTriggered));
  const mutationAppliedRef = useRef(Boolean(trial?.mutationApplied));
  const timingsRef = useRef(
    trial?.timingInvalidated
      ? { timingInvalidated: true }
      : {
          startedMonoMs: getMonotonicMs(),
          interruptedMonoMs: null,
          resumedMonoMs: null,
          firstCorrectActionMonoMs: null,
          recoveryNavMonoMs: null,
          constraintCorrectedMonoMs: null,
          timingInvalidated: false
        }
  );

  const handleParticipantIdChange = (nextVal) => {
    setSetupParticipantId(nextVal);
    setSetupConsent(false);
    if (setupError) setSetupError('');
  };

  const handleSessionTypeChange = (nextType) => {
    setSetupSessionType(nextType);
    setSetupConsent(false);
    if (setupError) setSetupError('');
  };

  useEffect(() => {
    if (!trial) return;
    writeStoredJson(STORAGE_KEYS.ACTIVE_SESSION, {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      ...trial,
      draftSnapshot: latestDraftRef.current
    });
  }, [trial]);

  const recordEvent = useCallback((type, payload = {}) => {
    const evt = createInteractionEvent(type, payload);
    setTrial((prev) => {
      if (!prev) return prev;
      const nextEvents = appendUniqueEvent(prev.events, evt);
      const nextStateUpdate = { ...prev, events: nextEvents };

      if (prev.state === TRIAL_STATES.RETURNED && !timingsRef.current.timingInvalidated) {
        if (
          isResumptionStopEvent(evt, {
            impactedFieldIds: ['unitCost'],
            requiredFieldIds: ['totalEstimate', 'justification', 'policyAck']
          }) &&
          timingsRef.current.firstCorrectActionMonoMs === null
        ) {
          timingsRef.current.firstCorrectActionMonoMs = evt.monotonicMs;
        }
        if (
          evt.type === EVENT_TYPES.FIELD_COMMIT &&
          evt.fieldId === 'unitCost' &&
          evt.meta?.isValid === true &&
          evt.meta?.didChange === true &&
          timingsRef.current.constraintCorrectedMonoMs === null
        ) {
          timingsRef.current.constraintCorrectedMonoMs = evt.monotonicMs;
        }
      }

      if (evt.fieldId) {
        lastFieldIdRef.current = evt.fieldId;
        nextStateUpdate.lastFieldId = evt.fieldId;
      }

      return nextStateUpdate;
    });
    return evt;
  }, []);

  const existingSessions = loadEvaluationSessions().value || [];
  const sequenceInfo = getNextRequiredTrial(
    existingSessions,
    setupParticipantId,
    setupSessionType,
    PROTOCOL_VERSION
  );
  const isStrictOrder = setupSessionType !== SESSION_TYPES.DEMO;

  const activeMode = isStrictOrder && sequenceInfo.nextTrial ? sequenceInfo.nextTrial.mode : setupMode;
  const activeScenarioId =
    isStrictOrder && sequenceInfo.nextTrial ? sequenceInfo.nextTrial.scenarioId : setupScenarioId;

  const startTrial = () => {
    const pid = normalizeParticipantId(setupParticipantId);
    if (!isValidParticipantId(pid)) {
      setSetupError(
        'Enter a valid anonymous participant ID (2–16 letters, numbers, - or _). Do not use real names.'
      );
      return;
    }
    if (isStrictOrder && !setupConsent) {
      setSetupError('Participant informed consent must be confirmed before starting a pilot or formal session.');
      return;
    }
    if (isStrictOrder && sequenceInfo.allComplete) {
      setSetupError(
        `Participant ${pid} has already completed both required ${setupSessionType} trials for ${sequenceInfo.orderDef.label}.`
      );
      return;
    }

    const chosenMode = activeMode;
    const chosenScenarioId = activeScenarioId;
    const trialNumber = isStrictOrder ? sequenceInfo.nextTrial.trialNumber : 1;

    if (
      isStrictOrder &&
      hasDuplicateTrial(existingSessions, {
        participantId: pid,
        sessionType: setupSessionType,
        mode: chosenMode,
        scenarioId: chosenScenarioId,
        protocolVersion: PROTOCOL_VERSION
      })
    ) {
      setSetupError(
        `A non-abandoned ${setupSessionType} session already exists for ${pid} (Mode ${chosenMode}, ${chosenScenarioId}).`
      );
      return;
    }

    setSetupError('');
    setSavedNotice('');
    setCleanupWarning('');
    setSaveFailure(null);
    const scenario = SCENARIOS[chosenScenarioId];
    const trialId = `trial_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    interruptionTriggeredRef.current = false;
    mutationAppliedRef.current = false;
    latestDraftRef.current = null;
    lastFieldIdRef.current = null;
    timingsRef.current = {
      startedMonoMs: getMonotonicMs(),
      interruptedMonoMs: null,
      resumedMonoMs: null,
      firstCorrectActionMonoMs: null,
      recoveryNavMonoMs: null,
      constraintCorrectedMonoMs: null,
      timingInvalidated: false
    };

    const startEvt = createInteractionEvent(EVENT_TYPES.TRIAL_START, {
      stepIndex: 0,
      isUserInitiated: true
    });

    setShowRecoveryPanel(false);
    setFocusRequest(null);
    setAnchoredFieldId(null);
    setDemoConflict(false);
    const assignedVariant = selectInterruptionVariant(trialNumber);
    setTrial({
      trialId,
      participantId: pid,
      sessionType: setupSessionType,
      protocolVersion: PROTOCOL_VERSION,
      counterbalanceOrder: sequenceInfo.orderDef.order,
      trialNumber,
      consentGiven: isStrictOrder ? setupConsent : true,
      mode: chosenMode,
      scenarioId: scenario.id,
      isDemo: setupSessionType === SESSION_TYPES.DEMO,
      state: TRIAL_STATES.ACTIVE,
      preEnv: { ...scenario.initialEnv },
      liveEnv: { ...scenario.initialEnv },
      mutationApplied: false,
      interruptionTriggered: false,
      interruptionCompleted: false,
      interruptionVariantId: assignedVariant.id,
      secondaryTask: null,
      checkpointValue: null,
      lookupResponse: '',
      capsule: null,
      changes: [],
      recoveryDismissed: false,
      startedAt: new Date().toISOString(),
      interruptedAt: null,
      resumedAt: null,
      completedAt: null,
      timingInvalidated: false,
      reloadedNotice: false,
      draftSnapshot: null,
      lastFieldId: null,
      events: [startEvt]
    });
  };

  const triggerInterruption = useCallback(
    (sourceFieldId = null, committedValue = null) => {
      if (!trial || interruptionTriggeredRef.current) return;
      if (trial.state !== TRIAL_STATES.ACTIVE) return;

      const scenario = SCENARIOS[trial.scenarioId];
      interruptionTriggeredRef.current = true;
      const monoNow = getMonotonicMs();
      if (!timingsRef.current.timingInvalidated) {
        timingsRef.current.interruptedMonoMs = monoNow;
      }

      const snap = latestDraftRef.current || { stepIndex: 0, visitedMaxStep: 0, values: {} };
      const fieldId = sourceFieldId || lastFieldIdRef.current;

      const capsule =
        trial.mode === 'B'
          ? createContextCapsule({
              trialId: trial.trialId,
              scenario,
              stepIndex: snap.stepIndex ?? 0,
              visitedMaxStep: snap.visitedMaxStep ?? snap.stepIndex ?? 0,
              values: snap.values || {},
              lastFieldId: fieldId,
              envSnapshot: trial.preEnv
            })
          : null;

      const { nextEnv, mutated } = applyEnvironmentMutation(
        scenario,
        trial.liveEnv,
        mutationAppliedRef.current
      );
      if (mutated) {
        mutationAppliedRef.current = true;
      }

      const changes =
        trial.mode === 'B'
          ? detectEnvironmentChanges(scenario, trial.preEnv, nextEnv)
          : [];

      const intEvt = createInteractionEvent(EVENT_TYPES.INTERRUPTION_START, {
        stepIndex: snap.stepIndex ?? 0,
        fieldId,
        monotonicMs: monoNow,
        isUserInitiated: false
      });

      setTrial((prev) => {
        if (!prev || prev.interruptionTriggered) return prev;
        return {
          ...prev,
          state: transitionTrialState(prev.state, TRIAL_STATES.INTERRUPTED),
          interruptionTriggered: true,
          checkpointValue: committedValue !== null ? Number(committedValue) : prev.checkpointValue,
          mutationApplied: mutationAppliedRef.current,
          liveEnv: nextEnv,
          capsule,
          changes,
          interruptedAt: new Date().toISOString(),
          draftSnapshot: snap,
          lastFieldId: fieldId,
          events: appendUniqueEvent(prev.events, intEvt)
        };
      });
    },
    [trial]
  );

  // RC-001 + Phase 3: Enforce standardized USD 200 quote & return true when triggered so Next Step cannot race past
  const handleCommittedField = useCallback(
    ({ stepIndex, fieldId, value }) => {
      if (!trial || trial.state !== TRIAL_STATES.ACTIVE) return false;
      if (interruptionTriggeredRef.current) return true;

      const scenario = SCENARIOS[trial.scenarioId];
      const cp = scenario.interruptionCheckpoint;
      if (
        cp &&
        cp.trigger === 'field_commit' &&
        stepIndex === cp.stepIndex &&
        fieldId === cp.afterFieldId &&
        value !== '' &&
        value !== undefined &&
        value !== null
      ) {
        if (!trial.isDemo && Number(value) !== REQUIRED_INITIAL_QUOTE) {
          return false;
        }
        triggerInterruption(fieldId, value);
        return true;
      }
      return false;
    },
    [trial, triggerInterruption]
  );

  const handleReturnFromInterruption = useCallback((selectedLookupCode = '', secondaryResult = null) => {
    const monoNow = getMonotonicMs();
    if (!timingsRef.current.timingInvalidated && timingsRef.current.resumedMonoMs === null) {
      timingsRef.current.resumedMonoMs = monoNow;
    }

    const retEvt = createInteractionEvent(EVENT_TYPES.INTERRUPTION_RETURN, {
      monotonicMs: monoNow,
      isUserInitiated: true
    });

    setTrial((prev) => {
      if (!prev || prev.state !== TRIAL_STATES.INTERRUPTED) return prev;
      if (prev.mode === 'B') {
        setShowRecoveryPanel(true);
      } else {
        setFocusRequest({
          requestId: `ret_${Date.now()}`,
          stepIndex: prev.draftSnapshot?.stepIndex ?? 2,
          fieldId: prev.lastFieldId || 'unitCost'
        });
      }
      const cleanSecondary = secondaryResult
        ? {
            variantId: secondaryResult.variantId,
            attempted: secondaryResult.attempted,
            itemsPresented: secondaryResult.itemsPresented,
            itemsAttempted: secondaryResult.itemsAttempted,
            itemsCorrect: secondaryResult.itemsCorrect,
            accuracy: secondaryResult.accuracy,
            responseTimeMs: secondaryResult.responseTimeMs
          }
        : null;
      return {
        ...prev,
        state: transitionTrialState(prev.state, TRIAL_STATES.RETURNED),
        interruptionCompleted: true,
        secondaryTask: cleanSecondary,
        lookupResponse: selectedLookupCode || '',
        resumedAt: new Date().toISOString(),
        events: appendUniqueEvent(prev.events, retEvt)
      };
    });
  }, []);

  const handleRecoveryPrimary = (primaryChange) => {
    const monoNow = getMonotonicMs();
    if (!timingsRef.current.timingInvalidated && timingsRef.current.recoveryNavMonoMs === null) {
      timingsRef.current.recoveryNavMonoMs = monoNow;
    }
    recordEvent(EVENT_TYPES.RECOVERY_JUMP, {
      stepIndex: primaryChange?.affectedStepIndex ?? trial?.capsule?.stepIndex ?? 0,
      fieldId: primaryChange?.affectedFieldId ?? trial?.capsule?.lastFieldId ?? null,
      monotonicMs: monoNow,
      isUserInitiated: true,
      isValid: false,
      didChange: false
    });
    setShowRecoveryPanel(false);
    setTrial((prev) => (prev ? { ...prev, recoveryDismissed: true } : prev));
    if (primaryChange) {
      setAnchoredFieldId(primaryChange.affectedFieldId);
      setFocusRequest({
        requestId: `req_${Date.now()}`,
        stepIndex: primaryChange.affectedStepIndex,
        fieldId: primaryChange.affectedFieldId
      });
    }
  };

  const handleRecoveryDismiss = () => {
    const monoNow = getMonotonicMs();
    if (!timingsRef.current.timingInvalidated && timingsRef.current.recoveryNavMonoMs === null) {
      timingsRef.current.recoveryNavMonoMs = monoNow;
    }
    recordEvent(EVENT_TYPES.RECOVERY_DISMISS, {
      monotonicMs: monoNow,
      isUserInitiated: true,
      isValid: false,
      didChange: false
    });
    setShowRecoveryPanel(false);
    setTrial((prev) => (prev ? { ...prev, recoveryDismissed: true } : prev));
    setFocusRequest({
      requestId: `dismiss_${Date.now()}`,
      stepIndex: trial?.capsule?.stepIndex ?? 2,
      fieldId: trial?.capsule?.lastFieldId || 'unitCost'
    });
  };

  const handleTrialCompleted = useCallback(({ submissionId, submittedAt }) => {
    const monoNow = getMonotonicMs();
    if (!timingsRef.current.timingInvalidated) {
      timingsRef.current.completedMonoMs = monoNow;
    }
    const timings = computeTrialTimings(timingsRef.current);

    setTrial((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        state: transitionTrialState(prev.state, TRIAL_STATES.COMPLETED),
        submissionId,
        completedAt: submittedAt,
        computedTimings: timings
      };
    });
  }, []);

  const buildFinalRecord = (questionnaire, statusOverride = null, exclusionOverride = '') => {
    const events = trial.events || [];
    const validationErrors = events.filter((e) => e.type === EVENT_TYPES.VALIDATION_ERROR).length;
    const t = trial.computedTimings || {};

    const missedInterruption = !trial.isDemo && !trial.interruptionTriggered;
    const wrongCheckpoint = !trial.isDemo && trial.checkpointValue !== REQUIRED_INITIAL_QUOTE;
    const timingInvalidated = Boolean(trial.timingInvalidated || t.timingInvalidated);
    const questionnaireSkipped = questionnaire?.status !== 'completed';

    let finalStatus = statusOverride || SESSION_STATUSES.COMPLETED;
    let exclusionReason = exclusionOverride;

    if (!statusOverride) {
      if (missedInterruption) {
        finalStatus = SESSION_STATUSES.INVALIDATED;
        exclusionReason = 'missed_required_interruption';
      } else if (wrongCheckpoint) {
        finalStatus = SESSION_STATUSES.INVALIDATED;
        exclusionReason = 'checkpoint_value_mismatch';
      } else if (timingInvalidated) {
        finalStatus = SESSION_STATUSES.INVALIDATED;
        exclusionReason = 'page_reload_during_trial';
      } else if (questionnaireSkipped) {
        finalStatus = SESSION_STATUSES.INCOMPLETE;
        exclusionReason = 'questionnaire_skipped';
      }
    }

    const derived = computePostInterruptionMetrics(events, {
      affectedStepIndex: SCENARIOS[trial.scenarioId]?.interruptionCheckpoint?.stepIndex ?? 2,
      changedConstraintKeys: ['unitCap'],
      timingInvalidated
    });

    return {
      schemaVersion: RECORD_SCHEMA_VERSION,
      sessionId: trial.trialId,
      participantId: trial.participantId || 'DEMO1',
      sessionType: trial.sessionType || (trial.isDemo ? SESSION_TYPES.DEMO : SESSION_TYPES.FORMAL),
      protocolVersion: trial.protocolVersion || PROTOCOL_VERSION,
      counterbalanceOrder: trial.counterbalanceOrder ?? null,
      trialNumber: trial.trialNumber ?? null,
      consentGiven: Boolean(trial.consentGiven),
      mode: trial.mode,
      scenarioId: trial.scenarioId,
      status: finalStatus,
      timingInvalidated,
      refreshCount: trial.reloadedNotice ? 1 : 0,
      exclusionReason,
      interruptionCompleted: Boolean(trial.interruptionCompleted),
      secondaryTask: trial.secondaryTask || null,
      lookupResponse: trial.lookupResponse || '',
      startedAt: trial.startedAt,
      interruptedAt: trial.interruptedAt,
      resumedAt: trial.resumedAt,
      completedAt: trial.completedAt,
      telemetry: {
        totalElapsedMs: t.totalElapsedMs ?? null,
        resumptionLagMs: t.resumptionLagMs ?? null,
        recoveryNavTimeMs: t.recoveryNavTimeMs ?? null,
        constraintCorrectionTimeMs: t.constraintCorrectionTimeMs ?? null,
        activeTaskTimeMs: t.activeTaskTimeMs ?? null,
        interruptionDurationMs: t.interruptionDurationMs ?? null,
        validationErrors,
        postInterruptionConstraintErrors: derived.postInterruptionConstraintErrors,
        unnecessaryInteractions: derived.unnecessaryInteractions
      },
      questionnaire,
      events
    };
  };

  // RC-008: Check active-session cleanup result honestly
  const clearActiveTrialLocally = (messageOnSuccess) => {
    const removed = removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
    setShowRecoveryPanel(false);
    setFocusRequest(null);
    setTrial(null);
    latestDraftRef.current = null;
    interruptionTriggeredRef.current = false;
    mutationAppliedRef.current = false;
    if (!removed.ok && removed.reason === 'remove_failed') {
      setCleanupWarning(
        'Note: Browser storage could not clear the previous active-session key. Reloading may prompt recovery.'
      );
    } else {
      setCleanupWarning('');
    }
    if (messageOnSuccess) {
      setSavedNotice(messageOnSuccess);
    }
    return removed;
  };

  const attemptPersistRecord = (record) => {
    const res = saveEvaluationSession(record);
    if (!res.ok) {
      setSaveFailure({ record, reason: res.reason });
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }
    setSaveFailure(null);
    clearActiveTrialLocally(
      `Session ${record.participantId} (Mode ${record.mode}, ${record.scenarioId}, status: ${record.status}) saved locally.`
    );
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // RC-002 + FINAL-01 + FINAL-02: Genuine withdrawal with visible error feedback on ALL failed removal results
  const handleWithdrawWithoutSaving = () => {
    setSaveFailure(null);
    const removed = removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
    if (!removed.ok) {
      setSavedNotice('');
      setCleanupWarning(
        removed.reason === 'unavailable'
          ? 'Withdrawal could not be confirmed because browser storage is unavailable. Clear site storage manually or retry.'
          : 'Withdrawal could not be confirmed because browser storage could not remove the saved active-session key. Clear site storage manually or retry.'
      );
      setConfirmEndOpen(true);
      return;
    }
    setConfirmEndOpen(false);
    setShowRecoveryPanel(false);
    setFocusRequest(null);
    setTrial(null);
    latestDraftRef.current = null;
    interruptionTriggeredRef.current = false;
    mutationAppliedRef.current = false;
    setCleanupWarning('');
    setSavedNotice('Session withdrawn — no participant record was saved.');
  };

  const handleEndAsAbandoned = () => {
    if (!trial) return;
    const record = buildFinalRecord(
      { status: 'incomplete', sus: null, rawTlx: null, comment: '' },
      SESSION_STATUSES.ABANDONED,
      'ended_before_completion'
    );
    setConfirmEndOpen(false);
    attemptPersistRecord(record);
  };

  const handleDraftSnapshot = useCallback((snapshot) => {
    latestDraftRef.current = snapshot;
  }, []);

  if (corruptActivePayload) {
    return (
      <section className="panel stack-md" aria-labelledby="corrupt-active-heading">
        <h2 id="corrupt-active-heading">Saved active session could not be restored</h2>
        <NoticeBanner title="Invalid active session data" tone="warning">
          A stored active session failed validation (<code>{corruptActivePayload}</code>). To
          prevent crashes or data corruption, it was not loaded automatically.
        </NoticeBanner>
        <div className="actions-row">
          <Button
            variant="danger"
            onClick={() => {
              const res = removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
              if (res.ok || res.reason === 'unavailable') {
                setCorruptActivePayload(null);
              } else {
                setCleanupWarning('Could not delete corrupt active session from storage.');
              }
            }}
          >
            Clear Invalid Active Session
          </Button>
        </div>
      </section>
    );
  }

  if (demoConflict && trial) {
    return (
      <section className="panel stack-md" aria-labelledby="demo-conflict-heading">
        <h2 id="demo-conflict-heading">An active session is already in progress</h2>
        <p className="muted">
          You have an active <strong>{trial.sessionType}</strong> session ({trial.participantId},
          Mode {trial.mode}, {trial.scenarioId}). Quick Demo will not overwrite it silently.
        </p>
        <div className="actions-row">
          <Button
            variant="primary"
            onClick={() => {
              setDemoConflict(false);
              if (onClearDemo) onClearDemo();
            }}
          >
            Resume Existing Session
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              handleWithdrawWithoutSaving();
              setDemoConflict(false);
              if (initialDemoMode) {
                setSetupSessionType(SESSION_TYPES.DEMO);
                setSetupParticipantId('DEMO1');
                setSetupMode(initialDemoMode === 'B' ? 'B' : 'A');
              }
            }}
          >
            Discard Existing &amp; Setup Demo
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setDemoConflict(false);
              if (onClearDemo) onClearDemo();
            }}
          >
            Cancel
          </Button>
        </div>
      </section>
    );
  }

  if (!trial) {
    return (
      <section className="panel stack-lg" aria-labelledby="trial-setup-heading">
        <div className="stack-sm">
          <p className="page-eyebrow">Controlled Task Runner · Protocol v{PROTOCOL_VERSION}</p>
          <h2 id="trial-setup-heading">Start a Guided Session</h2>
          <p className="muted">
            Configure an anonymous session below. Demo, Pilot, and Formal Study records are stored
            separately.
          </p>
        </div>

        <NoticeBanner title="Participant briefing &amp; privacy">
          This activity studies how people complete and resume multi-step digital requests.
          Participation is voluntary, you may withdraw at any time without penalty or grading
          consequences, and all data uses anonymous codes stored locally in your browser only.
        </NoticeBanner>

        {cleanupWarning ? (
          <NoticeBanner title="Storage cleanup warning" tone="warning">
            {cleanupWarning}
          </NoticeBanner>
        ) : null}
        {savedNotice ? <NoticeBanner title="Session status">{savedNotice}</NoticeBanner> : null}
        {setupError ? (
          <NoticeBanner title="Check session setup" tone="warning">
            {setupError}
          </NoticeBanner>
        ) : null}

        <div className="grid-two">
          <div className="field-group">
            <label className="field-label" htmlFor="participant-id">
              Anonymous Participant ID *
            </label>
            <input
              id="participant-id"
              type="text"
              className="field-control"
              value={setupParticipantId}
              placeholder="e.g., P01"
              onChange={(e) => handleParticipantIdChange(e.target.value)}
            />
            <p className="field-help">
              Assigned rotation: <strong>{sequenceInfo.orderDef.label}</strong> (
              Trial 1: Mode {sequenceInfo.orderDef.trials[0].mode}/{sequenceInfo.orderDef.trials[0].scenarioId},
              Trial 2: Mode {sequenceInfo.orderDef.trials[1].mode}/{sequenceInfo.orderDef.trials[1].scenarioId}).
            </p>
          </div>

          <fieldset className="lookup-fieldset">
            <legend className="field-label">Session Type</legend>
            <div className="lookup-options">
              {[
                { id: SESSION_TYPES.DEMO, label: 'Demonstration (free choice & manual trigger)' },
                { id: SESSION_TYPES.PILOT, label: 'Pilot Study (enforced order, excluded from formal stats)' },
                { id: SESSION_TYPES.FORMAL, label: 'Formal Study (enforced counterbalancing)' }
              ].map((st) => (
                <label key={st.id} className="checkbox-label">
                  <input
                    type="radio"
                    name="session-type"
                    value={st.id}
                    checked={setupSessionType === st.id}
                    onChange={() => handleSessionTypeChange(st.id)}
                  />
                  <span>{st.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid-two">
          <fieldset className="lookup-fieldset" disabled={isStrictOrder}>
            <legend className="field-label">
              Interface Mode {isStrictOrder ? '(Locked by counterbalancing)' : ''}
            </legend>
            <div className="lookup-options">
              <label className="checkbox-label">
                <input
                  type="radio"
                  name="trial-mode"
                  value="A"
                  checked={activeMode === 'A'}
                  onChange={() => setSetupMode('A')}
                />
                <span>Mode A — Conventional Baseline</span>
              </label>
              <label className="checkbox-label">
                <input
                  type="radio"
                  name="trial-mode"
                  value="B"
                  checked={activeMode === 'B'}
                  onChange={() => setSetupMode('B')}
                />
                <span>Mode B — ContextClue Recovery</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="lookup-fieldset" disabled={isStrictOrder}>
            <legend className="field-label">
              Scenario {isStrictOrder ? '(Locked by counterbalancing)' : ''}
            </legend>
            <div className="lookup-options">
              {SCENARIO_LIST.map((s) => (
                <label key={s.id} className="checkbox-label">
                  <input
                    type="radio"
                    name="trial-scenario"
                    value={s.id}
                    checked={activeScenarioId === s.id}
                    onChange={() => setSetupScenarioId(s.id)}
                  />
                  <span>{s.id}: {s.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {isStrictOrder ? (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={setupConsent}
              onChange={(e) => setSetupConsent(e.target.checked)}
            />
            <span>
              I confirm voluntary informed consent has been obtained for{' '}
              <strong>{normalizeParticipantId(setupParticipantId) || 'this participant'}</strong>{' '}
              and no personally identifiable information is entered.
            </span>
          </label>
        ) : null}

        <div className="actions-row">
          <Button
            variant="primary"
            disabled={isStrictOrder && sequenceInfo.allComplete}
            onClick={startTrial}
          >
            {isStrictOrder && sequenceInfo.allComplete
              ? 'All Assigned Trials Completed'
              : 'Start Session'}
          </Button>
        </div>
      </section>
    );
  }

  if (saveFailure) {
    return (
      <section className="panel stack-md" aria-labelledby="save-failure-heading">
        <h2 id="save-failure-heading">Could not save session to browser storage</h2>
        <NoticeBanner title="Your completed data is preserved" tone="warning">
          Storage save failed (<code>{saveFailure.reason}</code>). Your completed session and
          questionnaire responses are still safe in memory. Retry saving or download a local JSON
          backup before closing this tab.
        </NoticeBanner>
        <div className="actions-row">
          <Button variant="primary" onClick={() => attemptPersistRecord(saveFailure.record)}>
            Retry Save
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              triggerFileDownload(
                JSON.stringify(saveFailure.record, null, 2),
                `contextclue-backup-${saveFailure.record.sessionId}.json`,
                'application/json'
              )
            }
          >
            Download Local JSON Backup
          </Button>
        </div>
      </section>
    );
  }

  const endSessionDialog = (
    <ExitSessionDialog
      open={confirmEndOpen}
      cleanupWarning={cleanupWarning}
      onReturn={() => setConfirmEndOpen(false)}
      onAbandon={handleEndAsAbandoned}
      onWithdraw={handleWithdrawWithoutSaving}
    />
  );

  if (trial.state === TRIAL_STATES.COMPLETED) {
    return (
      <div className="stack-lg">
        <div className="trial-bar">
          <div className="trial-bar-meta">
            <span className="status-tag">
              {trial.participantId || 'DEMO1'} · Mode {trial.mode} · {trial.scenarioId}
            </span>
            <span className="status-tag status-tag-ready">Task Completed</span>
          </div>
          <Button variant="ghost" onClick={() => setConfirmEndOpen(true)}>
            Withdraw / End
          </Button>
        </div>
        <QuestionnaireForm
          onComplete={(q) => attemptPersistRecord(buildFinalRecord(q))}
          onSkip={() =>
            attemptPersistRecord(
              buildFinalRecord({ status: 'incomplete', sus: null, rawTlx: null, comment: '' })
            )
          }
        />
        {endSessionDialog}
      </div>
    );
  }

  const scenario = SCENARIOS[trial.scenarioId];
  const isInterrupted = trial.state === TRIAL_STATES.INTERRUPTED;
  const activeVariant = selectInterruptionVariant(trial.trialNumber || 1);
  const checkpointGuard =
    !trial.isDemo && trial.state === TRIAL_STATES.ACTIVE && !trial.interruptionTriggered
      ? {
          active: true,
          stepIndex: scenario.interruptionCheckpoint.stepIndex,
          fieldId: scenario.interruptionCheckpoint.afterFieldId,
          requiredValue: REQUIRED_INITIAL_QUOTE,
          message: `Please enter the synthetic quoted cost of USD ${REQUIRED_INITIAL_QUOTE} from the scenario notes before continuing.`
        }
      : null;

  return (
    <div className="stack-lg">
      <div
        className="trial-bar"
        aria-hidden={isInterrupted ? 'true' : undefined}
        inert={isInterrupted}
      >
        <div className="trial-bar-meta">
          <span className="status-tag">
            Mode {trial.mode} · {trial.scenarioId}
            {trial.isDemo ? ' · Demo' : ` · Trial ${trial.trialNumber || 1}`}
          </span>
          <span className="status-tag">State: {trial.state}</span>
          {trial.timingInvalidated ? (
            <span className="status-tag status-tag-planned">Timing flagged (reloaded)</span>
          ) : null}
        </div>
        <div className="actions-row">
          {trial.mode === 'B' && trial.state === TRIAL_STATES.RETURNED && !showRecoveryPanel ? (
            <Button variant="secondary" onClick={() => setShowRecoveryPanel(true)}>
              Show Recovery Summary
            </Button>
          ) : null}
          {trial.isDemo && trial.state === TRIAL_STATES.ACTIVE && !trial.interruptionTriggered ? (
            <Button
              variant="secondary"
              onClick={() => triggerInterruption(lastFieldIdRef.current)}
            >
              Trigger Interruption Now (Demo)
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => setConfirmEndOpen(true)}>
            End Session
          </Button>
        </div>
      </div>

      {cleanupWarning ? (
        <div className="notice notice-warning" role="alert">
          <div className="notice-title">Storage cleanup warning</div>
          <div>{cleanupWarning}</div>
        </div>
      ) : null}

      {trial.reloadedNotice ? (
        <NoticeBanner title="Session reloaded" tone="warning">
          This session was restored after a page refresh. Its duration timings have been flagged as
          invalidated rather than estimated or restarted.
        </NoticeBanner>
      ) : null}

      {trial.mode === 'B' && trial.state === TRIAL_STATES.RETURNED && showRecoveryPanel ? (
        <ContextRecoveryPanel
          capsule={trial.capsule}
          changes={trial.changes}
          onPrimaryAction={handleRecoveryPrimary}
          onDismiss={handleRecoveryDismiss}
        />
      ) : null}

      <div
        className={isInterrupted ? 'interrupted-hidden' : undefined}
        aria-hidden={isInterrupted ? 'true' : undefined}
        inert={isInterrupted}
      >
        <TaskWorkspace
          key={trial.trialId}
          scenario={scenario}
          envOverride={trial.liveEnv}
          disableDraftStorage
          hideDiscard
          initialTrialDraft={trial.draftSnapshot}
          onDraftSnapshot={handleDraftSnapshot}
          onCommittedField={handleCommittedField}
          onEvent={(evt) => recordEvent(evt.type, {
            stepIndex: evt.stepIndex,
            fieldId: evt.fieldId,
            monotonicMs: evt.monotonicMs,
            isValid: evt.meta?.isValid,
            didChange: evt.meta?.didChange,
            isUserInitiated: evt.meta?.isUserInitiated,
            constraintError: evt.meta?.constraintError,
            constraintKey: evt.meta?.constraintKey,
            fromStepIndex: evt.meta?.fromStepIndex
          })}
          focusRequest={focusRequest}
          checkpointGuard={checkpointGuard}
          anchoredFieldId={trial.mode === 'B' ? anchoredFieldId : null}
          onTrialCompleted={handleTrialCompleted}
        />
      </div>

      <InterruptionOverlay
        open={isInterrupted}
        paused={confirmEndOpen}
        variant={activeVariant}
        requireResponses={!trial.isDemo}
        minDurationSec={minInterruptionSec}
        onReturn={handleReturnFromInterruption}
        onRequestWithdraw={() => setConfirmEndOpen(true)}
      />

      {endSessionDialog}
    </div>
  );
}

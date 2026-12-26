import { useCallback, useEffect, useRef, useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../../data/scenarios.js';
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
  getOrderForParticipant,
  hasDuplicateTrial,
  isTaskProgressEvent,
  isValidParticipantId,
  normalizeParticipantId,
  PROTOCOL_VERSION,
  SESSION_TYPES,
  TRIAL_STATES,
  transitionTrialState
} from '../../engine/index.js';
import {
  loadEvaluationSessions,
  readStoredJson,
  removeStoredKey,
  saveEvaluationSession,
  STORAGE_KEYS,
  STORAGE_SCHEMA_VERSION,
  writeStoredJson
} from '../../state/storage.js';
import { Button } from '../common/Button.jsx';
import { NoticeBanner } from '../common/NoticeBanner.jsx';
import { QuestionnaireForm } from '../evaluation/QuestionnaireForm.jsx';
import { InterruptionOverlay } from '../interruption/InterruptionOverlay.jsx';
import { ContextRecoveryPanel } from '../recovery/ContextRecoveryPanel.jsx';
import { TaskWorkspace } from '../task/TaskWorkspace.jsx';

const DEFAULT_MIN_INTERRUPTION_SEC = 10;

function readSavedActiveTrial() {
  const res = readStoredJson(STORAGE_KEYS.ACTIVE_SESSION, null, (val) => {
    const valid =
      val !== null &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      val.schemaVersion === STORAGE_SCHEMA_VERSION &&
      (val.mode === 'A' || val.mode === 'B') &&
      Boolean(SCENARIOS[val.scenarioId]) &&
      typeof val.trialId === 'string' &&
      val.liveEnv &&
      typeof val.liveEnv === 'object';
    return { valid, reason: valid ? 'ok' : 'invalid_trial' };
  });
  return res.ok && res.value ? res.value : null;
}

export function TrialRunner({ minInterruptionSec = DEFAULT_MIN_INTERRUPTION_SEC, initialDemoMode = null }) {
  const [setupParticipantId, setSetupParticipantId] = useState(initialDemoMode ? 'DEMO1' : 'P01');
  const [setupSessionType, setSetupSessionType] = useState(SESSION_TYPES.DEMO);
  const [setupConsent, setSetupConsent] = useState(false);
  const [setupMode, setSetupMode] = useState(initialDemoMode === 'B' ? 'B' : 'A');
  const [setupScenarioId, setSetupScenarioId] = useState('S1');
  const [setupError, setSetupError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const [trial, setTrial] = useState(() => {
    const saved = readSavedActiveTrial();
    if (!saved) return null;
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

  const [focusRequest, setFocusRequest] = useState(null);
  const [showRecoveryPanel, setShowRecoveryPanel] = useState(() => {
    const saved = readSavedActiveTrial();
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
          isTaskProgressEvent(evt) &&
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

  const suggestedOrder = getOrderForParticipant(setupParticipantId);

  const startTrial = () => {
    const pid = normalizeParticipantId(setupParticipantId);
    if (!isValidParticipantId(pid)) {
      setSetupError('Enter a valid anonymous participant ID (2–16 letters, numbers, - or _). Do not use real names.');
      return;
    }
    if (setupSessionType !== SESSION_TYPES.DEMO && !setupConsent) {
      setSetupError('Participant informed consent must be confirmed before starting a pilot or formal session.');
      return;
    }

    const existing = loadEvaluationSessions().value || [];
    if (
      hasDuplicateTrial(existing, {
        participantId: pid,
        sessionType: setupSessionType,
        mode: setupMode,
        scenarioId: setupScenarioId
      })
    ) {
      setSetupError(
        `A non-abandoned ${setupSessionType} session already exists for ${pid} (Mode ${setupMode}, ${setupScenarioId}).`
      );
      return;
    }

    setSetupError('');
    setSavedNotice('');
    const scenario = SCENARIOS[setupScenarioId];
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
    setTrial({
      trialId,
      participantId: pid,
      sessionType: setupSessionType,
      protocolVersion: PROTOCOL_VERSION,
      counterbalanceOrder: suggestedOrder.order,
      consentGiven: setupConsent || setupSessionType === SESSION_TYPES.DEMO,
      mode: setupMode,
      scenarioId: scenario.id,
      isDemo: setupSessionType === SESSION_TYPES.DEMO,
      state: TRIAL_STATES.ACTIVE,
      preEnv: { ...scenario.initialEnv },
      liveEnv: { ...scenario.initialEnv },
      mutationApplied: false,
      interruptionTriggered: false,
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
      events: [startEvt],
      questionnaireSaved: false
    });
  };

  const triggerInterruption = useCallback(
    (sourceFieldId = null) => {
      if (!trial || interruptionTriggeredRef.current) return;
      if (trial.state !== TRIAL_STATES.ACTIVE) return;

      const scenario = SCENARIOS[trial.scenarioId];
      interruptionTriggeredRef.current = true;
      const monoNow = getMonotonicMs();
      if (!timingsRef.current.timingInvalidated) {
        timingsRef.current.interruptedMonoMs = monoNow;
      }

      const snap = latestDraftRef.current || { stepIndex: 0, values: {} };
      const fieldId = sourceFieldId || lastFieldIdRef.current;

      const capsule =
        trial.mode === 'B'
          ? createContextCapsule({
              trialId: trial.trialId,
              scenario,
              stepIndex: snap.stepIndex ?? 0,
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

  const handleCommittedField = useCallback(
    ({ stepIndex, fieldId }) => {
      if (!trial || trial.state !== TRIAL_STATES.ACTIVE) return;
      if (interruptionTriggeredRef.current) return;

      const scenario = SCENARIOS[trial.scenarioId];
      const cp = scenario.interruptionCheckpoint;
      if (cp && cp.trigger === 'field_commit' && stepIndex === cp.stepIndex && fieldId === cp.afterFieldId) {
        triggerInterruption(fieldId);
      }
    },
    [trial, triggerInterruption]
  );

  const handleReturnFromInterruption = useCallback(() => {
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
      }
      return {
        ...prev,
        state: transitionTrialState(prev.state, TRIAL_STATES.RETURNED),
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

  const persistFinalSession = (questionnaire) => {
    if (!trial) return;
    const events = trial.events || [];
    const validationErrors = events.filter((e) => e.type === EVENT_TYPES.VALIDATION_ERROR).length;
    const t = trial.computedTimings || {};
    const timingInvalidated = Boolean(trial.timingInvalidated || t.timingInvalidated);
    const derived = computePostInterruptionMetrics(events, {
      affectedStepIndex: SCENARIOS[trial.scenarioId]?.interruptionCheckpoint?.stepIndex ?? 2,
      timingInvalidated
    });

    const record = {
      sessionId: trial.trialId,
      participantId: trial.participantId || 'DEMO',
      sessionType: trial.sessionType || (trial.isDemo ? SESSION_TYPES.DEMO : SESSION_TYPES.FORMAL),
      protocolVersion: trial.protocolVersion || PROTOCOL_VERSION,
      counterbalanceOrder: trial.counterbalanceOrder ?? null,
      mode: trial.mode,
      scenarioId: trial.scenarioId,
      status: trial.state === TRIAL_STATES.COMPLETED ? 'completed' : 'abandoned',
      timingInvalidated,
      refreshCount: trial.reloadedNotice ? 1 : 0,
      exclusionReason: trial.timingInvalidated ? 'page_reload_during_trial' : '',
      startedAt: trial.startedAt,
      interruptedAt: trial.interruptedAt,
      resumedAt: trial.resumedAt,
      completedAt: trial.completedAt,
      telemetry: {
        resumptionLagMs: t.resumptionLagMs ?? null,
        recoveryNavTimeMs: t.recoveryNavTimeMs ?? null,
        activeTaskTimeMs: t.activeTaskTimeMs ?? null,
        interruptionDurationMs: t.interruptionDurationMs ?? null,
        validationErrors,
        postInterruptionConstraintErrors: derived.postInterruptionConstraintErrors,
        unnecessaryInteractions: derived.unnecessaryInteractions
      },
      questionnaire,
      events
    };

    const res = saveEvaluationSession(record);
    removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
    setShowRecoveryPanel(false);
    setFocusRequest(null);
    setTrial(null);
    latestDraftRef.current = null;
    interruptionTriggeredRef.current = false;
    mutationAppliedRef.current = false;
    setSavedNotice(
      res.ok
        ? `Session ${record.participantId} (Mode ${record.mode}, ${record.scenarioId}) saved locally.`
        : `Session finished, but could not save to Evaluation Lab (${res.reason}).`
    );
  };

  const handleEndTrial = () => {
    removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
    setShowRecoveryPanel(false);
    setFocusRequest(null);
    setTrial(null);
    latestDraftRef.current = null;
    interruptionTriggeredRef.current = false;
    mutationAppliedRef.current = false;
  };

  const handleDraftSnapshot = useCallback((snapshot) => {
    latestDraftRef.current = snapshot;
  }, []);

  if (!trial) {
    return (
      <section className="panel stack-lg" aria-labelledby="trial-setup-heading">
        <div className="stack-sm">
          <p className="page-eyebrow">Controlled Task Runner · Protocol v{PROTOCOL_VERSION}</p>
          <h2 id="trial-setup-heading">Start a Guided Session</h2>
          <p className="muted">
            Configure an anonymous session below. Mode and scenario are locked while a session is
            active, and demo/pilot records remain separated from formal study analytics.
          </p>
        </div>

        {savedNotice ? (
          <NoticeBanner title="Session recorded">{savedNotice}</NoticeBanner>
        ) : null}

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
              onChange={(e) => setSetupParticipantId(e.target.value)}
            />
            <p className="field-help">
              Suggested rotation: <strong>{suggestedOrder.label}</strong> (
              Mode {suggestedOrder.trials[0].mode}/{suggestedOrder.trials[0].scenarioId} → Mode{' '}
              {suggestedOrder.trials[1].mode}/{suggestedOrder.trials[1].scenarioId}). Do not enter
              real names or roll numbers.
            </p>
          </div>

          <fieldset className="lookup-fieldset">
            <legend className="field-label">Session Type</legend>
            <div className="lookup-options">
              {[
                { id: SESSION_TYPES.DEMO, label: 'Demonstration (manual trigger enabled)' },
                { id: SESSION_TYPES.PILOT, label: 'Pilot Study (excluded from formal stats)' },
                { id: SESSION_TYPES.FORMAL, label: 'Formal Study (counterbalanced evaluation)' }
              ].map((st) => (
                <label key={st.id} className="checkbox-label">
                  <input
                    type="radio"
                    name="session-type"
                    value={st.id}
                    checked={setupSessionType === st.id}
                    onChange={() => setSetupSessionType(st.id)}
                  />
                  <span>{st.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid-two">
          <fieldset className="lookup-fieldset">
            <legend className="field-label">Interface Mode</legend>
            <div className="lookup-options">
              <label className="checkbox-label">
                <input
                  type="radio"
                  name="trial-mode"
                  value="A"
                  checked={setupMode === 'A'}
                  onChange={() => setSetupMode('A')}
                />
                <span>Mode A — Conventional Baseline</span>
              </label>
              <label className="checkbox-label">
                <input
                  type="radio"
                  name="trial-mode"
                  value="B"
                  checked={setupMode === 'B'}
                  onChange={() => setSetupMode('B')}
                />
                <span>Mode B — ContextClue Recovery</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="lookup-fieldset">
            <legend className="field-label">Scenario</legend>
            <div className="lookup-options">
              {SCENARIO_LIST.map((s) => (
                <label key={s.id} className="checkbox-label">
                  <input
                    type="radio"
                    name="trial-scenario"
                    value={s.id}
                    checked={setupScenarioId === s.id}
                    onChange={() => setSetupScenarioId(s.id)}
                  />
                  <span>{s.id}: {s.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {setupSessionType !== SESSION_TYPES.DEMO ? (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={setupConsent}
              onChange={(e) => setSetupConsent(e.target.checked)}
            />
            <span>
              I confirm voluntary informed consent has been obtained and no personally identifiable
              information is entered.
            </span>
          </label>
        ) : null}

        <div className="actions-row">
          <Button variant="primary" onClick={startTrial}>
            Start Session
          </Button>
        </div>
      </section>
    );
  }

  if (trial.state === TRIAL_STATES.COMPLETED) {
    return (
      <div className="stack-lg">
        <div className="trial-bar">
          <div className="trial-bar-meta">
            <span className="status-tag">
              {trial.participantId || 'DEMO'} · Mode {trial.mode} · {trial.scenarioId}
            </span>
            <span className="status-tag status-tag-ready">Task Completed</span>
          </div>
        </div>
        <QuestionnaireForm
          onComplete={(q) => persistFinalSession(q)}
          onSkip={() => persistFinalSession({ status: 'incomplete', sus: null, rawTlx: null, comment: '' })}
        />
      </div>
    );
  }

  const scenario = SCENARIOS[trial.scenarioId];
  const isInterrupted = trial.state === TRIAL_STATES.INTERRUPTED;

  return (
    <div className="stack-lg">
      <div className="trial-bar">
        <div className="trial-bar-meta">
          <span className="status-tag">
            Mode {trial.mode} · {trial.scenarioId}
            {trial.isDemo ? ' · Demo' : ''}
          </span>
          <span className="status-tag">State: {trial.state}</span>
          {trial.timingInvalidated ? (
            <span className="status-tag status-tag-planned">Timing flagged (reloaded)</span>
          ) : null}
        </div>
        <div className="actions-row">
          {trial.isDemo && trial.state === TRIAL_STATES.ACTIVE && !trial.interruptionTriggered ? (
            <Button
              variant="secondary"
              onClick={() => triggerInterruption(lastFieldIdRef.current)}
            >
              Trigger Interruption Now (Demo)
            </Button>
          ) : null}
          <Button variant="ghost" onClick={handleEndTrial}>
            End Session
          </Button>
        </div>
      </div>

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
            fromStepIndex: evt.meta?.fromStepIndex
          })}
          focusRequest={focusRequest}
          onTrialCompleted={handleTrialCompleted}
        />
      </div>

      <InterruptionOverlay
        open={isInterrupted}
        minDurationSec={minInterruptionSec}
        onReturn={handleReturnFromInterruption}
      />
    </div>
  );
}

import { useRef, useState } from 'react';
import { SCENARIOS } from '../data/scenarios.js';
import { SECONDARY_TASK_VARIANTS } from '../data/interruptions.js';
import {
  appendUniqueEvent,
  applyEnvironmentMutation,
  createContextCapsule,
  createInteractionEvent,
  detectEnvironmentChanges,
  EVENT_TYPES,
  validateField
} from '../engine/index.js';
import { Button } from '../components/common/Button.jsx';
import { NoticeBanner } from '../components/common/NoticeBanner.jsx';
import { InterruptionOverlay } from '../components/interruption/InterruptionOverlay.jsx';
import { ContextRecoveryPanel } from '../components/recovery/ContextRecoveryPanel.jsx';
import { ConstraintsPanel } from '../components/task/ConstraintsPanel.jsx';

const BASE_SCENARIO = SCENARIOS.S1;

// Predefined fictional context (Steps 1–2); presenter actively enters Step 3 fields
const FICTIONAL_CONTEXT = {
  requesterRef: 'LAB-104',
  title: 'Annual HCI Symposium',
  targetDate: '2027-02-01',
  category: 'rail',
  categoryLabel: 'Rail',
  vendor: 'Campus Partner Hotel',
  quantity: '2'
};

function makeInitialEvents() {
  return [
    createInteractionEvent(EVENT_TYPES.TRIAL_START, {
      stepIndex: 2,
      isUserInitiated: true
    })
  ];
}

function formatEventTime(iso) {
  try {
    return iso.slice(11, 19);
  } catch {
    return iso;
  }
}

export function VivaDemoPage({ onNavigate, minInterruptionSec = 5 }) {
  const [stage, setStage] = useState('entry'); // 'entry' | 'interrupted' | 'compare' | 'submitted'
  const [liveEnv, setLiveEnv] = useState(() => ({ ...BASE_SCENARIO.initialEnv }));
  const [unitCostInput, setUnitCostInput] = useState('');
  const [justificationInput, setJustificationInput] = useState('');
  const [entryErrors, setEntryErrors] = useState({});

  const [capsule, setCapsule] = useState(null);
  const [changes, setChanges] = useState([]);
  const [showRecovery, setShowRecovery] = useState(false);

  const [modeAValue, setModeAValue] = useState('');
  const [modeBValue, setModeBValue] = useState('');
  const [modeBAnchored, setModeBAnchored] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmationId, setConfirmationId] = useState('');
  const [events, setEvents] = useState(makeInitialEvents);

  const modeBInputRef = useRef(null);
  const unitCostField = BASE_SCENARIO.steps[2].fields.find((f) => f.id === 'unitCost');
  const justificationField = BASE_SCENARIO.steps[2].fields.find((f) => f.id === 'justification');

  const logEvent = (type, payload = {}) => {
    setEvents((prev) => appendUniqueEvent(prev, createInteractionEvent(type, payload)));
  };

  const resetDemo = () => {
    setStage('entry');
    setLiveEnv({ ...BASE_SCENARIO.initialEnv });
    setUnitCostInput('');
    setJustificationInput('');
    setEntryErrors({});
    setCapsule(null);
    setChanges([]);
    setShowRecovery(false);
    setModeAValue('');
    setModeBValue('');
    setModeBAnchored(false);
    setSubmitError('');
    setConfirmationId('');
    setEvents(makeInitialEvents());
  };

  const buildSnapshotValues = (unitCost, justification) => ({
    requesterRef: FICTIONAL_CONTEXT.requesterRef,
    title: FICTIONAL_CONTEXT.title,
    targetDate: FICTIONAL_CONTEXT.targetDate,
    category: FICTIONAL_CONTEXT.category,
    vendor: FICTIONAL_CONTEXT.vendor,
    quantity: FICTIONAL_CONTEXT.quantity,
    unitCost,
    totalEstimate:
      unitCost && Number.isFinite(Number(unitCost))
        ? String(Number(FICTIONAL_CONTEXT.quantity) * Number(unitCost))
        : '',
    justification,
    policyAck: false,
    reviewNote: ''
  });

  const handleStartInterruption = (event) => {
    event.preventDefault();
    const snapshot = buildSnapshotValues(unitCostInput, justificationInput);
    const nextErrors = {};

    const unitErr = validateField(unitCostField, unitCostInput, snapshot, liveEnv);
    if (unitErr) {
      nextErrors.unitCost = unitErr;
    } else if (Number(unitCostInput) !== 200) {
      nextErrors.unitCost =
        'For this live demo, please enter the fictional quoted rate of USD 200 so the policy update is clearly demonstrated.';
    }

    const justErr = validateField(justificationField, justificationInput, snapshot, liveEnv);
    if (justErr) {
      nextErrors.justification = justErr;
    }

    if (Object.keys(nextErrors).length > 0) {
      setEntryErrors(nextErrors);
      logEvent(EVENT_TYPES.VALIDATION_ERROR, {
        stepIndex: 2,
        fieldId: nextErrors.unitCost ? 'unitCost' : 'justification',
        isValid: false,
        didChange: false,
        isUserInitiated: true
      });
      return;
    }

    setEntryErrors({});
    const preEnv = { ...BASE_SCENARIO.initialEnv };
    const captured = createContextCapsule({
      trialId: 'viva_demo_S1',
      scenario: BASE_SCENARIO,
      stepIndex: 2,
      visitedMaxStep: 2,
      values: snapshot,
      lastFieldId: 'unitCost',
      envSnapshot: preEnv
    });
    const { nextEnv } = applyEnvironmentMutation(BASE_SCENARIO, preEnv, false);
    const detected = detectEnvironmentChanges(BASE_SCENARIO, preEnv, nextEnv);

    setCapsule(captured);
    setLiveEnv(nextEnv);
    setChanges(detected);
    setModeAValue(unitCostInput);
    setModeBValue(unitCostInput);
    setShowRecovery(true);
    setModeBAnchored(false);
    setStage('interrupted');

    logEvent(EVENT_TYPES.FIELD_COMMIT, {
      stepIndex: 2,
      fieldId: 'unitCost',
      isValid: true,
      didChange: true,
      isUserInitiated: true
    });
    logEvent(EVENT_TYPES.INTERRUPTION_START, {
      stepIndex: 2,
      fieldId: 'unitCost',
      isUserInitiated: true
    });
  };

  const handleReturnFromInterruption = () => {
    logEvent(EVENT_TYPES.INTERRUPTION_RETURN, {
      stepIndex: 2,
      isUserInitiated: true
    });
    setStage('compare');
  };

  const handleRecoveryPrimary = () => {
    setShowRecovery(false);
    setModeBAnchored(true);
    logEvent(EVENT_TYPES.RECOVERY_JUMP, {
      stepIndex: 2,
      fieldId: 'unitCost',
      isUserInitiated: true,
      isValid: false,
      didChange: false
    });
    requestAnimationFrame(() => {
      modeBInputRef.current?.focus();
    });
  };

  const handleRecoveryDismiss = () => {
    setShowRecovery(false);
    logEvent(EVENT_TYPES.RECOVERY_DISMISS, {
      stepIndex: 2,
      isUserInitiated: true,
      isValid: false,
      didChange: false
    });
  };

  const modeAError = validateField(
    unitCostField,
    modeAValue,
    buildSnapshotValues(modeAValue, justificationInput),
    liveEnv
  );
  const modeBError = validateField(
    unitCostField,
    modeBValue,
    buildSnapshotValues(modeBValue, justificationInput),
    liveEnv
  );

  const handleFinalSubmit = () => {
    if (modeBError) {
      setSubmitError(modeBError);
      logEvent(EVENT_TYPES.VALIDATION_ERROR, {
        stepIndex: 2,
        fieldId: 'unitCost',
        constraintError: true,
        constraintKey: 'unitCap',
        isValid: false,
        didChange: false,
        isUserInitiated: true
      });
      modeBInputRef.current?.focus();
      return;
    }
    setSubmitError('');
    setConfirmationId(`DEMO-${Date.now().toString(36).toUpperCase()}`);
    logEvent(EVENT_TYPES.FIELD_COMMIT, {
      stepIndex: 2,
      fieldId: 'unitCost',
      isValid: true,
      didChange: modeBValue !== unitCostInput,
      isUserInitiated: true
    });
    logEvent(EVENT_TYPES.SUBMIT_SUCCESS, {
      stepIndex: 3,
      isValid: true,
      didChange: true,
      isUserInitiated: true
    });
    setStage('submitted');
  };

  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Fictional Demonstration Data · Not Research Storage</p>
            <h1>Conference Travel Request</h1>
            <p className="page-lead">
              Interactive 60–90 second walkthrough comparing conventional resumption (Mode A) with
              ContextClue recovery cues (Mode B).
            </p>
          </div>
          <div className="actions-row">
            <Button variant="secondary" onClick={resetDemo}>
              Reset Demo
            </Button>
            <Button variant="ghost" onClick={() => onNavigate('/')}>
              Overview
            </Button>
          </div>
        </div>
      </section>

      {/* Compact fictional request summary */}
      <section className="panel-subtle stack-sm" aria-labelledby="viva-summary-heading">
        <h2 id="viva-summary-heading" className="constraints-subhead">
          Request Details (Fictional Demo)
        </h2>
        <dl className="constraints-list" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <div>
            <dt>Requester</dt>
            <dd className="mono">{FICTIONAL_CONTEXT.requesterRef}</dd>
          </div>
          <div>
            <dt>Conference</dt>
            <dd>{FICTIONAL_CONTEXT.title}</dd>
          </div>
          <div>
            <dt>Departure</dt>
            <dd className="mono">{FICTIONAL_CONTEXT.targetDate}</dd>
          </div>
          <div>
            <dt>Transport &amp; Duration</dt>
            <dd>
              {FICTIONAL_CONTEXT.categoryLabel} · {FICTIONAL_CONTEXT.quantity} nights
            </dd>
          </div>
        </dl>
      </section>

      {/* Stage 1: Active presenter entry at Step 3 */}
      {stage === 'entry' ? (
        <div className="workspace-layout">
          <form className="panel stack-lg" onSubmit={handleStartInterruption} noValidate>
            <div className="stack-sm">
              <p className="page-eyebrow">Step 3 of 4 · Budget &amp; Justification</p>
              <h2>Enter Request Budget</h2>
              <p className="muted">
                Enter the fictional quoted rate of <strong className="mono">USD 200</strong> per
                night and a short justification (at least 20 characters).
              </p>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="viva-entry-unitCost">
                {unitCostField.label} *
              </label>
              <input
                id="viva-entry-unitCost"
                type="number"
                className={`field-control ${entryErrors.unitCost ? 'field-control-error' : ''}`.trim()}
                value={unitCostInput}
                placeholder="200"
                aria-invalid={entryErrors.unitCost ? 'true' : undefined}
                onChange={(e) => {
                  setUnitCostInput(e.target.value);
                  if (entryErrors.unitCost) {
                    setEntryErrors((prev) => ({ ...prev, unitCost: '' }));
                  }
                }}
              />
              {entryErrors.unitCost ? (
                <p className="field-error" role="alert">
                  {entryErrors.unitCost}
                </p>
              ) : null}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="viva-entry-justification">
                {justificationField.label} *
              </label>
              <textarea
                id="viva-entry-justification"
                rows={3}
                className={`field-control field-textarea ${entryErrors.justification ? 'field-control-error' : ''}`.trim()}
                value={justificationInput}
                placeholder="Explain briefly how attending supports your project or coursework."
                aria-invalid={entryErrors.justification ? 'true' : undefined}
                onChange={(e) => {
                  setJustificationInput(e.target.value);
                  if (entryErrors.justification) {
                    setEntryErrors((prev) => ({ ...prev, justification: '' }));
                  }
                }}
              />
              {entryErrors.justification ? (
                <p className="field-error" role="alert">
                  {entryErrors.justification}
                </p>
              ) : (
                <p className="field-help">Minimum 20 characters.</p>
              )}
            </div>

            <div className="form-footer">
              <Button type="submit" variant="primary">
                Continue &amp; Trigger Interruption
              </Button>
            </div>
          </form>

          <ConstraintsPanel scenario={BASE_SCENARIO} env={liveEnv} />
        </div>
      ) : null}

      {/* Stage 3: Equivalent side-by-side Mode A vs. Mode B recovery */}
      {stage === 'compare' ? (
        <section className="stack-lg" aria-labelledby="viva-compare-heading">
          <div className="panel-header-row">
            <div>
              <p className="page-eyebrow">Post-Interruption Recovery Comparison</p>
              <h2 id="viva-compare-heading">
                Lodging cap changed during interruption:{' '}
                <span className="mono">USD 220 → USD 180</span>
              </h2>
            </div>
            {!showRecovery ? (
              <Button variant="secondary" onClick={() => setShowRecovery(true)}>
                Show Recovery Summary
              </Button>
            ) : null}
          </div>

          <div className="viva-compare-grid">
            <article className="panel stack-md" aria-labelledby="viva-mode-a-heading">
              <div className="stack-sm">
                <p className="page-eyebrow">Mode A · Conventional Baseline</p>
                <h3 id="viva-mode-a-heading">Live Constraints Only</h3>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="viva-mode-a-unitCost">
                  {unitCostField.label}
                </label>
                <input
                  id="viva-mode-a-unitCost"
                  type="number"
                  className={`field-control ${modeAError ? 'field-control-error' : ''}`.trim()}
                  value={modeAValue}
                  aria-invalid={modeAError ? 'true' : undefined}
                  onChange={(e) => setModeAValue(e.target.value)}
                />
                {modeAError ? (
                  <p className="field-error" role="alert">
                    {modeAError}
                  </p>
                ) : (
                  <p className="field-help">Complies with updated limit.</p>
                )}
              </div>

              <ConstraintsPanel scenario={BASE_SCENARIO} env={liveEnv} />
            </article>

            <article className="panel stack-md" aria-labelledby="viva-mode-b-heading">
              <div className="stack-sm">
                <p className="page-eyebrow">Mode B · ContextClue</p>
                <h3 id="viva-mode-b-heading">Context Recovery &amp; Action Cue</h3>
              </div>

              {showRecovery ? (
                <ContextRecoveryPanel
                  capsule={capsule}
                  changes={changes}
                  onPrimaryAction={handleRecoveryPrimary}
                  onDismiss={handleRecoveryDismiss}
                />
              ) : null}

              <div
                className={`field-group ${modeBAnchored ? 'field-recovery-anchor' : ''}`.trim()}
              >
                <label className="field-label" htmlFor="viva-mode-b-unitCost">
                  {unitCostField.label}
                  {modeBAnchored ? (
                    <span className="anchor-label">(Updated policy field)</span>
                  ) : null}
                </label>
                <input
                  ref={modeBInputRef}
                  id="viva-mode-b-unitCost"
                  type="number"
                  className={`field-control ${modeBError ? 'field-control-error' : ''}`.trim()}
                  value={modeBValue}
                  aria-invalid={modeBError ? 'true' : undefined}
                  onChange={(e) => {
                    setModeBValue(e.target.value);
                    if (submitError) setSubmitError('');
                  }}
                />
                {modeBError ? (
                  <p className="field-error" role="alert">
                    {modeBError}
                  </p>
                ) : (
                  <p className="field-help">
                    Updated manually — ready to submit ({FICTIONAL_CONTEXT.quantity} × USD{' '}
                    {modeBValue} = USD {Number(FICTIONAL_CONTEXT.quantity) * Number(modeBValue)}).
                  </p>
                )}
              </div>

              {submitError ? (
                <NoticeBanner title="Cannot submit yet" tone="warning">
                  {submitError}
                </NoticeBanner>
              ) : null}

              <div className="actions-row">
                <Button variant="primary" onClick={handleFinalSubmit}>
                  Review &amp; Submit Synthetic Request
                </Button>
              </div>
            </article>
          </div>
        </section>
      ) : null}

      {/* Stage 4: Final review & submission confirmation */}
      {stage === 'submitted' ? (
        <section className="panel stack-md" aria-labelledby="viva-submitted-heading">
          <div className="stack-sm">
            <p className="page-eyebrow">Synthetic Demo Completed · Not Saved to Study Data</p>
            <h2 id="viva-submitted-heading">Conference Travel Request Submitted</h2>
            <p className="muted">
              Your updated request passed validation against the revised{' '}
              <strong className="mono">USD {liveEnv.unitCap}</strong> lodging cap.
            </p>
          </div>

          <dl className="constraints-list">
            <div>
              <dt>Demo Reference</dt>
              <dd className="mono">{confirmationId}</dd>
            </div>
            <div>
              <dt>Corrected Lodging Cost</dt>
              <dd className="mono">USD {modeBValue} / night</dd>
            </div>
            <div>
              <dt>Total Estimate</dt>
              <dd className="mono">
                USD {Number(FICTIONAL_CONTEXT.quantity) * Number(modeBValue)}
              </dd>
            </div>
            <div>
              <dt>Justification</dt>
              <dd>{justificationInput}</dd>
            </div>
          </dl>

          <div className="actions-row">
            <Button variant="primary" onClick={resetDemo}>
              Run Demo Again
            </Button>
            <Button variant="ghost" onClick={() => onNavigate('/run')}>
              Open Full Study Workspace
            </Button>
          </div>
        </section>
      ) : null}

      {/* Progressive disclosure: collapsible technical event timeline */}
      <details className="panel-subtle stack-sm">
        <summary className="field-label" style={{ cursor: 'pointer' }}>
          Technical event timeline ({events.length} events)
        </summary>
        <ol className="viva-timeline" style={{ marginTop: 'var(--space-3)' }}>
          {events.map((evt) => (
            <li key={evt.eventId} className="viva-timeline-item">
              <span className="mono muted">{formatEventTime(evt.timestamp)}</span>
              <strong className="mono">{evt.type}</strong>
              <span className="muted">
                {evt.fieldId ? `field: ${evt.fieldId}` : `step: ${(evt.stepIndex ?? 0) + 1}`}
              </span>
            </li>
          ))}
        </ol>
      </details>

      {/* Real active secondary interruption overlay */}
      <InterruptionOverlay
        open={stage === 'interrupted'}
        variant={SECONDARY_TASK_VARIANTS.V1}
        requireResponses
        minDurationSec={minInterruptionSec}
        onReturn={handleReturnFromInterruption}
        onRequestWithdraw={resetDemo}
      />
    </div>
  );
}

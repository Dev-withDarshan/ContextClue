import { useRef, useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../data/scenarios.js';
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
import { ContextRecoveryPanel } from '../components/recovery/ContextRecoveryPanel.jsx';
import { ConstraintsPanel } from '../components/task/ConstraintsPanel.jsx';

function buildPrefilledValues(scenario) {
  return {
    requesterRef: scenario.id === 'S1' ? 'VIVA-S1' : 'VIVA-S2',
    title:
      scenario.id === 'S1'
        ? 'Annual HCI Symposium (Synthetic Demo)'
        : 'Usability Testing Kit (Synthetic Demo)',
    targetDate: '2027-02-01',
    category: scenario.steps[1].fields[0].options[0].value,
    vendor: scenario.id === 'S1' ? 'Campus Partner Hotel' : 'Approved Campus Supplier',
    quantity: '2',
    unitCost: '200',
    totalEstimate: '400',
    justification:
      'Synthetic pre-filled demonstration request prepared for a 60–90 second project viva walkthrough.',
    policyAck: false,
    reviewNote: ''
  };
}

function makeStartEvents() {
  return [
    createInteractionEvent(EVENT_TYPES.TRIAL_START, {
      stepIndex: 2,
      fieldId: 'unitCost',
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

export function VivaDemoPage({ onNavigate }) {
  const [scenarioId, setScenarioId] = useState('S1');
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.S1;

  const [interrupted, setInterrupted] = useState(false);
  const [liveEnv, setLiveEnv] = useState(() => ({ ...SCENARIOS.S1.initialEnv }));
  const [capsule, setCapsule] = useState(null);
  const [changes, setChanges] = useState([]);
  const [showRecovery, setShowRecovery] = useState(false);
  const [modeAValue, setModeAValue] = useState('200');
  const [modeBValue, setModeBValue] = useState('200');
  const [modeBAnchored, setModeBAnchored] = useState(false);
  const [events, setEvents] = useState(makeStartEvents);

  const modeBInputRef = useRef(null);
  const unitCostField = scenario.steps[2].fields.find((f) => f.id === 'unitCost');

  const logEvent = (type, payload = {}) => {
    setEvents((prev) => appendUniqueEvent(prev, createInteractionEvent(type, payload)));
  };

  const resetDemo = (nextScenarioId = scenarioId) => {
    const nextScenario = SCENARIOS[nextScenarioId] || SCENARIOS.S1;
    setScenarioId(nextScenarioId);
    setInterrupted(false);
    setLiveEnv({ ...nextScenario.initialEnv });
    setCapsule(null);
    setChanges([]);
    setShowRecovery(false);
    setModeAValue('200');
    setModeBValue('200');
    setModeBAnchored(false);
    setEvents(makeStartEvents());
  };

  const handleTriggerInterruption = () => {
    if (interrupted) return;
    const preEnv = { ...scenario.initialEnv };
    const values = buildPrefilledValues(scenario);

    const captured = createContextCapsule({
      trialId: `viva_demo_${scenario.id}`,
      scenario,
      stepIndex: 2,
      visitedMaxStep: 2,
      values,
      lastFieldId: 'unitCost',
      envSnapshot: preEnv
    });
    const { nextEnv } = applyEnvironmentMutation(scenario, preEnv, false);
    const detected = detectEnvironmentChanges(scenario, preEnv, nextEnv);

    setCapsule(captured);
    setLiveEnv(nextEnv);
    setChanges(detected);
    setShowRecovery(true);
    setInterrupted(true);
    setModeBAnchored(false);

    setEvents((prev) => {
      let next = appendUniqueEvent(
        prev,
        createInteractionEvent(EVENT_TYPES.INTERRUPTION_START, {
          stepIndex: 2,
          fieldId: 'unitCost',
          isUserInitiated: true
        })
      );
      next = appendUniqueEvent(
        next,
        createInteractionEvent(EVENT_TYPES.INTERRUPTION_RETURN, {
          stepIndex: 2,
          isUserInitiated: true
        })
      );
      return next;
    });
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

  const handleModeBChange = (nextVal) => {
    setModeBValue(nextVal);
    const err = validateField(
      unitCostField,
      nextVal,
      { ...buildPrefilledValues(scenario), unitCost: nextVal },
      liveEnv
    );
    if (!err && nextVal !== '200') {
      logEvent(EVENT_TYPES.FIELD_COMMIT, {
        stepIndex: 2,
        fieldId: 'unitCost',
        isValid: true,
        didChange: true,
        isUserInitiated: true
      });
    } else if (err) {
      logEvent(EVENT_TYPES.VALIDATION_ERROR, {
        stepIndex: 2,
        fieldId: 'unitCost',
        constraintError: true,
        constraintKey: 'unitCap',
        isValid: false,
        didChange: false,
        isUserInitiated: true
      });
    }
  };

  const modeAError = validateField(
    unitCostField,
    modeAValue,
    { ...buildPrefilledValues(scenario), unitCost: modeAValue },
    liveEnv
  );
  const modeBError = validateField(
    unitCostField,
    modeBValue,
    { ...buildPrefilledValues(scenario), unitCost: modeBValue },
    liveEnv
  );

  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Professor-Facing · Synthetic Classroom Demo</p>
            <h1>Quick Viva Demo (60–90 Seconds)</h1>
            <p className="page-lead">
              Pre-filled at Step 3 ({scenario.id}: {scenario.title}) with zero questionnaires and
              zero writes to research storage.
            </p>
          </div>

          <div className="actions-row">
            <div className="scenario-switch" role="group" aria-label="Demo scenario">
              {SCENARIO_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segment-btn ${scenarioId === item.id ? 'segment-btn-active' : ''}`.trim()}
                  aria-pressed={scenarioId === item.id}
                  onClick={() => resetDemo(item.id)}
                >
                  {item.id}
                </button>
              ))}
            </div>
            <Button variant="secondary" onClick={() => resetDemo(scenarioId)}>
              Reset Demo
            </Button>
            <Button variant="ghost" onClick={() => onNavigate('/')}>
              Back to Overview
            </Button>
          </div>
        </div>
      </section>

      <NoticeBanner title="Synthetic demonstration data — excluded from research records">
        This walkthrough runs purely in temporary browser memory to illustrate the Context Capsule,
        Change-Awareness Engine, and Mode A vs. Mode B recovery cues. It never writes to Pilot or
        Formal study datasets and displays no simulated human scores.
      </NoticeBanner>

      {!interrupted ? (
        <section className="panel stack-md" aria-labelledby="viva-step3-heading">
          <div className="panel-header-row">
            <div className="stack-sm">
              <p className="page-eyebrow">Pre-Interruption State · Step 3 of 4 (Pre-filled)</p>
              <h2 id="viva-step3-heading">Ready at Quoted Cost Checkpoint</h2>
              <p className="muted">
                Steps 1–2 are pre-filled. Current policy cap is{' '}
                <strong className="mono">
                  {liveEnv.currency} {liveEnv.unitCap}
                </strong>{' '}
                and entered quote is <strong className="mono">{liveEnv.currency} 200</strong>.
                Trigger the interruption to capture an immutable Context Capsule and apply the{' '}
                <span className="mono">220 → 180</span> policy mutation.
              </p>
            </div>
            <Button variant="primary" onClick={handleTriggerInterruption}>
              Trigger Interruption Now
            </Button>
          </div>
        </section>
      ) : (
        <section className="stack-lg" aria-labelledby="viva-compare-heading">
          <div className="panel-header-row">
            <div>
              <p className="page-eyebrow">Post-Interruption Side-by-Side Comparison</p>
              <h2 id="viva-compare-heading">
                Policy updated: <span className="mono">USD 220 → USD 180</span>
              </h2>
            </div>
            {!showRecovery ? (
              <Button variant="secondary" onClick={() => setShowRecovery(true)}>
                Show Recovery Summary
              </Button>
            ) : null}
          </div>

          <div className="viva-compare-grid">
            {/* Mode A — Fair Conventional Baseline */}
            <article className="panel stack-md" aria-labelledby="viva-mode-a-heading">
              <div className="stack-sm">
                <p className="page-eyebrow">Mode A · Conventional Baseline</p>
                <h3 id="viva-mode-a-heading">No Recovery Summary</h3>
                <p className="muted">
                  Inputs are preserved and the live constraints update fairly, with no explicit
                  old-to-new change diff or jump cue.
                </p>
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
                  <p className="field-help">Value complies with updated policy limit.</p>
                )}
              </div>

              <ConstraintsPanel scenario={scenario} env={liveEnv} />
            </article>

            {/* Mode B — ContextClue Recovery */}
            <article className="panel stack-md" aria-labelledby="viva-mode-b-heading">
              <div className="stack-sm">
                <p className="page-eyebrow">Mode B · ContextClue</p>
                <h3 id="viva-mode-b-heading">Context Capsule &amp; Recovery Cue</h3>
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
                  onChange={(e) => handleModeBChange(e.target.value)}
                />
                {modeBError ? (
                  <p className="field-error" role="alert">
                    {modeBError}
                  </p>
                ) : (
                  <p className="field-help">
                    Corrected manually — ContextClue never auto-edits the participant&apos;s answer.
                  </p>
                )}
              </div>
            </article>
          </div>
        </section>
      )}

      <section className="panel stack-sm" aria-labelledby="viva-timeline-heading">
        <h2 id="viva-timeline-heading">Live Demonstration Event Timeline</h2>
        <ol className="viva-timeline">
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
      </section>
    </div>
  );
}

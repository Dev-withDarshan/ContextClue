import { useEffect, useRef } from 'react';
import { Button } from '../common/Button.jsx';

export function ContextRecoveryPanel({
  capsule,
  changes,
  onPrimaryAction,
  onDismiss
}) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!capsule) return null;

  const primaryChange = changes && changes.length > 0 ? changes[0] : null;
  const primaryLabel = primaryChange
    ? `Review ${primaryChange.label.replace(/ updated$/i, '')}`
    : 'Continue to Task';

  return (
    <section
      className="recovery-panel stack-md"
      aria-labelledby="recovery-panel-heading"
    >
      <div className="panel-header-row">
        <div className="stack-sm">
          <p className="page-eyebrow">Context Recovery</p>
          <h2 id="recovery-panel-heading" ref={headingRef} tabIndex={-1}>
            Summary of where you stopped
          </h2>
        </div>
      </div>

      <div className="recovery-zones">
        <section className="recovery-zone" aria-labelledby="recovery-zone-where">
          <h3 id="recovery-zone-where" className="recovery-zone-title">
            1. Where You Stopped
          </h3>
          <p className="recovery-main-line">
            <strong>{capsule.scenarioTitle}</strong> — Step {capsule.stepIndex + 1}:{' '}
            {capsule.currentStepLabel}
          </p>
          {capsule.lastFieldLabel ? (
            <p className="field-help">
              Last active field: <strong>{capsule.lastFieldLabel}</strong>
            </p>
          ) : null}
          <details className="recovery-disclosure">
            <summary className="field-help">
              Show step status ({(capsule.completedSteps || []).length} completed,{' '}
              {(capsule.pendingSteps || []).length} pending)
            </summary>
            <ul className="recovery-steps-list" aria-label="Step summary">
              {(capsule.completedSteps || []).map((step) => (
                <li key={step.id} className="recovery-step-done">
                  Step {step.index + 1}: {step.label} (completed)
                </li>
              ))}
              {(capsule.invalidSteps || []).map((step) => (
                <li key={step.id} className="recovery-step-invalid">
                  Step {step.index + 1}: {step.label} (needs attention)
                </li>
              ))}
              {(capsule.pendingSteps || []).map((step) => (
                <li key={step.id} className="recovery-step-pending">
                  Step {step.index + 1}: {step.label} (pending)
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="recovery-zone" aria-labelledby="recovery-zone-changed">
          <h3 id="recovery-zone-changed" className="recovery-zone-title">
            2. What Changed While You Were Away
          </h3>
          {changes && changes.length > 0 ? (
            <ul className="change-list">
              {changes.map((chg) => (
                <li key={chg.id} className="change-item">
                  <div className="change-label">{chg.label}</div>
                  <div className="change-diff mono">
                    <span>{chg.previousValue}</span>
                    <span aria-hidden="true"> → </span>
                    <strong>{chg.newValue}</strong>
                  </div>
                  <p className="field-help">{chg.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No policy constraints changed while you were away.</p>
          )}
        </section>

        <section className="recovery-zone" aria-labelledby="recovery-zone-next">
          <h3 id="recovery-zone-next" className="recovery-zone-title">
            3. Recommended Next Action
          </h3>
          <p className="muted">
            {primaryChange
              ? primaryChange.recommendedAction
              : 'Continue reviewing your entries and proceed to submission.'}
          </p>
          <div className="actions-row">
            <Button
              variant="primary"
              onClick={() => onPrimaryAction(primaryChange)}
            >
              {primaryLabel}
            </Button>
            <Button variant="secondary" onClick={onDismiss}>
              Dismiss &amp; Continue
            </Button>
          </div>
        </section>
      </div>
    </section>
  );
}

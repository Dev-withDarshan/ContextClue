import { useEffect, useRef, useState } from 'react';
import {
  evaluateSecondaryTask,
  SECONDARY_TASK_VARIANTS
} from '../../data/interruptions.js';
import { getMonotonicMs } from '../../engine/events.js';
import { Button } from '../common/Button.jsx';

/**
 * Controlled interruption overlay with matched active secondary task (Protocol v1.2).
 *
 * Safeguards:
 * - `paused` hides the overlay and releases its focus trap while ExitSessionDialog is open,
 *   WITHOUT resetting remainingSec, entered responses, variant, or start timestamp.
 * - Pilot/Formal sessions require BOTH minDurationSec elapsed AND all items answered
 *   (any option including incorrect or "Not sure" is accepted; never traps participant).
 * - Demo sessions allow returning as soon as minDurationSec elapses.
 */
export function InterruptionOverlay({
  open,
  paused = false,
  variant = SECONDARY_TASK_VARIANTS.V1,
  requireResponses = true,
  minDurationSec = 10,
  onReturn,
  onRequestWithdraw = null
}) {
  const safeVariant = variant || SECONDARY_TASK_VARIANTS.V1;
  const items = safeVariant.items || [];

  const [remainingSec, setRemainingSec] = useState(minDurationSec);
  const [responses, setResponses] = useState({});
  const [returning, setReturning] = useState(false);

  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const returnedOnceRef = useRef(false);
  const startedMonoRef = useRef(null);
  const firstInteractionMonoRef = useRef(null);

  // Initialize state ONLY when transitioning from closed -> open (never when un-pausing!)
  useEffect(() => {
    if (!open) {
      startedMonoRef.current = null;
      firstInteractionMonoRef.current = null;
      return undefined;
    }
    returnedOnceRef.current = false;
    setReturning(false);
    setResponses({});
    setRemainingSec(minDurationSec);
    startedMonoRef.current = getMonotonicMs();
    firstInteractionMonoRef.current = null;
    if (!paused) {
      headingRef.current?.focus();
    }

    let timer = null;
    if (minDurationSec > 0) {
      timer = window.setInterval(() => {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            window.clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) window.clearInterval(timer);
    };
    // Intentionally exclude `paused` so cancelling ExitSessionDialog never resets timer/responses
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, minDurationSec, safeVariant.id]);

  // Focus containment + scroll lock active ONLY while open && !paused
  useEffect(() => {
    if (!open || paused) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, paused]);

  if (!open) return null;

  const answeredCount = items.filter((item) => Boolean(responses[item.id])).length;
  const allAnswered = items.length === 0 || answeredCount === items.length;
  const responsesSatisfied = !requireResponses || allAnswered;
  const canReturn = remainingSec === 0 && responsesSatisfied && !returning;

  const handleOptionChange = (itemId, value) => {
    if (firstInteractionMonoRef.current === null) {
      firstInteractionMonoRef.current = getMonotonicMs();
    }
    setResponses((prev) => ({ ...prev, [itemId]: value }));
  };

  const handleReturnClick = () => {
    if (!canReturn || returnedOnceRef.current) return;
    returnedOnceRef.current = true;
    setReturning(true);
    const nowMono = getMonotonicMs();
    const evaluation = evaluateSecondaryTask(safeVariant, responses);
    const responseTimeMs =
      startedMonoRef.current !== null && nowMono >= startedMonoRef.current
        ? Math.round(nowMono - startedMonoRef.current)
        : null;
    const secondaryResult = {
      ...evaluation,
      responseTimeMs,
      responses: { ...responses }
    };
    const firstCode = items[0] ? responses[items[0].id] || '' : '';
    onReturn(firstCode, secondaryResult);
  };

  let statusLabel = 'Ready to return';
  if (remainingSec > 0) {
    statusLabel = `Wait ${remainingSec}s`;
  } else if (!responsesSatisfied) {
    statusLabel = `${answeredCount}/${items.length} answered`;
  }

  let returnLabel = 'Return to Task';
  if (remainingSec > 0) {
    returnLabel = `Return to Task (${remainingSec}s)`;
  } else if (!responsesSatisfied) {
    returnLabel = `Answer ${items.length - answeredCount} more to return`;
  }

  return (
    <div
      className="interruption-backdrop"
      hidden={paused}
      aria-hidden={paused ? 'true' : undefined}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="interruption-title"
      aria-describedby="interruption-desc"
    >
      <div ref={dialogRef} className="interruption-panel stack-lg">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Controlled Interruption · {safeVariant.title}</p>
            <h2 id="interruption-title" ref={headingRef} tabIndex={-1}>
              Brief Coordinator Check
            </h2>
          </div>
          <span className="status-tag mono" aria-live="polite">
            {statusLabel}
          </span>
        </div>

        <p id="interruption-desc" className="muted">
          Please complete this brief coordinator check before returning. Your previously entered
          form work is preserved.
        </p>

        <div className="panel-subtle" role="region" aria-label="Coordinator message">
          <p>{safeVariant.message}</p>
        </div>

        <div className="stack-md">
          {items.map((item, idx) => (
            <fieldset key={item.id} className="lookup-fieldset">
              <legend className="field-label">
                {idx + 1}. {item.prompt}
                {requireResponses ? ' *' : ' (optional)'}
              </legend>
              <div className="lookup-options">
                {item.options.map((opt) => (
                  <label key={opt.value} className="checkbox-label">
                    <input
                      type="radio"
                      name={`interruption-${item.id}`}
                      value={opt.value}
                      checked={responses[item.id] === opt.value}
                      onChange={() => handleOptionChange(item.id, opt.value)}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="form-footer">
          {onRequestWithdraw ? (
            <Button variant="ghost" onClick={onRequestWithdraw}>
              Withdraw / End Session
            </Button>
          ) : (
            <span />
          )}
          <Button
            variant="primary"
            disabled={!canReturn}
            onClick={handleReturnClick}
          >
            {returnLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

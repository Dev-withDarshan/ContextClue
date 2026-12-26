import { useEffect, useRef, useState } from 'react';
import { Button } from '../common/Button.jsx';

const CHECK_OPTIONS = [
  { value: 'TRV-26', label: 'TRV-26 (Prior Fiscal Year)' },
  { value: 'TRV-27', label: 'TRV-27 (FY27 Academic Study)' },
  { value: 'OPS-27', label: 'OPS-27 (Facilities Operations)' }
];

export function InterruptionOverlay({
  open,
  minDurationSec = 10,
  onReturn,
  onRequestWithdraw = null
}) {
  const [remainingSec, setRemainingSec] = useState(minDurationSec);
  const [selectedCode, setSelectedCode] = useState('');
  const [returning, setReturning] = useState(false);
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const returnedOnceRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    returnedOnceRef.current = false;
    setReturning(false);
    setSelectedCode('');
    setRemainingSec(minDurationSec);
    headingRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // IA-023: Focus containment inside the interruption overlay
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
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, minDurationSec]);

  if (!open) return null;

  const canReturn = remainingSec === 0 && !returning;

  const handleReturnClick = () => {
    if (!canReturn || returnedOnceRef.current) return;
    returnedOnceRef.current = true;
    setReturning(true);
    onReturn(selectedCode);
  };

  return (
    <div
      className="interruption-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="interruption-title"
      aria-describedby="interruption-desc"
    >
      <div ref={dialogRef} className="interruption-panel stack-lg">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Controlled Interruption</p>
            <h2 id="interruption-title" ref={headingRef} tabIndex={-1}>
              Brief Task Pause
            </h2>
          </div>
          <span className="status-tag mono" aria-live="polite">
            {remainingSec > 0 ? `Wait ${remainingSec}s` : 'Ready to return'}
          </span>
        </div>

        <p id="interruption-desc" className="muted">
          Please pause your current request for a moment. Your previously entered work is preserved.
        </p>

        <fieldset className="lookup-fieldset">
          <legend className="field-label">Optional quick coordinator check (synthetic)</legend>
          <p className="field-help">
            Which code below corresponds to <strong>FY27 Academic Study</strong>? (Optional — the
            same prompt appears in both modes.)
          </p>
          <div className="lookup-options">
            {CHECK_OPTIONS.map((opt) => (
              <label key={opt.value} className="checkbox-label">
                <input
                  type="radio"
                  name="interruption-check"
                  value={opt.value}
                  checked={selectedCode === opt.value}
                  onChange={(e) => setSelectedCode(e.target.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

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
            {remainingSec > 0 ? `Return to Task (${remainingSec}s)` : 'Return to Task'}
          </Button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { Button } from './Button.jsx';

/**
 * Accessible three-choice session exit dialog (RG-05).
 * Provides Tab/Shift+Tab focus containment, Escape -> Return to Session,
 * body scroll lock, focus restoration to the triggering button, and
 * honest storage-removal error feedback.
 */
export function ExitSessionDialog({
  open,
  cleanupWarning = '',
  onReturn,
  onAbandon,
  onWithdraw
}) {
  const dialogRef = useRef(null);
  const returnBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    returnBtnRef.current?.focus();

    const getFocusable = () => {
      if (!dialogRef.current) return [];
      return Array.from(
        dialogRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onReturn();
        return;
      }
      if (event.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !dialogRef.current?.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function') {
        requestAnimationFrame(() => {
          prev.focus();
        });
      }
    };
  }, [open, onReturn]);

  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="dialog-panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="end-dialog-title"
        aria-describedby="end-dialog-desc"
      >
        <h2 id="end-dialog-title">End this active session?</h2>
        <p id="end-dialog-desc" className="muted">
          Choose how you want to exit this session. You may return to continue, record it as
          abandoned (excluded from primary comparisons), or withdraw completely without saving any
          record.
        </p>
        {cleanupWarning ? (
          <div className="notice notice-warning" role="alert">
            <div className="notice-title">Storage removal warning</div>
            <div>{cleanupWarning}</div>
          </div>
        ) : null}
        <div className="actions-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Button ref={returnBtnRef} variant="secondary" onClick={onReturn}>
            Return to Session
          </Button>
          <Button variant="secondary" onClick={onAbandon}>
            Record as Abandoned
          </Button>
          <Button variant="danger" onClick={onWithdraw}>
            {cleanupWarning ? 'Retry Withdrawal' : 'Withdraw Without Saving'}
          </Button>
        </div>
      </div>
    </div>
  );
}

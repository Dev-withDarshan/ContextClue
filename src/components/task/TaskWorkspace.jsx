import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyFormValues } from '../../data/scenarios.js';
import {
  createInteractionEvent,
  validateAllSteps,
  validateField,
  validateStep
} from '../../engine/index.js';
import {
  clearScenarioDraft,
  isLocalStorageAvailable,
  loadScenarioDraft,
  saveScenarioDraft
} from '../../state/storage.js';
import { Button } from '../common/Button.jsx';
import { ConfirmDialog } from '../common/ConfirmDialog.jsx';
import { NoticeBanner } from '../common/NoticeBanner.jsx';
import { ConstraintsPanel } from './ConstraintsPanel.jsx';
import { FormField } from './FormField.jsx';
import { ReviewStep } from './ReviewStep.jsx';
import { StepProgress } from './StepProgress.jsx';

function buildInitialState(scenario) {
  const storageAvailable = isLocalStorageAvailable();
  const emptyValues = createEmptyFormValues(scenario);

  if (!storageAvailable) {
    return {
      stepIndex: 0,
      visitedMaxStep: 0,
      values: emptyValues,
      status: 'in_progress',
      submissionId: null,
      submittedAt: null,
      refreshCount: 0,
      storageWarning: 'Browser local storage is unavailable. Your draft stays in memory only until this page closes.',
      restoredFromDraft: false
    };
  }

  const loaded = loadScenarioDraft(scenario.id);
  if (loaded.ok && loaded.reason === 'loaded' && loaded.value) {
    const draft = loaded.value;
    const mergedValues = { ...emptyValues, ...draft.values };
    const nextRefreshCount = draft.status === 'in_progress'
      ? (draft.refreshCount || 0) + 1
      : (draft.refreshCount || 0);

    return {
      stepIndex: draft.stepIndex,
      visitedMaxStep: draft.stepIndex,
      values: mergedValues,
      status: draft.status,
      submissionId: draft.submissionId || null,
      submittedAt: draft.submittedAt || null,
      refreshCount: nextRefreshCount,
      storageWarning: '',
      restoredFromDraft: draft.status === 'in_progress'
    };
  }

  if (!loaded.ok) {
    const reasonMessages = {
      corrupt: 'Saved draft data was corrupted and could not be read. A fresh draft has been started.',
      unsupported_version: 'Saved draft used an unsupported schema version. A fresh draft has been started.',
      invalid_shape: 'Saved draft had an invalid format. A fresh draft has been started.',
      invalid_values: 'Saved draft values were invalid. A fresh draft has been started.',
      invalid_step: 'Saved draft step index was invalid. A fresh draft has been started.',
      invalid_status: 'Saved draft status was invalid. A fresh draft has been started.'
    };
    return {
      stepIndex: 0,
      visitedMaxStep: 0,
      values: emptyValues,
      status: 'in_progress',
      submissionId: null,
      submittedAt: null,
      refreshCount: 0,
      storageWarning: reasonMessages[loaded.reason] || 'Saved draft could not be restored. A fresh draft has been started.',
      restoredFromDraft: false
    };
  }

  return {
    stepIndex: 0,
    visitedMaxStep: 0,
    values: emptyValues,
    status: 'in_progress',
    submissionId: null,
    submittedAt: null,
    refreshCount: 0,
    storageWarning: '',
    restoredFromDraft: false
  };
}

export function TaskWorkspace({ scenario, envOverride = null, onEvent = null }) {
  const env = envOverride || scenario.initialEnv;
  const [state, setState] = useState(() => buildInitialState(scenario));
  const [errors, setErrors] = useState({});
  const [saveMessage, setSaveMessage] = useState('');
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const stepHeadingRef = useRef(null);
  const hydratedRef = useRef(false);

  const emitEvent = useCallback(
    (type, payload = {}) => {
      if (typeof onEvent === 'function') {
        onEvent(createInteractionEvent(type, payload));
      }
    },
    [onEvent]
  );

  // Persist draft automatically after meaningful state changes
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }
    const hasAnyValue = Object.values(state.values).some(
      (v) => v !== '' && v !== false && v !== null && v !== undefined
    );
    if (!hasAnyValue && state.stepIndex === 0 && state.status === 'in_progress') {
      return;
    }
    const saved = saveScenarioDraft(scenario.id, state);
    if (saved.ok) {
      setSaveMessage('Draft saved locally');
    } else if (saved.reason === 'write_failed') {
      setState((prev) => ({
        ...prev,
        storageWarning: 'Unable to save draft to browser storage (storage may be full). Your entries remain active in this tab.'
      }));
    } else if (saved.reason === 'unavailable') {
      setSaveMessage('');
    }
  }, [scenario.id, state]);

  const currentStep = scenario.steps[state.stepIndex];
  const isLastStep = state.stepIndex === scenario.steps.length - 1;

  const focusStepHeading = () => {
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const handleFieldChange = (fieldId, nextValue) => {
    setState((prev) => ({
      ...prev,
      values: { ...prev.values, [fieldId]: nextValue },
      restoredFromDraft: false
    }));

    const fieldDef = currentStep.fields.find((f) => f.id === fieldId);
    if (fieldDef && errors[fieldId]) {
      const nextValues = { ...state.values, [fieldId]: nextValue };
      const fieldError = validateField(fieldDef, nextValue, nextValues, env);
      setErrors((prev) => {
        const updated = { ...prev };
        if (fieldError) {
          updated[fieldId] = fieldError;
        } else {
          delete updated[fieldId];
        }
        return updated;
      });
    }

    emitEvent('field_change', { stepIndex: state.stepIndex, fieldId });
  };

  const handleFieldFocus = (fieldId) => {
    emitEvent('field_focus', { stepIndex: state.stepIndex, fieldId });
  };

  const goToStep = (targetIndex) => {
    setState((prev) => ({
      ...prev,
      stepIndex: targetIndex,
      visitedMaxStep: Math.max(prev.visitedMaxStep, targetIndex)
    }));
    emitEvent('step_nav', { stepIndex: targetIndex });
    focusStepHeading();
  };

  const handleNext = () => {
    const check = validateStep(currentStep, state.values, env);
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, ...check.errors }));
      emitEvent('validation_error', { stepIndex: state.stepIndex });
      const firstErrorField = currentStep.fields.find((f) => check.errors[f.id]);
      if (firstErrorField) {
        document.getElementById(`field-${firstErrorField.id}`)?.focus();
      }
      return;
    }
    setErrors({});
    goToStep(state.stepIndex + 1);
  };

  const handlePrevious = () => {
    goToStep(Math.max(0, state.stepIndex - 1));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitLockRef.current || state.status === 'submitted') {
      return;
    }

    const fullCheck = validateAllSteps(scenario, state.values, env);
    if (!fullCheck.valid) {
      setErrors(fullCheck.errors);
      emitEvent('validation_error', { stepIndex: state.stepIndex });
      if (fullCheck.firstInvalidStepIndex !== state.stepIndex) {
        goToStep(fullCheck.firstInvalidStepIndex);
      }
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    const submissionId = `${scenario.id}-${Date.now().toString(36).toUpperCase()}`;
    const submittedAt = new Date().toISOString();

    setErrors({});
    setState((prev) => ({
      ...prev,
      status: 'submitted',
      submissionId,
      submittedAt,
      restoredFromDraft: false
    }));
    emitEvent('submit_success', { stepIndex: state.stepIndex });
    setIsSubmitting(false);
    focusStepHeading();
  };

  const handleConfirmDiscard = () => {
    clearScenarioDraft(scenario.id);
    submitLockRef.current = false;
    setConfirmDiscardOpen(false);
    setErrors({});
    setSaveMessage('');
    setState({
      stepIndex: 0,
      visitedMaxStep: 0,
      values: createEmptyFormValues(scenario),
      status: 'in_progress',
      submissionId: null,
      submittedAt: null,
      refreshCount: 0,
      storageWarning: isLocalStorageAvailable()
        ? ''
        : 'Browser local storage is unavailable. Your draft stays in memory only until this page closes.',
      restoredFromDraft: false
    });
    emitEvent('draft_discarded', { stepIndex: 0 });
    focusStepHeading();
  };

  if (state.status === 'submitted') {
    return (
      <section className="panel stack-lg" aria-labelledby="submission-complete-heading">
        <div className="stack-sm">
          <p className="page-eyebrow">Request Submitted (Synthetic Demo Record)</p>
          <h2 id="submission-complete-heading" ref={stepHeadingRef} tabIndex={-1}>
            {scenario.title} Completed
          </h2>
          <p className="muted">
            Your synthetic request passed all validation checks and was recorded locally in this
            browser session. No external data was transmitted.
          </p>
        </div>

        <dl className="constraints-list">
          <div>
            <dt>Confirmation Reference</dt>
            <dd className="mono">{state.submissionId}</dd>
          </div>
          <div>
            <dt>Scenario</dt>
            <dd>{scenario.id} — {scenario.title}</dd>
          </div>
          <div>
            <dt>Submitted At</dt>
            <dd className="mono">{state.submittedAt}</dd>
          </div>
          <div>
            <dt>Total Estimated Cost</dt>
            <dd className="mono">{env.currency} {state.values.totalEstimate}</dd>
          </div>
        </dl>

        <div className="actions-row">
          <Button variant="primary" onClick={() => setConfirmDiscardOpen(true)}>
            Start New Request
          </Button>
        </div>

        <ConfirmDialog
          open={confirmDiscardOpen}
          title="Start a new request?"
          message="This clears the submitted synthetic request for this scenario so you can begin fresh."
          confirmLabel="Clear & Start New"
          cancelLabel="Keep Confirmation"
          onConfirm={handleConfirmDiscard}
          onCancel={() => setConfirmDiscardOpen(false)}
        />
      </section>
    );
  }

  return (
    <div className="workspace-layout">
      <div className="workspace-main stack-lg">
        <StepProgress
          steps={scenario.steps}
          currentStepIndex={state.stepIndex}
          visitedMaxStep={state.visitedMaxStep}
          onStepSelect={goToStep}
        />

        {state.storageWarning ? (
          <NoticeBanner title="Storage notice" tone="warning">
            {state.storageWarning}
          </NoticeBanner>
        ) : null}

        {state.restoredFromDraft ? (
          <NoticeBanner title="Draft restored" tone="info">
            Your previous entries for <strong>{scenario.title}</strong> were restored from local
            browser storage. Continue from Step {state.stepIndex + 1} or discard to start over.
          </NoticeBanner>
        ) : null}

        <form className="panel stack-lg" onSubmit={handleSubmit} noValidate>
          <div className="panel-header-row">
            <div className="stack-sm">
              <p className="page-eyebrow">
                Step {state.stepIndex + 1} of {scenario.steps.length}
              </p>
              <h2 ref={stepHeadingRef} tabIndex={-1}>
                {currentStep.label}
              </h2>
              <p className="muted">{currentStep.description}</p>
            </div>
            {saveMessage ? (
              <span className="save-status" aria-live="polite">
                {saveMessage}
              </span>
            ) : null}
          </div>

          {isLastStep ? (
            <div className="stack-lg">
              <ReviewStep
                scenario={scenario}
                values={state.values}
                errors={errors}
                onEditStep={goToStep}
              />
              {Object.keys(errors).length > 0 ? (
                <NoticeBanner title="Please fix highlighted fields" tone="warning">
                  One or more entries need attention before submitting. Use the Edit buttons above
                  to jump directly to the relevant step.
                </NoticeBanner>
              ) : null}
            </div>
          ) : null}

          <div className="stack-md">
            {currentStep.fields.map((field) => (
              <FormField
                key={field.id}
                field={field}
                value={state.values[field.id]}
                error={errors[field.id]}
                onChange={handleFieldChange}
                onFocus={handleFieldFocus}
              />
            ))}
          </div>

          <div className="form-footer">
            <div className="actions-row">
              {state.stepIndex > 0 ? (
                <Button variant="secondary" onClick={handlePrevious}>
                  Previous
                </Button>
              ) : null}
              {isLastStep ? (
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting || state.status === 'submitted'}
                >
                  {isSubmitting ? 'Submitting…' : 'Submit Request'}
                </Button>
              ) : (
                <Button variant="primary" onClick={handleNext}>
                  Next Step
                </Button>
              )}
            </div>

            <Button
              variant="ghost"
              onClick={() => setConfirmDiscardOpen(true)}
            >
              Discard Draft
            </Button>
          </div>
        </form>
      </div>

      <ConstraintsPanel scenario={scenario} env={env} />

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard this draft?"
        message={`All saved entries for ${scenario.title} will be cleared. Your other scenario draft will not be affected.`}
        confirmLabel="Discard Draft"
        cancelLabel="Keep Editing"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setConfirmDiscardOpen(false)}
      />
    </div>
  );
}

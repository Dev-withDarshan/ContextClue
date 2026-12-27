import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyFormValues } from '../../data/scenarios.js';
import {
  createInteractionEvent,
  EVENT_TYPES,
  validateAllSteps,
  validateField,
  validateStep
} from '../../engine/index.js';
import {
  clearScenarioDraft,
  isLocalStorageAvailable,
  loadScenarioDraft,
  markDraftLoadSeen,
  saveScenarioDraft
} from '../../state/storage.js';
import { Button } from '../common/Button.jsx';
import { ConfirmDialog } from '../common/ConfirmDialog.jsx';
import { NoticeBanner } from '../common/NoticeBanner.jsx';
import { ConstraintsPanel } from './ConstraintsPanel.jsx';
import { FormField } from './FormField.jsx';
import { ReviewStep } from './ReviewStep.jsx';
import { StepProgress } from './StepProgress.jsx';

const INVALID_DRAFT_MESSAGES = {
  corrupt: 'Saved draft data was corrupted and could not be read. A fresh draft has been started.',
  unsupported_version: 'Saved draft used an unsupported schema version. A fresh draft has been started.',
  invalid_shape: 'Saved draft had an invalid format. A fresh draft has been started.',
  invalid_values: 'Saved draft values were invalid. A fresh draft has been started.',
  invalid_field_key: 'Saved draft contained unexpected fields. A fresh draft has been started.',
  invalid_field_type: 'Saved draft contained invalid field value types. A fresh draft has been started.',
  invalid_step: 'Saved draft step index was invalid. A fresh draft has been started.',
  invalid_status: 'Saved draft status was invalid. A fresh draft has been started.',
  missing_submission_metadata: 'Saved submission record was incomplete and was not restored. A fresh draft has been started.',
  invalid_submitted_values: 'Saved submission failed validation checks and was not restored. A fresh draft has been started.'
};

function isPageReloadNavigation() {
  try {
    const entries = window.performance?.getEntriesByType?.('navigation');
    if (entries && entries.length > 0) {
      return entries[0].type === 'reload';
    }
  } catch {
    // Ignore unsupported performance API
  }
  return false;
}

function buildInitialBundle(scenario, memoryDrafts) {
  const emptyValues = createEmptyFormValues(scenario);
  const storageAvailable = isLocalStorageAvailable();

  // IA-014: If a newer unsaved (dirty) in-memory draft exists, NEVER let older persisted data override it
  const memDraft = memoryDrafts?.[scenario.id];
  if (memDraft && memDraft.dirty) {
    return {
      draft: {
        stepIndex: memDraft.stepIndex,
        values: { ...emptyValues, ...memDraft.values },
        status: memDraft.status,
        submissionId: memDraft.submissionId || null,
        submittedAt: memDraft.submittedAt || null,
        refreshCount: memDraft.refreshCount || 0
      },
      visitedMaxStep: memDraft.stepIndex,
      storageWarning:
        memDraft.storageWarning ||
        'Showing your latest unsaved in-memory draft because the last save to browser storage failed.',
      restoredFromDraft: memDraft.status === 'in_progress'
    };
  }

  if (!storageAvailable) {
    if (memDraft) {
      return {
        draft: memDraft,
        visitedMaxStep: memDraft.stepIndex,
        storageWarning: 'Browser local storage is unavailable. Your draft stays in memory only until this page closes.',
        restoredFromDraft: memDraft.status === 'in_progress'
      };
    }
    return {
      draft: {
        stepIndex: 0,
        values: emptyValues,
        status: 'in_progress',
        submissionId: null,
        submittedAt: null,
        refreshCount: 0
      },
      visitedMaxStep: 0,
      storageWarning: 'Browser local storage is unavailable. Your draft stays in memory only until this page closes.',
      restoredFromDraft: false
    };
  }

  const loaded = loadScenarioDraft(scenario.id);
  if (loaded.ok && loaded.reason === 'loaded' && loaded.value) {
    const persisted = loaded.value;
    const isFirstLoadThisBoot = markDraftLoadSeen(scenario.id);

    const shouldIncrementRefresh =
      persisted.status === 'in_progress' &&
      isFirstLoadThisBoot &&
      isPageReloadNavigation();

    return {
      draft: {
        stepIndex: persisted.stepIndex,
        values: { ...emptyValues, ...persisted.values },
        status: persisted.status,
        submissionId: persisted.submissionId || null,
        submittedAt: persisted.submittedAt || null,
        refreshCount: shouldIncrementRefresh
          ? (persisted.refreshCount || 0) + 1
          : (persisted.refreshCount || 0)
      },
      visitedMaxStep: persisted.stepIndex,
      storageWarning: '',
      restoredFromDraft: persisted.status === 'in_progress'
    };
  }

  if (!loaded.ok) {
    return {
      draft: {
        stepIndex: 0,
        values: emptyValues,
        status: 'in_progress',
        submissionId: null,
        submittedAt: null,
        refreshCount: 0
      },
      visitedMaxStep: 0,
      storageWarning:
        INVALID_DRAFT_MESSAGES[loaded.reason] ||
        'Saved draft could not be restored. A fresh draft has been started.',
      restoredFromDraft: false
    };
  }

  // Fallback to in-memory draft if user had unsaved entries after a failed write/delete
  if (memDraft) {
    return {
      draft: memDraft,
      visitedMaxStep: memDraft.stepIndex,
      storageWarning: '',
      restoredFromDraft: memDraft.status === 'in_progress'
    };
  }

  return {
    draft: {
      stepIndex: 0,
      values: emptyValues,
      status: 'in_progress',
      submissionId: null,
      submittedAt: null,
      refreshCount: 0
    },
    visitedMaxStep: 0,
    storageWarning: '',
    restoredFromDraft: false
  };
}

export function TaskWorkspace({
  scenario,
  envOverride = null,
  onEvent = null,
  memoryDrafts = null,
  onMemoryDraftChange = null,
  disableDraftStorage = false,
  initialTrialDraft = null,
  onDraftSnapshot = null,
  onCommittedField = null,
  focusRequest = null,
  checkpointGuard = null,
  anchoredFieldId = null,
  onTrialCompleted = null,
  hideDiscard = false
}) {
  const env = envOverride || scenario.initialEnv;
  const initialRef = useRef(null);
  if (initialRef.current === null) {
    if (initialTrialDraft) {
      const emptyValues = createEmptyFormValues(scenario);
      initialRef.current = {
        draft: {
          stepIndex: initialTrialDraft.stepIndex ?? 0,
          values: { ...emptyValues, ...(initialTrialDraft.values || {}) },
          status: initialTrialDraft.status || 'in_progress',
          submissionId: initialTrialDraft.submissionId || null,
          submittedAt: initialTrialDraft.submittedAt || null,
          refreshCount: initialTrialDraft.refreshCount || 0
        },
        visitedMaxStep: initialTrialDraft.visitedMaxStep ?? initialTrialDraft.stepIndex ?? 0,
        storageWarning: '',
        restoredFromDraft: false
      };
    } else if (disableDraftStorage) {
      initialRef.current = {
        draft: {
          stepIndex: 0,
          values: createEmptyFormValues(scenario),
          status: 'in_progress',
          submissionId: null,
          submittedAt: null,
          refreshCount: 0
        },
        visitedMaxStep: 0,
        storageWarning: '',
        restoredFromDraft: false
      };
    } else {
      initialRef.current = buildInitialBundle(scenario, memoryDrafts);
    }
  }

  // IA-007: Persisted draft state is strictly separated from transient UI feedback
  const [draft, setDraft] = useState(initialRef.current.draft);
  const [visitedMaxStep, setVisitedMaxStep] = useState(initialRef.current.visitedMaxStep);
  const [storageWarning, setStorageWarning] = useState(initialRef.current.storageWarning);
  const [restoredFromDraft, setRestoredFromDraft] = useState(initialRef.current.restoredFromDraft);
  const [saveMessage, setSaveMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLockRef = useRef(false);
  const stepHeadingRef = useRef(null);
  const hydratedRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const lastCommittedValuesRef = useRef({ ...initialRef.current.draft.values });

  const emitEvent = useCallback(
    (type, payload = {}) => {
      if (typeof onEvent === 'function') {
        onEvent(createInteractionEvent(type, payload));
      }
    },
    [onEvent]
  );

  // Sync draft into optional parent memory map + localStorage (no feedback state in deps -> zero retry loops!)
  useEffect(() => {
    if (typeof onDraftSnapshot === 'function') {
      onDraftSnapshot({ ...draft, visitedMaxStep });
    }

    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }

    if (disableDraftStorage) {
      return;
    }

    if (typeof onMemoryDraftChange === 'function') {
      onMemoryDraftChange(scenario.id, draft);
    }

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    const hasAnyValue = Object.values(draft.values).some(
      (v) => v !== '' && v !== false && v !== null && v !== undefined
    );
    if (!hasAnyValue && draft.stepIndex === 0 && draft.status === 'in_progress') {
      return;
    }

    const saved = saveScenarioDraft(scenario.id, draft);
    if (saved.ok) {
      setSaveMessage('Draft saved locally');
      setStorageWarning('');
      if (typeof onMemoryDraftChange === 'function') {
        onMemoryDraftChange(scenario.id, { ...draft, dirty: false, storageWarning: '' });
      }
    } else if (saved.reason === 'write_failed') {
      const msg =
        'Unable to save draft to browser storage (storage may be full or blocked). Your latest entries remain active in memory.';
      setSaveMessage('');
      setStorageWarning(msg);
      if (typeof onMemoryDraftChange === 'function') {
        onMemoryDraftChange(scenario.id, { ...draft, dirty: true, storageWarning: msg });
      }
    } else if (saved.reason === 'unavailable') {
      const msg =
        'Browser local storage is unavailable. Your draft stays in memory only until this page closes.';
      setSaveMessage('');
      setStorageWarning(msg);
      if (typeof onMemoryDraftChange === 'function') {
        onMemoryDraftChange(scenario.id, { ...draft, dirty: true, storageWarning: msg });
      }
    } else {
      const msg =
        'Draft could not be saved due to a validation issue. Your entries remain active in this tab.';
      setSaveMessage('');
      setStorageWarning(msg);
      if (typeof onMemoryDraftChange === 'function') {
        onMemoryDraftChange(scenario.id, { ...draft, dirty: true, storageWarning: msg });
      }
    }
  }, [scenario.id, draft, visitedMaxStep, disableDraftStorage, onMemoryDraftChange, onDraftSnapshot]);

  // Honor external focus/navigation requests (e.g., Mode B Context Recovery Panel jump)
  const lastHandledFocusIdRef = useRef(null);
  useEffect(() => {
    if (!focusRequest || !focusRequest.requestId) return;
    if (lastHandledFocusIdRef.current === focusRequest.requestId) return;
    lastHandledFocusIdRef.current = focusRequest.requestId;

    const targetStep =
      typeof focusRequest.stepIndex === 'number' ? focusRequest.stepIndex : draft.stepIndex;
    setDraft((prev) => ({ ...prev, stepIndex: targetStep }));
    setVisitedMaxStep((prev) => Math.max(prev, targetStep));

    if (focusRequest.fieldId) {
      requestAnimationFrame(() => {
        document.getElementById(`field-${focusRequest.fieldId}`)?.focus();
      });
    }
  }, [focusRequest, draft.stepIndex]);

  const currentStep = scenario.steps[draft.stepIndex];
  const isLastStep = draft.stepIndex === scenario.steps.length - 1;

  const focusStepHeading = () => {
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const handleFieldChange = (fieldId, nextValue) => {
    const prevValue = draft.values[fieldId];
    const nextValues = { ...draft.values, [fieldId]: nextValue };
    setDraft((prev) => ({
      ...prev,
      values: nextValues
    }));
    setRestoredFromDraft(false);

    const fieldDef = currentStep.fields.find((f) => f.id === fieldId);
    const fieldError = fieldDef ? validateField(fieldDef, nextValue, nextValues, env) : null;
    if (fieldDef && errors[fieldId]) {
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

    emitEvent(EVENT_TYPES.FIELD_CHANGE, {
      stepIndex: draft.stepIndex,
      fieldId,
      isValid: !fieldError,
      didChange: nextValue !== prevValue,
      isUserInitiated: true
    });
  };

  const handleFieldFocus = (fieldId) => {
    emitEvent(EVENT_TYPES.FIELD_FOCUS, {
      stepIndex: draft.stepIndex,
      fieldId,
      isValid: false,
      didChange: false,
      isUserInitiated: true
    });
  };

  const handleFieldBlur = (fieldId) => {
    const val = draft.values[fieldId];
    const prevCommitted = lastCommittedValuesRef.current[fieldId];
    const didChange = val !== prevCommitted;
    const fieldDef = currentStep.fields.find((f) => f.id === fieldId);
    const fieldError = fieldDef ? validateField(fieldDef, val, draft.values, env) : null;
    const isValid = !fieldError && val !== '' && val !== false && val !== undefined && val !== null;

    if (didChange && isValid) {
      lastCommittedValuesRef.current[fieldId] = val;
    }

    emitEvent(EVENT_TYPES.FIELD_COMMIT, {
      stepIndex: draft.stepIndex,
      fieldId,
      isValid,
      didChange,
      isUserInitiated: true
    });

    if (didChange && isValid && typeof onCommittedField === 'function') {
      onCommittedField({
        stepIndex: draft.stepIndex,
        fieldId,
        value: val,
        values: draft.values
      });
    }

    // Gentle neutral inline feedback if Pilot/Formal participant commits a valid non-200 quote pre-interruption
    if (
      checkpointGuard?.active &&
      draft.stepIndex === checkpointGuard.stepIndex &&
      fieldId === checkpointGuard.fieldId &&
      isValid &&
      Number(val) !== checkpointGuard.requiredValue
    ) {
      setErrors((prev) => ({ ...prev, [fieldId]: checkpointGuard.message }));
    }
  };

  const goToStep = (targetIndex) => {
    const fromStep = draft.stepIndex;
    setDraft((prev) => ({
      ...prev,
      stepIndex: targetIndex
    }));
    setVisitedMaxStep((prev) => Math.max(prev, targetIndex));
    emitEvent(EVENT_TYPES.STEP_NAV, {
      stepIndex: targetIndex,
      fromStepIndex: fromStep,
      isUserInitiated: true
    });
    focusStepHeading();
  };

  const handleNext = () => {
    const check = validateStep(currentStep, draft.values, env);
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, ...check.errors }));
      const unitCapField = currentStep.fields.find((f) => check.errorCodes?.[f.id] === 'unit_cap');
      const totalCapField = currentStep.fields.find((f) => check.errorCodes?.[f.id] === 'total_cap');
      const deadlineField = currentStep.fields.find((f) => check.errorCodes?.[f.id] === 'deadline');
      const primaryConstraintField = unitCapField || totalCapField || deadlineField || null;
      const constraintKey = unitCapField
        ? 'unitCap'
        : totalCapField
          ? 'totalCap'
          : deadlineField
            ? 'deadline'
            : null;
      emitEvent(EVENT_TYPES.VALIDATION_ERROR, {
        stepIndex: draft.stepIndex,
        fieldId: primaryConstraintField?.id || null,
        constraintError: Boolean(constraintKey),
        constraintKey,
        isValid: false,
        didChange: false,
        isUserInitiated: true
      });
      const firstErrorField = currentStep.fields.find((f) => check.errors[f.id]);
      if (firstErrorField) {
        document.getElementById(`field-${firstErrorField.id}`)?.focus();
      }
      return;
    }
    // Checkpoint guard: enforce standardized initial quote & prevent Next Step racing past interruption
    if (checkpointGuard?.active && draft.stepIndex === checkpointGuard.stepIndex) {
      const cpFieldId = checkpointGuard.fieldId;
      const cpValue = draft.values[cpFieldId];
      if (Number(cpValue) !== checkpointGuard.requiredValue) {
        setErrors((prev) => ({ ...prev, [cpFieldId]: checkpointGuard.message }));
        document.getElementById(`field-${cpFieldId}`)?.focus();
        return;
      }
      if (typeof onCommittedField === 'function') {
        const triggered = onCommittedField({
          stepIndex: draft.stepIndex,
          fieldId: cpFieldId,
          value: cpValue,
          values: draft.values
        });
        if (triggered) {
          return;
        }
      }
    }

    setErrors({});
    goToStep(draft.stepIndex + 1);
  };

  const handlePrevious = () => {
    goToStep(Math.max(0, draft.stepIndex - 1));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitLockRef.current || draft.status === 'submitted') {
      return;
    }

    const fullCheck = validateAllSteps(scenario, draft.values, env);
    if (!fullCheck.valid) {
      setErrors(fullCheck.errors);
      const constraintKey =
        fullCheck.errorCodes?.unitCost === 'unit_cap'
          ? 'unitCap'
          : fullCheck.errorCodes?.totalEstimate === 'total_cap'
            ? 'totalCap'
            : fullCheck.errorCodes?.targetDate === 'deadline'
              ? 'deadline'
              : null;
      emitEvent(EVENT_TYPES.VALIDATION_ERROR, {
        stepIndex: draft.stepIndex,
        fieldId: fullCheck.errorCodes?.unitCost === 'unit_cap' ? 'unitCost' : null,
        constraintError: Boolean(constraintKey),
        constraintKey,
        isValid: false,
        didChange: false,
        isUserInitiated: true
      });
      if (fullCheck.firstInvalidStepIndex !== draft.stepIndex) {
        goToStep(fullCheck.firstInvalidStepIndex);
      }
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    const submissionId = `${scenario.id}-${Date.now().toString(36).toUpperCase()}`;
    const submittedAt = new Date().toISOString();

    setErrors({});
    setRestoredFromDraft(false);
    setDraft((prev) => ({
      ...prev,
      status: 'submitted',
      submissionId,
      submittedAt
    }));
    emitEvent(EVENT_TYPES.SUBMIT_SUCCESS, {
      stepIndex: draft.stepIndex,
      isValid: true,
      didChange: true,
      isUserInitiated: true
    });
    if (typeof onTrialCompleted === 'function') {
      onTrialCompleted({
        submissionId,
        submittedAt,
        values: draft.values,
        env
      });
    }
    setIsSubmitting(false);
    focusStepHeading();
  };

  // IA-012 + IA-013: If persistent deletion fails, PRESERVE the active draft, report failure, and allow retry
  const handleConfirmDiscard = () => {
    const removed = clearScenarioDraft(scenario.id);
    setConfirmDiscardOpen(false);

    if (!removed.ok && removed.reason === 'remove_failed') {
      setSaveMessage('');
      setStorageWarning(
        'Could not delete the saved draft from browser storage. Your current draft has been preserved — please retry or clear site storage manually.'
      );
      return;
    }

    submitLockRef.current = false;
    skipNextSaveRef.current = true;
    setErrors({});
    setSaveMessage('');
    setRestoredFromDraft(false);
    setVisitedMaxStep(0);

    const freshDraft = {
      stepIndex: 0,
      values: createEmptyFormValues(scenario),
      status: 'in_progress',
      submissionId: null,
      submittedAt: null,
      refreshCount: 0
    };
    lastCommittedValuesRef.current = { ...freshDraft.values };
    setDraft(freshDraft);

    if (typeof onMemoryDraftChange === 'function') {
      onMemoryDraftChange(scenario.id, null);
    }

    if (removed.ok) {
      setStorageWarning('');
    } else {
      setStorageWarning(
        'Browser local storage is unavailable. Entries were cleared in memory only.'
      );
    }

    emitEvent(EVENT_TYPES.DRAFT_DISCARDED, { stepIndex: 0 });
    focusStepHeading();
  };

  if (draft.status === 'submitted') {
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
            <dd className="mono">{draft.submissionId}</dd>
          </div>
          <div>
            <dt>Scenario</dt>
            <dd>{scenario.id} — {scenario.title}</dd>
          </div>
          <div>
            <dt>Submitted At</dt>
            <dd className="mono">{draft.submittedAt}</dd>
          </div>
          <div>
            <dt>Total Estimated Cost</dt>
            <dd className="mono">{env.currency} {draft.values.totalEstimate}</dd>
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
          currentStepIndex={draft.stepIndex}
          visitedMaxStep={visitedMaxStep}
          onStepSelect={goToStep}
        />

        {storageWarning ? (
          <NoticeBanner title="Storage notice" tone="warning">
            {storageWarning}
          </NoticeBanner>
        ) : null}

        {restoredFromDraft ? (
          <NoticeBanner title="Draft restored" tone="info">
            Your previous entries for <strong>{scenario.title}</strong> were restored from local
            browser storage. Continue from Step {draft.stepIndex + 1} or discard to start over.
          </NoticeBanner>
        ) : null}

        <form className="panel stack-lg" onSubmit={handleSubmit} noValidate>
          <div className="panel-header-row">
            <div className="stack-sm">
              <p className="page-eyebrow">
                Step {draft.stepIndex + 1} of {scenario.steps.length}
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
                values={draft.values}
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
                value={draft.values[field.id]}
                error={errors[field.id]}
                anchored={anchoredFieldId === field.id}
                onChange={handleFieldChange}
                onFocus={handleFieldFocus}
                onBlur={handleFieldBlur}
              />
            ))}
          </div>

          <div className="form-footer">
            <div className="actions-row">
              {draft.stepIndex > 0 ? (
                <Button variant="secondary" onClick={handlePrevious}>
                  Previous
                </Button>
              ) : null}
              {isLastStep ? (
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting || draft.status === 'submitted'}
                >
                  {isSubmitting ? 'Submitting…' : 'Submit Request'}
                </Button>
              ) : (
                <Button variant="primary" onClick={handleNext}>
                  Next Step
                </Button>
              )}
            </div>

            {!hideDiscard ? (
              <Button
                variant="ghost"
                onClick={() => setConfirmDiscardOpen(true)}
              >
                Discard Draft
              </Button>
            ) : null}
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

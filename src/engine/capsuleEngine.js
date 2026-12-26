/**
 * Deterministic Context Capsule Engine (Mode B).
 * Captures a deep, immutable snapshot of user & environment state right before interruption
 * with zero shared mutable references and zero extra participant effort.
 * IA-026: Determines completed, invalid (visited but incomplete/erroneous), and pending steps
 * from actual validated step state rather than stepIndex alone.
 */

import { validateStep } from './validation.js';

function deepCloneAndFreeze(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  const cloned = Array.isArray(value) ? [] : {};
  for (const key of Object.keys(value)) {
    cloned[key] = deepCloneAndFreeze(value[key]);
  }
  return Object.freeze(cloned);
}

export function createContextCapsule({
  trialId,
  scenario,
  stepIndex,
  visitedMaxStep = stepIndex,
  values,
  lastFieldId,
  envSnapshot,
  capturedAt = new Date().toISOString()
}) {
  const safeValues = values || {};
  const safeEnv = envSnapshot || scenario.initialEnv;
  const completedSteps = [];
  const invalidSteps = [];
  const pendingSteps = [];
  let lastFieldLabel = lastFieldId || '';

  scenario.steps.forEach((step, idx) => {
    const check = validateStep(step, safeValues, safeEnv);
    const stepSummary = { index: idx, id: step.id, label: step.label };
    if (check.valid) {
      completedSteps.push(stepSummary);
    } else if (idx <= visitedMaxStep && idx !== stepIndex) {
      invalidSteps.push({
        ...stepSummary,
        errorCount: Object.keys(check.errors).length
      });
    } else {
      pendingSteps.push(stepSummary);
    }
    const field = step.fields.find((f) => f.id === lastFieldId);
    if (field) {
      lastFieldLabel = field.label;
    }
  });

  return deepCloneAndFreeze({
    trialId,
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    stepIndex,
    currentStepLabel: scenario.steps[stepIndex]?.label || '',
    completedSteps,
    invalidSteps,
    pendingSteps,
    formSnapshot: safeValues,
    lastFieldId: lastFieldId || null,
    lastFieldLabel,
    envSnapshot: safeEnv,
    capturedAt
  });
}

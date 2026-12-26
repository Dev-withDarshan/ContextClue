/**
 * Deterministic Context Capsule Engine (Mode B).
 * Captures a deep, immutable snapshot of user & environment state right before interruption
 * with zero shared mutable references and zero extra participant effort.
 */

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
  values,
  lastFieldId,
  envSnapshot,
  capturedAt = new Date().toISOString()
}) {
  const completedSteps = [];
  const pendingSteps = [];
  let lastFieldLabel = lastFieldId || '';

  scenario.steps.forEach((step, idx) => {
    if (idx < stepIndex) {
      completedSteps.push({ index: idx, id: step.id, label: step.label });
    } else {
      pendingSteps.push({ index: idx, id: step.id, label: step.label });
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
    pendingSteps,
    formSnapshot: values || {},
    lastFieldId: lastFieldId || null,
    lastFieldLabel,
    envSnapshot: envSnapshot || scenario.initialEnv,
    capturedAt
  });
}

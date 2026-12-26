/**
 * Deterministic Change-Awareness Engine.
 * Applies the scenario environment mutation exactly once (idempotently) and computes
 * structured change events comparing pre-interruption vs. live environment state.
 */

export function applyEnvironmentMutation(scenario, currentEnv, alreadyMutated = false) {
  if (alreadyMutated || !scenario?.envMutation) {
    return { nextEnv: currentEnv, mutated: false };
  }
  const nextEnv = { ...currentEnv };
  let changed = false;

  if (
    typeof scenario.envMutation.unitCap === 'number' &&
    nextEnv.unitCap !== scenario.envMutation.unitCap
  ) {
    nextEnv.unitCap = scenario.envMutation.unitCap;
    changed = true;
  }

  return { nextEnv, mutated: changed };
}

export function detectEnvironmentChanges(scenario, preEnv, postEnv) {
  if (!preEnv || !postEnv) {
    return [];
  }
  const changes = [];

  if (preEnv.unitCap !== postEnv.unitCap) {
    changes.push({
      id: `chg_${scenario.id}_unitCap`,
      constraintKey: 'unitCap',
      label: `${postEnv.unitCapLabel} updated`,
      previousValue: `${preEnv.currency} ${preEnv.unitCap}`,
      newValue: `${postEnv.currency} ${postEnv.unitCap}`,
      severity: 'action_required',
      affectedStepIndex: 2,
      affectedFieldId: 'unitCost',
      reason: scenario.envMutation?.reason || 'Policy threshold updated during interruption.',
      recommendedAction: `Review your ${postEnv.unitCapLabel.toLowerCase()} against the updated limit of ${postEnv.currency} ${postEnv.unitCap}.`
    });
  }

  if (preEnv.totalCap !== postEnv.totalCap) {
    changes.push({
      id: `chg_${scenario.id}_totalCap`,
      constraintKey: 'totalCap',
      label: `${postEnv.totalCapLabel} updated`,
      previousValue: `${preEnv.currency} ${preEnv.totalCap}`,
      newValue: `${postEnv.currency} ${postEnv.totalCap}`,
      severity: 'action_required',
      affectedStepIndex: 2,
      affectedFieldId: 'totalEstimate',
      reason: 'Total budget limit updated during interruption.',
      recommendedAction: `Confirm your total estimate stays within ${postEnv.currency} ${postEnv.totalCap}.`
    });
  }

  if (preEnv.deadline !== postEnv.deadline) {
    changes.push({
      id: `chg_${scenario.id}_deadline`,
      constraintKey: 'deadline',
      label: 'Submission cutoff date updated',
      previousValue: preEnv.deadline,
      newValue: postEnv.deadline,
      severity: 'warning',
      affectedStepIndex: 0,
      affectedFieldId: 'targetDate',
      reason: 'Policy submission cutoff date updated during interruption.',
      recommendedAction: `Verify your date is on or before ${postEnv.deadline}.`
    });
  }

  return changes;
}

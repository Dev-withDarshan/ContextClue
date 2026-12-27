/**
 * Matched active secondary-task variants for the controlled interruption paradigm (Protocol v1.2).
 *
 * Experimental fairness:
 * - Trial 1 always receives V1; Trial 2 always receives V2 (no repeated questions per participant).
 * - Across the four counterbalanced orders, each variant appears equally often in:
 *     Mode A (2x), Mode B (2x), Scenario S1 (2x), and Scenario S2 (2x).
 * - Reading length, number of items (2), options per item (3 + "Not sure"), and lookup structure
 *   are matched across V1 and V2. Neither label embeds the target answer cue.
 * - Note: Because V1 always occurs in Trial 1 and V2 in Trial 2, variant is paired with trial order;
 *   empirical difficulty equivalence must be checked during the pre-study pilot.
 */

export const SECONDARY_TASK_VARIANTS = {
  V1: {
    id: 'V1',
    title: 'Coordinator Scheduling Note',
    message:
      'Memo from Dept. Office: Room 204 is reserved for Project Briefing under ref code BRF-41 on Thursday at 14:00. All student presenters must send printed slides to Desk C before 12:30.',
    items: [
      {
        id: 'v1_q1',
        prompt: 'Which reference code belongs to the Project Briefing?',
        options: [
          { value: 'BRF-14', label: 'BRF-14' },
          { value: 'BRF-41', label: 'BRF-41' },
          { value: 'BFR-41', label: 'BFR-41' },
          { value: 'not_sure', label: 'Not sure' }
        ],
        correctValue: 'BRF-41'
      },
      {
        id: 'v1_q2',
        prompt: 'Where should presenters deliver printed slides?',
        options: [
          { value: 'desk_a', label: 'Desk A' },
          { value: 'desk_b', label: 'Desk B' },
          { value: 'desk_c', label: 'Desk C' },
          { value: 'not_sure', label: 'Not sure' }
        ],
        correctValue: 'desk_c'
      }
    ]
  },
  V2: {
    id: 'V2',
    title: 'Coordinator Logistics Note',
    message:
      'Memo from Lab Support: Kit Locker 108 is assigned for Usability Review under ref code USR-62 on Tuesday at 15:00. All group coordinators must return spare cables to Bin B before 17:30.',
    items: [
      {
        id: 'v2_q1',
        prompt: 'Which reference code belongs to the Usability Review?',
        options: [
          { value: 'USR-26', label: 'USR-26' },
          { value: 'URS-62', label: 'URS-62' },
          { value: 'USR-62', label: 'USR-62' },
          { value: 'not_sure', label: 'Not sure' }
        ],
        correctValue: 'USR-62'
      },
      {
        id: 'v2_q2',
        prompt: 'Where should coordinators return spare cables?',
        options: [
          { value: 'bin_a', label: 'Bin A' },
          { value: 'bin_b', label: 'Bin B' },
          { value: 'bin_c', label: 'Bin C' },
          { value: 'not_sure', label: 'Not sure' }
        ],
        correctValue: 'bin_b'
      }
    ]
  }
};

export function selectInterruptionVariant(trialNumber = 1) {
  return trialNumber === 2 ? SECONDARY_TASK_VARIANTS.V2 : SECONDARY_TASK_VARIANTS.V1;
}

export function evaluateSecondaryTask(variant, responses = {}) {
  const safeVariant = variant || SECONDARY_TASK_VARIANTS.V1;
  const items = Array.isArray(safeVariant.items) ? safeVariant.items : [];
  const safeResponses = responses && typeof responses === 'object' ? responses : {};

  let itemsAttempted = 0;
  let itemsCorrect = 0;

  for (const item of items) {
    const chosen = safeResponses[item.id];
    if (typeof chosen === 'string' && chosen.length > 0) {
      itemsAttempted += 1;
      if (chosen === item.correctValue) {
        itemsCorrect += 1;
      }
    }
  }

  const itemsPresented = items.length;
  const attempted = itemsAttempted > 0;
  const accuracy =
    itemsPresented > 0 ? Math.round((itemsCorrect / itemsPresented) * 10000) / 10000 : null;

  return {
    variantId: safeVariant.id,
    attempted,
    itemsPresented,
    itemsAttempted,
    itemsCorrect,
    accuracy
  };
}

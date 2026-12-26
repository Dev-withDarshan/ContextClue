/**
 * Standardized usability & workload scoring instruments.
 * Zero midpoint defaults — missing/incomplete responses return invalid/null.
 */

export const SUS_ITEMS = [
  { id: 1, polarity: 'odd', text: 'I think that I would like to use this system frequently.' },
  { id: 2, polarity: 'even', text: 'I found the system unnecessarily complex.' },
  { id: 3, polarity: 'odd', text: 'I thought the system was easy to use.' },
  { id: 4, polarity: 'even', text: 'I think that I would need the support of a technical person to be able to use this system.' },
  { id: 5, polarity: 'odd', text: 'I found the various functions in this system were well integrated.' },
  { id: 6, polarity: 'even', text: 'I thought there was too much inconsistency in this system.' },
  { id: 7, polarity: 'odd', text: 'I would imagine that most people would learn to use this system very quickly.' },
  { id: 8, polarity: 'even', text: 'I found the system very cumbersome to use.' },
  { id: 9, polarity: 'odd', text: 'I felt very confident using the system.' },
  { id: 10, polarity: 'even', text: 'I needed to learn a lot of things before I could get going with this system.' }
];

export const RAW_TLX_DIMENSIONS = [
  {
    key: 'mental',
    label: 'Mental Demand',
    prompt: 'How mentally demanding was the task?',
    lowLabel: 'Very Low (0)',
    highLabel: 'Very High (100)'
  },
  {
    key: 'physical',
    label: 'Physical Demand',
    prompt: 'How physically demanding was the task?',
    lowLabel: 'Very Low (0)',
    highLabel: 'Very High (100)'
  },
  {
    key: 'temporal',
    label: 'Temporal Demand',
    prompt: 'How hurried or rushed was the pace of the task?',
    lowLabel: 'Very Low (0)',
    highLabel: 'Very High (100)'
  },
  {
    key: 'performance',
    label: 'Performance',
    prompt: 'How successful were you in accomplishing what you were asked to do?',
    lowLabel: 'Perfect (0)',
    highLabel: 'Failure (100)'
  },
  {
    key: 'effort',
    label: 'Effort',
    prompt: 'How hard did you have to work to accomplish your level of performance?',
    lowLabel: 'Very Low (0)',
    highLabel: 'Very High (100)'
  },
  {
    key: 'frustration',
    label: 'Frustration',
    prompt: 'How insecure, discouraged, irritated, stressed, and annoyed were you?',
    lowLabel: 'Very Low (0)',
    highLabel: 'Very High (100)'
  }
];

/**
 * Computes standard SUS score (0-100).
 * Odd items (1,3,5,7,9): response - 1
 * Even items (2,4,6,8,10): 5 - response
 * Total = sum * 2.5
 */
export function computeSusScore(responses) {
  if (!Array.isArray(responses) || responses.length !== 10) {
    return { valid: false, totalScore: null, reason: 'missing_responses' };
  }
  let sum = 0;
  for (let i = 0; i < 10; i += 1) {
    const val = responses[i];
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > 5) {
      return { valid: false, totalScore: null, reason: 'invalid_response' };
    }
    sum += i % 2 === 0 ? val - 1 : 5 - val;
  }
  return { valid: true, totalScore: Math.round(sum * 2.5 * 100) / 100, reason: 'ok' };
}

/**
 * Computes unweighted Raw NASA-TLX mean score (0-100).
 * Standard NASA-TLX Performance orientation: 0 = Perfect, 100 = Failure (lower = lower workload).
 */
export function computeRawTlxScore(dimensions) {
  if (!dimensions || typeof dimensions !== 'object' || Array.isArray(dimensions)) {
    return { valid: false, meanScore: null, reason: 'missing_responses' };
  }
  let sum = 0;
  for (const dim of RAW_TLX_DIMENSIONS) {
    const val = dimensions[dim.key];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 100) {
      return { valid: false, meanScore: null, reason: 'invalid_response' };
    }
    sum += val;
  }
  return { valid: true, meanScore: Math.round((sum / RAW_TLX_DIMENSIONS.length) * 100) / 100, reason: 'ok' };
}

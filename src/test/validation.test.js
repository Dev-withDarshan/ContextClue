import { describe, expect, it } from 'vitest';
import { createEmptyFormValues, SCENARIOS } from '../data/scenarios.js';
import {
  appendUniqueEvent,
  createInteractionEvent,
  validateAllSteps,
  validateStep
} from '../engine/index.js';

describe('scenario parity & validation engine', () => {
  it('maintains identical structural parity between S1 and S2', () => {
    expect(SCENARIOS.S1.steps.length).toBe(4);
    expect(SCENARIOS.S2.steps.length).toBe(4);

    const sig = (scenario) =>
      scenario.steps.map((s) => s.fields.map((f) => `${f.id}:${f.type}:${Boolean(f.required)}`));

    expect(sig(SCENARIOS.S1)).toEqual(sig(SCENARIOS.S2));
    expect(SCENARIOS.S1.interruptionCheckpoint).toEqual(SCENARIOS.S2.interruptionCheckpoint);
  });

  it('enforces required fields, deadline, numeric caps, and total >= qty * unitCost', () => {
    const s1 = SCENARIOS.S1;
    const values = {
      ...createEmptyFormValues(s1),
      requesterRef: 'LAB-101',
      title: 'Symposium',
      targetDate: '2027-03-01', // past deadline 2027-02-15
      category: 'rail',
      vendor: 'Hotel A',
      quantity: '3',
      unitCost: '250', // exceeds unitCap 220
      totalEstimate: '400', // less than 3 * 250 = 750
      justification: 'Too short' // < 20 chars
    };

    const step1 = validateStep(s1.steps[0], values, s1.initialEnv);
    expect(step1.valid).toBe(false);
    expect(step1.errors.targetDate).toMatch(/cutoff/i);

    const step3 = validateStep(s1.steps[2], values, s1.initialEnv);
    expect(step3.valid).toBe(false);
    expect(step3.errors.unitCost).toMatch(/220/);
    expect(step3.errors.totalEstimate).toMatch(/750/);
    expect(step3.errors.justification).toMatch(/20 characters/i);
  });

  it('passes valid complete form for S2 and deduplicates interaction events', () => {
    const s2 = SCENARIOS.S2;
    const validValues = {
      requesterRef: 'LAB-208',
      title: 'Audio Interface Kit',
      targetDate: '2027-02-10',
      category: 'workstation_accessory',
      vendor: 'Campus Supplier',
      quantity: '2',
      unitCost: '200',
      totalEstimate: '450',
      justification: 'Needed to record clear audio during scheduled usability testing sessions.',
      policyAck: true,
      reviewNote: ''
    };
    const res = validateAllSteps(s2, validValues, s2.initialEnv);
    expect(res.valid).toBe(true);

    const evt = createInteractionEvent('field_change', { stepIndex: 2, fieldId: 'unitCost' });
    const list1 = appendUniqueEvent([], evt);
    const list2 = appendUniqueEvent(list1, evt);
    expect(list2.length).toBe(1);
  });
});

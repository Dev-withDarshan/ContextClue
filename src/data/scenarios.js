/**
 * Dual synthetic task scenario definitions (S1 & S2).
 * Both scenarios share identical step count (4), field count (11), field types,
 * validation complexity, logical constraints, and standardized checkpoint structure.
 * Approximate experimental equivalence will be verified in a pre-study pilot (not claimed yet).
 */

export const SCENARIOS = {
  S1: {
    id: 'S1',
    title: 'Conference Travel Request',
    shortTitle: 'Travel Request',
    contextSummary:
      'Synthetic task: Prepare a department conference travel request using the reference details and current policy limits shown in the constraints panel.',
    referenceBrief: [
      'Event: Annual HCI Symposium (synthetic scenario)',
      'Requester code format: e.g., LAB-104 (do not enter real IDs or names)',
      'Synthetic initial lodging quote: USD 200 per night (valid before cap updates)',
      'Ensure your total estimate covers at least nights × lodging cost per night'
    ],
    initialEnv: {
      unitCapLabel: 'Lodging cap per night',
      unitCap: 220,
      totalCapLabel: 'Total trip budget cap',
      totalCap: 1500,
      deadline: '2027-02-15',
      currency: 'USD'
    },
    // Future Milestone 4 hook: triggers only after a committed value (blur or Next Step), not keystroke
    interruptionCheckpoint: {
      stepIndex: 2,
      afterFieldId: 'unitCost',
      trigger: 'field_commit'
    },
    envMutation: {
      unitCap: 180,
      reason: 'Department updated the lodging reimbursement cap during this session.'
    },
    steps: [
      {
        id: 'basics',
        label: 'Trip Details',
        description: 'Enter basic request details using synthetic values only.',
        fields: [
          {
            id: 'requesterRef',
            label: 'Requester Reference Code',
            type: 'text',
            required: true,
            placeholder: 'e.g., LAB-104',
            helpText: 'Use a synthetic department code — do not enter your real name or roll number.'
          },
          {
            id: 'title',
            label: 'Conference Name',
            type: 'text',
            required: true,
            placeholder: 'e.g., Regional HCI Symposium'
          },
          {
            id: 'targetDate',
            label: 'Departure Date',
            type: 'date',
            required: true,
            helpText: 'Must be a valid calendar date on or before the submission cutoff date.'
          }
        ]
      },
      {
        id: 'logistics',
        label: 'Transport & Lodging',
        description: 'Specify travel mode, preferred provider, and duration.',
        fields: [
          {
            id: 'category',
            label: 'Primary Transport Mode',
            type: 'select',
            required: true,
            options: [
              { value: 'rail', label: 'Rail' },
              { value: 'economy_air', label: 'Economy Air' },
              { value: 'regional_bus', label: 'Regional Bus' }
            ]
          },
          {
            id: 'vendor',
            label: 'Preferred Carrier or Hotel',
            type: 'text',
            required: true,
            placeholder: 'e.g., Campus Partner Hotel'
          },
          {
            id: 'quantity',
            label: 'Number of Lodging Nights',
            type: 'number',
            required: true,
            min: 1,
            max: 14,
            step: 1,
            helpText: 'Whole number between 1 and 14 nights.'
          }
        ]
      },
      {
        id: 'budget',
        label: 'Budget & Justification',
        description: 'Provide cost estimates consistent with current policy limits.',
        fields: [
          {
            id: 'unitCost',
            label: 'Estimated Lodging Cost per Night (USD)',
            type: 'number',
            required: true,
            min: 1,
            step: 1,
            constraintKey: 'unitCap',
            helpText: 'Must not exceed the current lodging cap per night.'
          },
          {
            id: 'totalEstimate',
            label: 'Total Estimated Trip Cost (USD)',
            type: 'number',
            required: true,
            min: 1,
            step: 1,
            constraintKey: 'totalCap',
            helpText: 'Must cover at least (nights x lodging cost) and stay within the total budget cap.'
          },
          {
            id: 'justification',
            label: 'Academic / Business Justification',
            type: 'textarea',
            required: true,
            minLength: 20,
            placeholder: 'Briefly explain how attending supports your project or coursework.',
            helpText: 'At least 20 characters.'
          }
        ]
      },
      {
        id: 'review',
        label: 'Review & Submit',
        description: 'Check every entry before submitting your request.',
        fields: [
          {
            id: 'policyAck',
            label: 'I confirm all entered values follow the current policy constraints.',
            type: 'checkbox',
            required: true
          },
          {
            id: 'reviewNote',
            label: 'Optional Submission Note',
            type: 'textarea',
            required: false,
            placeholder: 'Any optional context for the reviewer.'
          }
        ]
      }
    ]
  },

  S2: {
    id: 'S2',
    title: 'Equipment Procurement Request',
    shortTitle: 'Procurement Request',
    contextSummary:
      'Synthetic task: Prepare a department lab equipment procurement request using the reference details and current policy limits shown in the constraints panel.',
    referenceBrief: [
      'Order: Usability Testing Kit Refresh (synthetic scenario)',
      'Requester code format: e.g., LAB-208 (do not enter real IDs or names)',
      'Synthetic initial unit quote: USD 200 per unit (valid before cap updates)',
      'Ensure your total estimate covers at least units × estimated unit cost'
    ],
    initialEnv: {
      unitCapLabel: 'Unit price cap',
      unitCap: 220,
      totalCapLabel: 'Total order budget cap',
      totalCap: 1500,
      deadline: '2027-02-15',
      currency: 'USD'
    },
    // Future Milestone 4 hook: triggers only after a committed value (blur or Next Step), not keystroke
    interruptionCheckpoint: {
      stepIndex: 2,
      afterFieldId: 'unitCost',
      trigger: 'field_commit'
    },
    envMutation: {
      unitCap: 180,
      reason: 'Department updated the equipment unit price cap during this session.'
    },
    steps: [
      {
        id: 'basics',
        label: 'Item Details',
        description: 'Enter basic request details using synthetic values only.',
        fields: [
          {
            id: 'requesterRef',
            label: 'Requester Reference Code',
            type: 'text',
            required: true,
            placeholder: 'e.g., LAB-208',
            helpText: 'Use a synthetic department code — do not enter your real name or roll number.'
          },
          {
            id: 'title',
            label: 'Equipment Item Name',
            type: 'text',
            required: true,
            placeholder: 'e.g., USB Audio Interface Kit'
          },
          {
            id: 'targetDate',
            label: 'Needed-By Date',
            type: 'date',
            required: true,
            helpText: 'Must be a valid calendar date on or before the submission cutoff date.'
          }
        ]
      },
      {
        id: 'logistics',
        label: 'Vendor & Quantity',
        description: 'Specify equipment category, supplier, and unit count.',
        fields: [
          {
            id: 'category',
            label: 'Equipment Category',
            type: 'select',
            required: true,
            options: [
              { value: 'lab_sensor', label: 'Lab Sensor' },
              { value: 'workstation_accessory', label: 'Workstation Accessory' },
              { value: 'network_gear', label: 'Network Gear' }
            ]
          },
          {
            id: 'vendor',
            label: 'Preferred Supplier',
            type: 'text',
            required: true,
            placeholder: 'e.g., Approved Campus Supplier'
          },
          {
            id: 'quantity',
            label: 'Number of Units',
            type: 'number',
            required: true,
            min: 1,
            max: 14,
            step: 1,
            helpText: 'Whole number between 1 and 14 units.'
          }
        ]
      },
      {
        id: 'budget',
        label: 'Budget & Justification',
        description: 'Provide cost estimates consistent with current policy limits.',
        fields: [
          {
            id: 'unitCost',
            label: 'Estimated Unit Cost (USD)',
            type: 'number',
            required: true,
            min: 1,
            step: 1,
            constraintKey: 'unitCap',
            helpText: 'Must not exceed the current unit price cap.'
          },
          {
            id: 'totalEstimate',
            label: 'Total Estimated Order Cost (USD)',
            type: 'number',
            required: true,
            min: 1,
            step: 1,
            constraintKey: 'totalCap',
            helpText: 'Must cover at least (units x unit cost) and stay within the total budget cap.'
          },
          {
            id: 'justification',
            label: 'Academic / Lab Justification',
            type: 'textarea',
            required: true,
            minLength: 20,
            placeholder: 'Briefly explain how the equipment supports your project or lab.',
            helpText: 'At least 20 characters.'
          }
        ]
      },
      {
        id: 'review',
        label: 'Review & Submit',
        description: 'Check every entry before submitting your request.',
        fields: [
          {
            id: 'policyAck',
            label: 'I confirm all entered values follow the current policy constraints.',
            type: 'checkbox',
            required: true
          },
          {
            id: 'reviewNote',
            label: 'Optional Submission Note',
            type: 'textarea',
            required: false,
            placeholder: 'Any optional context for the reviewer.'
          }
        ]
      }
    ]
  }
};

export const SCENARIO_LIST = [SCENARIOS.S1, SCENARIOS.S2];

export const SCENARIO_SUMMARIES = SCENARIO_LIST.map((s) => ({
  id: s.id,
  title: s.title,
  steps: s.steps.map((step) => step.label),
  status: 'implemented-m3'
}));

export function createEmptyFormValues(scenario) {
  const values = {};
  for (const step of scenario.steps) {
    for (const field of step.fields) {
      values[field.id] = field.type === 'checkbox' ? false : '';
    }
  }
  return values;
}

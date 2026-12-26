/**
 * Pure validation engine shared by all task scenarios (Mode A & future Mode B).
 */

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

/**
 * Validates that raw is a strict YYYY-MM-DD real calendar date (handles leap years).
 */
export function isValidCalendarDate(raw) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function validateField(field, value, allValues, env) {
  if (field.type === 'checkbox') {
    if (field.required && value !== true) {
      return 'Please confirm before submitting.';
    }
    return null;
  }

  if (field.required && isBlank(value)) {
    return `${field.label} is required.`;
  }

  if (isBlank(value)) {
    return null;
  }

  if (field.type === 'text' || field.type === 'textarea') {
    const trimmed = String(value).trim();
    if (field.minLength && trimmed.length < field.minLength) {
      return `Please enter at least ${field.minLength} characters (${trimmed.length} entered).`;
    }
    return null;
  }

  if (field.type === 'date') {
    const raw = String(value).trim();
    if (!isValidCalendarDate(raw)) {
      return 'Enter a valid calendar date (YYYY-MM-DD).';
    }
    if (env?.deadline && raw > env.deadline) {
      return `Date must be on or before the submission cutoff (${env.deadline}).`;
    }
    return null;
  }

  if (field.type === 'number') {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return 'Enter a valid number.';
    }
    if (field.step === 1 && !Number.isInteger(num)) {
      return 'Enter a whole number.';
    }
    if (field.min !== undefined && num < field.min) {
      return `Value must be at least ${field.min}.`;
    }
    if (field.max !== undefined && num > field.max) {
      return `Value must be ${field.max} or less.`;
    }
    if (field.constraintKey === 'unitCap' && env?.unitCap !== undefined && num > env.unitCap) {
      return `Exceeds the current ${env.unitCapLabel.toLowerCase()} of ${env.currency} ${env.unitCap}.`;
    }
    if (field.constraintKey === 'totalCap' && env?.totalCap !== undefined) {
      if (num > env.totalCap) {
        return `Exceeds the current ${env.totalCapLabel.toLowerCase()} of ${env.currency} ${env.totalCap}.`;
      }
      const qty = Number(allValues?.quantity);
      const unit = Number(allValues?.unitCost);
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(unit) && unit > 0) {
        const minTotal = qty * unit;
        if (num < minTotal) {
          return `Total must be at least ${env.currency} ${minTotal} (${qty} × ${unit}).`;
        }
      }
    }
    return null;
  }

  if (field.type === 'select') {
    const allowed = new Set((field.options || []).map((opt) => opt.value));
    if (!allowed.has(value)) {
      return 'Select a valid option.';
    }
    return null;
  }

  return null;
}

export function validateStep(step, values, env) {
  const errors = {};
  for (const field of step.fields) {
    const message = validateField(field, values[field.id], values, env);
    if (message) {
      errors[field.id] = message;
    }
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateAllSteps(scenario, values, env) {
  const errors = {};
  let firstInvalidStepIndex = -1;
  scenario.steps.forEach((step, idx) => {
    const res = validateStep(step, values, env);
    if (!res.valid) {
      if (firstInvalidStepIndex === -1) {
        firstInvalidStepIndex = idx;
      }
      Object.assign(errors, res.errors);
    }
  });
  return {
    valid: firstInvalidStepIndex === -1,
    firstInvalidStepIndex,
    errors
  };
}

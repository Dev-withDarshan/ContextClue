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

export function validateFieldWithCode(field, value, allValues, env) {
  if (field.type === 'checkbox') {
    if (field.required && value !== true) {
      return { message: 'Please confirm before submitting.', code: 'required' };
    }
    return null;
  }

  if (field.required && isBlank(value)) {
    return { message: `${field.label} is required.`, code: 'required' };
  }

  if (isBlank(value)) {
    return null;
  }

  if (field.type === 'text' || field.type === 'textarea') {
    const trimmed = String(value).trim();
    if (field.minLength && trimmed.length < field.minLength) {
      return {
        message: `Please enter at least ${field.minLength} characters (${trimmed.length} entered).`,
        code: 'min_length'
      };
    }
    return null;
  }

  if (field.type === 'date') {
    const raw = String(value).trim();
    if (!isValidCalendarDate(raw)) {
      return { message: 'Enter a valid calendar date (YYYY-MM-DD).', code: 'invalid_date' };
    }
    if (env?.deadline && raw > env.deadline) {
      return {
        message: `Date must be on or before the submission cutoff (${env.deadline}).`,
        code: 'deadline'
      };
    }
    return null;
  }

  if (field.type === 'number') {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return { message: 'Enter a valid number.', code: 'invalid_number' };
    }
    if (field.step === 1 && !Number.isInteger(num)) {
      return { message: 'Enter a whole number.', code: 'invalid_integer' };
    }
    if (field.min !== undefined && num < field.min) {
      return { message: `Value must be at least ${field.min}.`, code: 'min_value' };
    }
    if (field.max !== undefined && num > field.max) {
      return { message: `Value must be ${field.max} or less.`, code: 'max_value' };
    }
    if (field.constraintKey === 'unitCap' && env?.unitCap !== undefined && num > env.unitCap) {
      return {
        message: `Exceeds the current ${env.unitCapLabel.toLowerCase()} of ${env.currency} ${env.unitCap}.`,
        code: 'unit_cap'
      };
    }
    if (field.constraintKey === 'totalCap' && env?.totalCap !== undefined) {
      if (num > env.totalCap) {
        return {
          message: `Exceeds the current ${env.totalCapLabel.toLowerCase()} of ${env.currency} ${env.totalCap}.`,
          code: 'total_cap'
        };
      }
      const qty = Number(allValues?.quantity);
      const unit = Number(allValues?.unitCost);
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(unit) && unit > 0) {
        const minTotal = qty * unit;
        if (num < minTotal) {
          return {
            message: `Total must be at least ${env.currency} ${minTotal} (${qty} × ${unit}).`,
            code: 'logical_total'
          };
        }
      }
    }
    return null;
  }

  if (field.type === 'select') {
    const allowed = new Set((field.options || []).map((opt) => opt.value));
    if (!allowed.has(value)) {
      return { message: 'Select a valid option.', code: 'invalid_option' };
    }
    return null;
  }

  return null;
}

export function validateField(field, value, allValues, env) {
  const res = validateFieldWithCode(field, value, allValues, env);
  return res ? res.message : null;
}

export function validateStep(step, values, env) {
  const errors = {};
  const errorCodes = {};
  for (const field of step.fields) {
    const res = validateFieldWithCode(field, values[field.id], values, env);
    if (res) {
      errors[field.id] = res.message;
      errorCodes[field.id] = res.code;
    }
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    errorCodes
  };
}

export function validateAllSteps(scenario, values, env) {
  const errors = {};
  const errorCodes = {};
  let firstInvalidStepIndex = -1;
  scenario.steps.forEach((step, idx) => {
    const res = validateStep(step, values, env);
    if (!res.valid) {
      if (firstInvalidStepIndex === -1) {
        firstInvalidStepIndex = idx;
      }
      Object.assign(errors, res.errors);
      Object.assign(errorCodes, res.errorCodes);
    }
  });
  return {
    valid: firstInvalidStepIndex === -1,
    firstInvalidStepIndex,
    errors,
    errorCodes
  };
}

import { Button } from '../common/Button.jsx';

function formatFieldValue(field, value) {
  if (field.type === 'select') {
    const match = (field.options || []).find((opt) => opt.value === value);
    return match ? match.label : '—';
  }
  if (value === '' || value === undefined || value === null) {
    return '—';
  }
  return String(value);
}

export function ReviewStep({ scenario, values, errors, onEditStep }) {
  const reviewSteps = scenario.steps.slice(0, -1);

  return (
    <div className="stack-md">
      {reviewSteps.map((step, stepIndex) => {
        const hasError = step.fields.some((f) => Boolean(errors[f.id]));
        return (
          <section
            key={step.id}
            className={`review-section ${hasError ? 'review-section-error' : ''}`.trim()}
            aria-labelledby={`review-${step.id}`}
          >
            <div className="panel-header-row">
              <h3 id={`review-${step.id}`}>
                Step {stepIndex + 1}: {step.label}
              </h3>
              <Button
                variant="ghost"
                onClick={() => onEditStep(stepIndex)}
                aria-label={`Edit Step ${stepIndex + 1}: ${step.label}`}
              >
                Edit
              </Button>
            </div>
            <dl className="review-grid">
              {step.fields.map((field) => (
                <div key={field.id} className="review-row">
                  <dt>{field.label}</dt>
                  <dd>
                    <span>{formatFieldValue(field, values[field.id])}</span>
                    {errors[field.id] ? (
                      <span className="field-error" role="alert">
                        {errors[field.id]}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}

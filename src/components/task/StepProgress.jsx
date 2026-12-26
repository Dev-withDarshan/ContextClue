export function StepProgress({ steps, currentStepIndex, visitedMaxStep, onStepSelect }) {
  return (
    <nav aria-label="Task progress">
      <ol className="step-track">
        {steps.map((step, index) => {
          const isCurrent = index === currentStepIndex;
          const isCompleted = index < currentStepIndex;
          const isReachable = index <= visitedMaxStep;
          const itemClass = isCurrent
            ? 'step-item step-item-active'
            : isCompleted
              ? 'step-item step-item-complete'
              : 'step-item';

          return (
            <li key={step.id} className={itemClass}>
              {isReachable && !isCurrent ? (
                <button
                  type="button"
                  className="step-btn"
                  onClick={() => onStepSelect(index)}
                >
                  <span className="step-num">
                    Step {index + 1} · {isCompleted ? 'Completed' : 'Visited'}
                  </span>
                  <span className="step-label">{step.label}</span>
                </button>
              ) : (
                <div
                  className="step-static"
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className="step-num">
                    Step {index + 1}
                    {isCurrent ? ' · Current' : ''}
                  </span>
                  <span className="step-label">{step.label}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

import { NoticeBanner } from '../components/common/NoticeBanner.jsx';
import { StatusTag } from '../components/common/StatusTag.jsx';
import { SCENARIO_SUMMARIES } from '../data/scenarios.js';

export function RunTaskPage() {
  return (
    <div className="stack-xl">
      <section className="page-header stack-sm">
        <p className="page-eyebrow">Study &amp; Demo Workspace Shell</p>
        <h1>Task Workspace</h1>
        <p className="page-lead">
          Structural shell for the dual equivalent 4-step tasks (<code>S1</code> and <code>S2</code>),
          controlled interruption overlay, and Mode B Context Recovery Panel.
        </p>
      </section>

      <NoticeBanner title="Interactive task engine not yet implemented" tone="warning">
        Full form fields, validation, and draft persistence are scheduled for <strong>Milestone 3</strong>.
        The Interruption Simulator, Context Capsule capture, and Change-Awareness Engine are scheduled
        for <strong>Milestone 4</strong>.
      </NoticeBanner>

      <section className="stack-md" aria-labelledby="scenario-shells-heading">
        <h2 id="scenario-shells-heading">Planned Equivalent Task Scenarios</h2>
        <div className="grid-two">
          {SCENARIO_SUMMARIES.map((scenario) => (
            <article key={scenario.id} className="panel stack-md">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'flex-start' }}>
                <div>
                  <span className="step-num">Scenario {scenario.id}</span>
                  <h3>{scenario.title}</h3>
                </div>
                <StatusTag label="Planned (M3)" tone="planned" />
              </div>

              <ol className="step-track" aria-label={`${scenario.title} steps`}>
                {scenario.steps.map((label, idx) => (
                  <li
                    key={label}
                    className={`step-item ${idx === 0 ? 'step-item-active' : ''}`.trim()}
                  >
                    <span className="step-num">Step {idx + 1}</span>
                    {label}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      <section className="grid-two" aria-label="Planned interruption and recovery shells">
        <article className="panel-subtle stack-sm">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <h3>Interruption Simulator</h3>
            <StatusTag label="Planned (M4)" tone="planned" />
          </div>
          <p className="muted">
            Will mask the task workspace during a controlled timed pause or brief lookup prompt at
            a standardized Step 3 checkpoint while recording exact <code>interruptedAt</code> and{' '}
            <code>resumedAt</code> timestamps.
          </p>
        </article>

        <article className="panel-subtle stack-sm">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <h3>Context Recovery Panel (Mode B)</h3>
            <StatusTag label="Planned (M4)" tone="planned" />
          </div>
          <p className="muted">
            Will present three scannable zones on return: <em>Where You Stopped</em>,{' '}
            <em>What Changed While You Were Away</em>, and a single primary{' '}
            <em>Recommended Next Action</em> button. Mode A will remain an unsabotaged baseline.
          </p>
        </article>
      </section>
    </div>
  );
}

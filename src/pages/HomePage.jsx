import { Button } from '../components/common/Button.jsx';

export function HomePage({ onNavigate }) {
  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <p className="page-eyebrow">Human-Computer Interaction Research</p>
        <h1>Interruption-Resilient Multi-Step Tasks</h1>
        <p className="page-lead">
          ContextClue evaluates whether explicit task-state recovery and constraint change
          awareness help people resume interrupted multi-step digital workflows with fewer errors
          and lower cognitive effort.
        </p>
        <div className="actions-row">
          <Button variant="primary" onClick={() => onNavigate('/viva')}>
            Quick Viva Demo
          </Button>
          <Button variant="secondary" onClick={() => onNavigate('/run')}>
            Open Task Workspace
          </Button>
          <Button variant="secondary" onClick={() => onNavigate('/lab')}>
            Evaluation Lab
          </Button>
          <Button variant="ghost" onClick={() => onNavigate('/methodology')}>
            Study Methodology
          </Button>
        </div>
      </section>

      <section className="grid-two" aria-label="Quick classroom demonstration">
        <article className="panel stack-sm">
          <h3>Quick Demo — Mode B (ContextClue)</h3>
          <p className="muted">
            Walk through a synthetic request with a controlled interruption, a policy cap update,
            and the 3-zone Context Recovery Panel. Demo runs are strictly excluded from formal
            study statistics.
          </p>
          <div className="actions-row">
            <Button
              variant="primary"
              onClick={() => onNavigate('/run', { demoMode: 'B' })}
            >
              Launch Mode B Demo
            </Button>
          </div>
        </article>

        <article className="panel stack-sm">
          <h3>Quick Demo — Mode A (Conventional Baseline)</h3>
          <p className="muted">
            Experience the exact same task, interruption, and updated policy constraints without
            context recovery hints for a fair side-by-side comparison.
          </p>
          <div className="actions-row">
            <Button
              variant="secondary"
              onClick={() => onNavigate('/run', { demoMode: 'A' })}
            >
              Launch Mode A Demo
            </Button>
          </div>
        </article>
      </section>

      <section className="panel-subtle stack-sm" aria-labelledby="about-privacy-heading">
        <h2 id="about-privacy-heading">Local-First &amp; Privacy-Preserving</h2>
        <p className="muted">
          All scenarios use synthetic data only. Session drafts, questionnaire responses, and
          evaluation records stay locally inside your browser with zero external API calls, no
          tracking, and formula-safe CSV export.
        </p>
      </section>
    </div>
  );
}

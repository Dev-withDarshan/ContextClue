import { Button } from '../components/common/Button.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { NoticeBanner } from '../components/common/NoticeBanner.jsx';

export function LabPage({ onNavigate }) {
  return (
    <div className="stack-xl">
      <section className="page-header stack-sm">
        <p className="page-eyebrow">Evaluator View</p>
        <h1>Evaluation Lab</h1>
        <p className="page-lead">
          Stores genuine Mode A vs. Mode B participant sessions locally in the browser. Demo and
          pilot records are strictly separated from formal study averages.
        </p>
      </section>

      <EmptyState
        title="No evaluation sessions recorded yet"
        description="ContextClue never displays fabricated scores, placeholder participant counts, or simulated charts. Recording, Raw NASA-TLX / SUS questionnaires, Recharts comparisons, and formula-safe CSV export are scheduled for Milestone 5."
        action={
          <div className="actions-row" style={{ justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => onNavigate('/methodology')}>
              Review Evaluation Protocol
            </Button>
          </div>
        }
      />

      <NoticeBanner title="Planned metrics &amp; exports (Milestone 5)">
        Resumption lag (<code>firstCorrectActionAt - resumedAt</code> using an equivalent
        task-progress action in both modes), separate Mode B recovery navigation time (
        <code>recoveryNavTimeMs</code>), active task time, completion status, validation errors,
        post-interruption constraint errors, deduplicated interaction events, SUS (
        <code>0–100</code>), Raw NASA-TLX (<code>0–100</code>), and formula-safe RFC 4180 CSV
        export.
      </NoticeBanner>
    </div>
  );
}

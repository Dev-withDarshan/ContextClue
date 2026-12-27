import { NoticeBanner } from '../components/common/NoticeBanner.jsx';

const COUNTERBALANCE_ORDERS = [
  { order: 'Order 1', trial1: 'Mode A + S1 (Travel) · V1', trial2: 'Mode B + S2 (Procurement) · V2' },
  { order: 'Order 2', trial1: 'Mode B + S1 (Travel) · V1', trial2: 'Mode A + S2 (Procurement) · V2' },
  { order: 'Order 3', trial1: 'Mode A + S2 (Procurement) · V1', trial2: 'Mode B + S1 (Travel) · V2' },
  { order: 'Order 4', trial1: 'Mode B + S2 (Procurement) · V1', trial2: 'Mode A + S1 (Travel) · V2' }
];

export function MethodologyPage() {
  return (
    <div className="stack-xl">
      <section className="page-header stack-sm">
        <p className="page-eyebrow">Evaluator View · BITE311L Experimental Protocol v1.2</p>
        <h1>Study Methodology &amp; Fairness Rules</h1>
        <p className="page-lead">
          Detailed research protocol for evaluators. Kept separate from the participant task
          workspace to avoid priming participants with expected study outcomes.
        </p>
      </section>

      <section className="panel stack-sm" aria-labelledby="fairness-heading">
        <h2 id="fairness-heading">Fair Baseline Guarantee</h2>
        <p className="muted">
          Mode A (Conventional Baseline) retains typed form inputs across interruptions, uses the
          same visual design tokens, accessible policy constraints panel, and validation rules, and
          experiences the exact same interruption duration, trigger point, active 2-item
          coordinator-memo secondary task (<code>V1</code>/<code>V2</code>, required in
          Pilot/Formal with incorrect and &ldquo;Not sure&rdquo; answers accepted), and simulated
          environment change as Mode B.
        </p>
      </section>

      <section className="stack-md" aria-labelledby="counterbalance-heading">
        <h2 id="counterbalance-heading">Four-Order Counterbalancing</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Rotation</th>
                <th scope="col">Trial 1</th>
                <th scope="col">Trial 2</th>
              </tr>
            </thead>
            <tbody>
              {COUNTERBALANCE_ORDERS.map((row) => (
                <tr key={row.order}>
                  <td><strong>{row.order}</strong></td>
                  <td>{row.trial1}</td>
                  <td>{row.trial2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <NoticeBanner title="Precise resumption lag definition (IA-002)">
        Resumption lag is defined strictly as <code>firstCorrectActionAt - resumedAt</code>,
        using an <strong>equivalent, objectively identifiable correct task-progress action</strong>{' '}
        in both Mode A and Mode B (e.g., entering or updating a valid value on the impacted or
        required pending field). A Mode B recovery jump button, automatic focus movement, or panel
        dismissal does <strong>not</strong> stop the primary timer; recovery panel actions are
        tracked separately as <code>recoveryNavTimeMs</code>.
      </NoticeBanner>
    </div>
  );
}

import { NoticeBanner } from '../components/common/NoticeBanner.jsx';

const COUNTERBALANCE_ORDERS = [
  { order: 'Order 1', trial1: 'Mode A + S1 (Travel)', trial2: 'Mode B + S2 (Procurement)' },
  { order: 'Order 2', trial1: 'Mode B + S1 (Travel)', trial2: 'Mode A + S2 (Procurement)' },
  { order: 'Order 3', trial1: 'Mode A + S2 (Procurement)', trial2: 'Mode B + S1 (Travel)' },
  { order: 'Order 4', trial1: 'Mode B + S2 (Procurement)', trial2: 'Mode A + S1 (Travel)' }
];

export function MethodologyPage() {
  return (
    <div className="stack-xl">
      <section className="page-header stack-sm">
        <p className="page-eyebrow">BITE311L · Experimental Protocol</p>
        <h1>Study Methodology &amp; Fairness Rules</h1>
        <p className="page-lead">
          Summary of the approved Milestone 1 evaluation protocol designed as an exploratory
          undergraduate usability study.
        </p>
      </section>

      <section className="panel stack-sm" aria-labelledby="fairness-heading">
        <h2 id="fairness-heading">Fair Baseline Guarantee</h2>
        <p className="muted">
          Mode A (Conventional Baseline) retains typed form inputs across interruptions, uses the
          same visual design tokens and accessibility standards, and experiences the exact same
          interruption duration, trigger point, and simulated environment change as Mode B.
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

      <NoticeBanner title="Precise resumption lag definition">
        Resumption lag is defined strictly as <code>firstCorrectActionAt - resumedAt</code>: the
        interval between returning from the interruption and performing the first{' '}
        <strong>correct task-progress action</strong>. Dismissing a banner, clicking blank space,
        or redundant backtracking does not stop the timer.
      </NoticeBanner>
    </div>
  );
}

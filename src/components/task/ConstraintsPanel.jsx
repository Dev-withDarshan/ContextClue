export function ConstraintsPanel({ scenario, env }) {
  return (
    <aside className="constraints-panel stack-md" aria-labelledby="constraints-heading">
      <div>
        <p className="page-eyebrow">Reference &amp; Policy</p>
        <h2 id="constraints-heading">Current Constraints</h2>
      </div>

      <dl className="constraints-list">
        <div>
          <dt>{env.unitCapLabel}</dt>
          <dd className="mono">{env.currency} {env.unitCap}</dd>
        </div>
        <div>
          <dt>{env.totalCapLabel}</dt>
          <dd className="mono">{env.currency} {env.totalCap}</dd>
        </div>
        <div>
          <dt>Submission cutoff date</dt>
          <dd className="mono">{env.deadline}</dd>
        </div>
      </dl>

      <div className="stack-sm">
        <h3 className="constraints-subhead">Scenario Notes</h3>
        <ul className="constraints-notes">
          {scenario.referenceBrief.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

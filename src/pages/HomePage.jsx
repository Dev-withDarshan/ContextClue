import { Button } from '../components/common/Button.jsx';
import { NoticeBanner } from '../components/common/NoticeBanner.jsx';
import { StatusTag } from '../components/common/StatusTag.jsx';

const MILESTONE_MODULES = [
  {
    name: 'App Shell, Design System & Routing',
    statusLabel: 'Implemented (M2)',
    tone: 'ready',
    detail: 'Accessible navigation, WCAG AA tokens, responsive layout, keyboard focus, and reduced-motion rules.'
  },
  {
    name: 'Dual Task Scenarios (S1 & S2) & Mode A Baseline',
    statusLabel: 'Planned (M3)',
    tone: 'planned',
    detail: 'Conference Travel & Equipment Procurement 4-step workflows with normal draft persistence.'
  },
  {
    name: 'Interruption Simulator, Context Capsule & Recovery UI',
    statusLabel: 'Planned (M4)',
    tone: 'planned',
    detail: 'Controlled interruption overlay, deterministic snapshot diffing, and 3-zone Mode B recovery panel.'
  },
  {
    name: 'HCI Evaluation Lab, Telemetry & CSV Export',
    statusLabel: 'Planned (M5)',
    tone: 'planned',
    detail: 'Counterbalanced session runner, Raw NASA-TLX & SUS questionnaires, Recharts comparisons, formula-safe CSV.'
  }
];

export function HomePage({ onNavigate }) {
  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <p className="page-eyebrow">BITE311L · Milestone 2 Foundation</p>
        <h1>Interruption-Resilient Interface for Multi-Step Digital Tasks</h1>
        <p className="page-lead">
          ContextClue is an undergraduate HCI research application built to evaluate whether
          explicit context recovery and change awareness reduce resumption lag, post-interruption
          errors, and cognitive workload compared to a conventional multi-step form.
        </p>
        <div className="actions-row">
          <Button variant="primary" onClick={() => onNavigate('/run')}>
            Open Task Workspace Shell
          </Button>
          <Button variant="secondary" onClick={() => onNavigate('/lab')}>
            View Evaluation Lab
          </Button>
          <Button variant="ghost" onClick={() => onNavigate('/methodology')}>
            Read Study Methodology
          </Button>
        </div>
      </section>

      <NoticeBanner title="Milestone 2 scope notice" tone="warning">
        This build implements the <strong>foundation shell, design system, and navigation only</strong>.
        Task forms, the Interruption Simulator, Context Capsule engine, Change-Awareness diffing,
        and telemetry analytics are <strong>not yet implemented</strong> and are labeled accordingly.
      </NoticeBanner>

      <section className="stack-md" aria-labelledby="module-status-heading">
        <h2 id="module-status-heading">Development Status</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Module</th>
                <th scope="col">Status</th>
                <th scope="col">Scope</th>
              </tr>
            </thead>
            <tbody>
              {MILESTONE_MODULES.map((mod) => (
                <tr key={mod.name}>
                  <td><strong>{mod.name}</strong></td>
                  <td><StatusTag label={mod.statusLabel} tone={mod.tone} /></td>
                  <td className="muted">{mod.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

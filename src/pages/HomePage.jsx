import { Button } from '../components/common/Button.jsx';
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
    statusLabel: 'Implemented (M3)',
    tone: 'ready',
    detail: 'Shared 4-step form engine, field & logical validation, editable review, and schema-validated local draft persistence.'
  },
  {
    name: 'Interruption Simulator, Context Capsule & Recovery UI',
    statusLabel: 'Implemented (M4)',
    tone: 'ready',
    detail: 'Controlled interruption overlay, deterministic snapshot diffing, and 3-zone Mode B recovery panel.'
  },
  {
    name: 'HCI Evaluation Lab, Telemetry & CSV Export',
    statusLabel: 'Implemented (M5)',
    tone: 'ready',
    detail: 'Counterbalanced session runner, Raw NASA-TLX & SUS questionnaires, Recharts comparisons, formula-safe CSV.'
  }
];

export function HomePage({ onNavigate }) {
  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <p className="page-eyebrow">BITE311L · Human-Computer Interaction</p>
        <h1>ContextClue Task Workspace</h1>
        <p className="page-lead">
          Complete realistic, synthetic multi-step digital request workflows with real-time
          validation, clear policy constraints, and automatic local draft recovery.
        </p>
        <div className="actions-row">
          <Button variant="primary" onClick={() => onNavigate('/run')}>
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

      <section className="stack-md" aria-labelledby="module-status-heading">
        <h2 id="module-status-heading">Project Implementation Status</h2>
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

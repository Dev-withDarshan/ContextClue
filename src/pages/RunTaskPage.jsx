import { useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../data/scenarios.js';
import { TaskWorkspace } from '../components/task/TaskWorkspace.jsx';

export function RunTaskPage() {
  const [selectedId, setSelectedId] = useState('S1');
  const scenario = SCENARIOS[selectedId] || SCENARIOS.S1;

  return (
    <div className="stack-lg">
      <section className="page-header stack-md">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Task Workspace</p>
            <h1>{scenario.title}</h1>
            <p className="page-lead">{scenario.contextSummary}</p>
          </div>

          <div className="scenario-switch" role="group" aria-label="Choose task scenario">
            {SCENARIO_LIST.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`segment-btn ${active ? 'segment-btn-active' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => setSelectedId(item.id)}
                >
                  {item.id}: {item.shortTitle}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <TaskWorkspace key={scenario.id} scenario={scenario} />
    </div>
  );
}

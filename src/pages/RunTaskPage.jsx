import { useCallback, useRef, useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../data/scenarios.js';
import { TaskWorkspace } from '../components/task/TaskWorkspace.jsx';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { loadActiveScenarioId, saveActiveScenarioId } from '../state/storage.js';

export function RunTaskPage() {
  const [surface, setSurface] = useState('practice'); // 'practice' | 'trial'
  const [selectedId, setSelectedId] = useState(loadActiveScenarioId);
  const memoryDraftsRef = useRef({});
  const scenario = SCENARIOS[selectedId] || SCENARIOS.S1;

  const handleSelectScenario = (nextId) => {
    setSelectedId(nextId);
    saveActiveScenarioId(nextId);
  };

  const handleMemoryDraftChange = useCallback((scenarioId, nextDraft) => {
    if (nextDraft === null) {
      delete memoryDraftsRef.current[scenarioId];
    } else {
      memoryDraftsRef.current[scenarioId] = nextDraft;
    }
  }, []);

  return (
    <div className="stack-lg">
      <section className="page-header stack-md">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Task Workspace</p>
            <h1>
              {surface === 'trial' ? 'Guided Interruption Session' : scenario.title}
            </h1>
            <p className="page-lead">
              {surface === 'trial'
                ? 'Run a controlled Mode A or Mode B session using the shared four-step request workspace.'
                : scenario.contextSummary}
            </p>
          </div>

          <div className="scenario-switch" role="group" aria-label="Workspace mode">
            <button
              type="button"
              className={`segment-btn ${surface === 'practice' ? 'segment-btn-active' : ''}`.trim()}
              aria-pressed={surface === 'practice'}
              onClick={() => setSurface('practice')}
            >
              Practice Form
            </button>
            <button
              type="button"
              className={`segment-btn ${surface === 'trial' ? 'segment-btn-active' : ''}`.trim()}
              aria-pressed={surface === 'trial'}
              onClick={() => setSurface('trial')}
            >
              Guided Session
            </button>
          </div>
        </div>

        {surface === 'practice' ? (
          <div className="scenario-switch" role="group" aria-label="Choose task scenario">
            {SCENARIO_LIST.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`segment-btn ${active ? 'segment-btn-active' : ''}`.trim()}
                  aria-pressed={active}
                  onClick={() => handleSelectScenario(item.id)}
                >
                  {item.id}: {item.shortTitle}
                </button>
              );
            })}
          </div>
        ) : null}
      </section>

      {surface === 'trial' ? (
        <TrialRunner />
      ) : (
        <TaskWorkspace
          key={scenario.id}
          scenario={scenario}
          memoryDrafts={memoryDraftsRef.current}
          onMemoryDraftChange={handleMemoryDraftChange}
        />
      )}
    </div>
  );
}

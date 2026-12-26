import { useCallback, useEffect, useRef, useState } from 'react';
import { SCENARIO_LIST, SCENARIOS } from '../data/scenarios.js';
import { TaskWorkspace } from '../components/task/TaskWorkspace.jsx';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { loadActiveScenarioId, saveActiveScenarioId } from '../state/storage.js';

export function RunTaskPage({ initialDemoMode = null, onClearDemo = null }) {
  const [surface, setSurface] = useState(initialDemoMode ? 'trial' : 'practice');
  const [selectedId, setSelectedId] = useState(loadActiveScenarioId);
  const memoryDraftsRef = useRef({});
  const scenario = SCENARIOS[selectedId] || SCENARIOS.S1;

  useEffect(() => {
    if (initialDemoMode) {
      setSurface('trial');
    }
  }, [initialDemoMode]);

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

  const handleSurfaceChange = (nextSurface) => {
    setSurface(nextSurface);
    if (nextSurface === 'practice' && typeof onClearDemo === 'function') {
      onClearDemo();
    }
  };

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
                ? 'Run a controlled session using the shared four-step request workspace.'
                : scenario.contextSummary}
            </p>
          </div>

          <div className="scenario-switch" role="group" aria-label="Workspace mode">
            <button
              type="button"
              className={`segment-btn ${surface === 'practice' ? 'segment-btn-active' : ''}`.trim()}
              aria-pressed={surface === 'practice'}
              onClick={() => handleSurfaceChange('practice')}
            >
              Practice Form
            </button>
            <button
              type="button"
              className={`segment-btn ${surface === 'trial' ? 'segment-btn-active' : ''}`.trim()}
              aria-pressed={surface === 'trial'}
              onClick={() => handleSurfaceChange('trial')}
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
        <TrialRunner initialDemoMode={initialDemoMode} onClearDemo={onClearDemo} />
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

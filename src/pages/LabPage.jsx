import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  buildEvaluationSummary,
  LEGACY_PROTOCOL_VERSION,
  PROTOCOL_VERSION,
  serializeEventLogsToJson,
  serializeSessionsToCsv,
  SESSION_TYPES,
  triggerCsvDownload,
  triggerFileDownload
} from '../engine/index.js';
import {
  clearAllEvaluationSessions,
  deleteEvaluationSession,
  loadEvaluationSessions
} from '../state/storage.js';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { NoticeBanner } from '../components/common/NoticeBanner.jsx';

function fmtMsToSec(ms) {
  return typeof ms === 'number' && Number.isFinite(ms) ? `${(ms / 1000).toFixed(2)}s` : '—';
}

function fmtNum(val) {
  return typeof val === 'number' && Number.isFinite(val) ? String(val) : '—';
}

export function LabPage({ onNavigate }) {
  const [sessionsState, setSessionsState] = useState(loadEvaluationSessions);
  const [filterType, setFilterType] = useState(SESSION_TYPES.FORMAL);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [storageError, setStorageError] = useState('');

  const allSessions = useMemo(
    () => (Array.isArray(sessionsState.value) ? sessionsState.value : []),
    [sessionsState.value]
  );

  const summary = useMemo(
    () => buildEvaluationSummary(allSessions, filterType, PROTOCOL_VERSION),
    [allSessions, filterType]
  );

  // Strict protocol isolation: active Evaluation Lab view shows Protocol 1.2 only
  const scopedSessions = useMemo(
    () =>
      allSessions.filter(
        (s) => s.sessionType === filterType && s.protocolVersion === PROTOCOL_VERSION
      ),
    [allSessions, filterType]
  );

  const legacySessions = useMemo(
    () => allSessions.filter((s) => s.protocolVersion === LEGACY_PROTOCOL_VERSION),
    [allSessions]
  );

  const chartData = useMemo(() => {
    const m = summary.metrics;
    return [
      {
        metric: 'Resumption Lag (s)',
        ModeA: m.resumptionLagMs.modeA.mean !== null ? Number((m.resumptionLagMs.modeA.mean / 1000).toFixed(2)) : 0,
        ModeB: m.resumptionLagMs.modeB.mean !== null ? Number((m.resumptionLagMs.modeB.mean / 1000).toFixed(2)) : 0,
        hasData: m.resumptionLagMs.modeA.n > 0 && m.resumptionLagMs.modeB.n > 0
      },
      {
        metric: 'Active Time (s)',
        ModeA: m.activeTaskTimeMs.modeA.mean !== null ? Number((m.activeTaskTimeMs.modeA.mean / 1000).toFixed(2)) : 0,
        ModeB: m.activeTaskTimeMs.modeB.mean !== null ? Number((m.activeTaskTimeMs.modeB.mean / 1000).toFixed(2)) : 0,
        hasData: m.activeTaskTimeMs.modeA.n > 0 && m.activeTaskTimeMs.modeB.n > 0
      }
    ].filter((row) => row.hasData);
  }, [summary]);

  const questionnaireChartData = useMemo(() => {
    const m = summary.metrics;
    return [
      {
        metric: 'SUS (0–100)',
        ModeA: m.susScore.modeA.mean ?? 0,
        ModeB: m.susScore.modeB.mean ?? 0,
        hasData: m.susScore.modeA.n > 0 && m.susScore.modeB.n > 0
      },
      {
        metric: 'Raw TLX (0–100)',
        ModeA: m.rawTlxScore.modeA.mean ?? 0,
        ModeB: m.rawTlxScore.modeB.mean ?? 0,
        hasData: m.rawTlxScore.modeA.n > 0 && m.rawTlxScore.modeB.n > 0
      }
    ].filter((row) => row.hasData);
  }, [summary]);

  const refreshSessions = () => {
    setSessionsState(loadEvaluationSessions());
  };

  const handleExportCsv = () => {
    const csv = serializeSessionsToCsv(scopedSessions);
    triggerCsvDownload(
      csv,
      `contextclue-p${PROTOCOL_VERSION}-${filterType}-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handleExportEvents = () => {
    const json = serializeEventLogsToJson(scopedSessions);
    triggerFileDownload(
      json,
      `contextclue-p${PROTOCOL_VERSION}-${filterType}-events-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportAllBackup = () => {
    const csv = serializeSessionsToCsv(allSessions);
    triggerCsvDownload(csv, `contextclue-all-backup-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleExportLegacyBackup = () => {
    const csv = serializeSessionsToCsv(legacySessions);
    triggerCsvDownload(
      csv,
      `contextclue-legacy-p${LEGACY_PROTOCOL_VERSION}-backup-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handleConfirmDeleteSingle = () => {
    if (!pendingDeleteId) return;
    const res = deleteEvaluationSession(pendingDeleteId);
    setPendingDeleteId(null);
    if (!res.ok) {
      setStorageError(`Could not delete session record (${res.reason}).`);
      return;
    }
    setStorageError('');
    refreshSessions();
  };

  const handleConfirmClearAll = () => {
    const res = clearAllEvaluationSessions();
    setConfirmClearAll(false);
    if (!res.ok) {
      setStorageError(`Could not clear all evaluation records (${res.reason}).`);
      return;
    }
    setStorageError('');
    refreshSessions();
  };

  return (
    <div className="stack-xl">
      <section className="page-header stack-md">
        <div className="panel-header-row">
          <div className="stack-sm">
            <p className="page-eyebrow">Evaluator View · Protocol v{PROTOCOL_VERSION}</p>
            <h1>Evaluation Lab</h1>
            <p className="page-lead">
              Comparative analysis of genuine locally recorded sessions under Protocol v
              {PROTOCOL_VERSION}. Formal study, pilot, demonstration, and legacy v
              {LEGACY_PROTOCOL_VERSION} records remain strictly separated.
            </p>
          </div>

          <div className="actions-row">
            <Button
              variant="secondary"
              disabled={scopedSessions.length === 0}
              onClick={handleExportCsv}
            >
              Export {filterType} CSV ({scopedSessions.length})
            </Button>
            <Button
              variant="secondary"
              disabled={scopedSessions.length === 0}
              onClick={handleExportEvents}
            >
              Export {filterType} Events JSON ({scopedSessions.length})
            </Button>
            {allSessions.length > scopedSessions.length ? (
              <Button variant="ghost" onClick={handleExportAllBackup}>
                Backup All CSV ({allSessions.length})
              </Button>
            ) : null}
            {allSessions.length > 0 ? (
              <Button variant="ghost" onClick={() => setConfirmClearAll(true)}>
                Clear All Local Data
              </Button>
            ) : null}
          </div>
        </div>

        <div className="scenario-switch" role="group" aria-label="Session type filter">
          {[
            { id: SESSION_TYPES.FORMAL, label: 'Formal Study' },
            { id: SESSION_TYPES.PILOT, label: 'Pilot' },
            { id: SESSION_TYPES.DEMO, label: 'Demo' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`segment-btn ${filterType === tab.id ? 'segment-btn-active' : ''}`.trim()}
              aria-pressed={filterType === tab.id}
              onClick={() => setFilterType(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {storageError ? (
        <NoticeBanner title="Storage operation failed" tone="warning">
          {storageError}
        </NoticeBanner>
      ) : null}

      {!sessionsState.ok && sessionsState.reason !== 'empty' ? (
        <NoticeBanner title="Storage notice" tone="warning">
          Saved evaluation records could not be validated ({sessionsState.reason}). No invalid or
          fabricated records are displayed.
        </NoticeBanner>
      ) : null}

      {legacySessions.length > 0 ? (
        <NoticeBanner title={`Legacy Protocol v${LEGACY_PROTOCOL_VERSION} records preserved`}>
          {legacySessions.length} earlier session record(s) from Protocol v
          {LEGACY_PROTOCOL_VERSION} are stored safely in this browser and excluded from Protocol v
          {PROTOCOL_VERSION} comparisons and default exports.{' '}
          <Button variant="ghost" onClick={handleExportLegacyBackup}>
            Export Legacy v{LEGACY_PROTOCOL_VERSION} Backup ({legacySessions.length})
          </Button>
        </NoticeBanner>
      ) : null}

      {scopedSessions.length === 0 ? (
        <EmptyState
          title={`No ${filterType} sessions recorded yet`}
          description="ContextClue never displays fabricated scores, placeholder participant counts, or simulated charts. Start a Guided Session in Run Task to record real measurements."
          action={
            <div className="actions-row" style={{ justifyContent: 'center' }}>
              <Button variant="primary" onClick={() => onNavigate('/run')}>
                Open Run Task
              </Button>
              <Button variant="secondary" onClick={() => onNavigate('/methodology')}>
                Review Protocol
              </Button>
            </div>
          }
        />
      ) : (
        <div className="stack-xl">
          <section className="grid-stats" aria-label="Sample summary">
            <div className="stat-box">
              <span className="page-eyebrow">Total Records</span>
              <strong className="stat-value mono">{summary.totalRecords}</strong>
            </div>
            <div className="stat-box">
              <span className="page-eyebrow">Eligible Complete</span>
              <strong className="stat-value mono">{summary.eligibleCount}</strong>
            </div>
            <div className="stat-box">
              <span className="page-eyebrow">Paired Participants</span>
              <strong className="stat-value mono">{summary.pairedParticipants}</strong>
            </div>
            <div className="stat-box">
              <span className="page-eyebrow">Excluded / Incomplete Pairs</span>
              <strong className="stat-value mono">
                {summary.excludedCount} / {summary.incompletePairs}
              </strong>
            </div>
          </section>

          {summary.pairedParticipants === 0 ? (
            <NoticeBanner title="No complete Mode A + Mode B pairs yet">
              Primary comparisons include only eligible, complete paired participants who finished
              both Mode A and Mode B under the same session type.
            </NoticeBanner>
          ) : (
            <div className="grid-two">
              {chartData.length > 0 ? (
                <section className="panel stack-sm" aria-labelledby="timing-chart-heading">
                  <h2 id="timing-chart-heading">Timing Comparison (Mean Seconds)</h2>
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D0D7DE" />
                        <XAxis dataKey="metric" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="ModeA" name="Mode A (Baseline)" fill="#64748B" />
                        <Bar dataKey="ModeB" name="Mode B (ContextClue)" fill="#1D4ED8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              ) : null}

              {questionnaireChartData.length > 0 ? (
                <section className="panel stack-sm" aria-labelledby="quest-chart-heading">
                  <h2 id="quest-chart-heading">SUS &amp; Raw NASA-TLX (Mean 0–100)</h2>
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer>
                      <BarChart data={questionnaireChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D0D7DE" />
                        <XAxis dataKey="metric" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="ModeA" name="Mode A (Baseline)" fill="#64748B" />
                        <Bar dataKey="ModeB" name="Mode B (ContextClue)" fill="#1D4ED8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              ) : null}
            </div>
          )}

          <section className="stack-sm" aria-labelledby="summary-table-heading">
            <h2 id="summary-table-heading">Paired Comparison Table (Eligible Only)</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Metric</th>
                    <th scope="col">Mode A Mean (n)</th>
                    <th scope="col">Mode B Mean (n)</th>
                    <th scope="col">Diff (B − A) Mean</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Resumption lag</strong></td>
                    <td className="mono">{fmtMsToSec(summary.metrics.resumptionLagMs.modeA.mean)} ({summary.metrics.resumptionLagMs.modeA.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.resumptionLagMs.modeB.mean)} ({summary.metrics.resumptionLagMs.modeB.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.resumptionLagMs.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Active task time</strong></td>
                    <td className="mono">{fmtMsToSec(summary.metrics.activeTaskTimeMs.modeA.mean)} ({summary.metrics.activeTaskTimeMs.modeA.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.activeTaskTimeMs.modeB.mean)} ({summary.metrics.activeTaskTimeMs.modeB.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.activeTaskTimeMs.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>SUS (higher better)</strong></td>
                    <td className="mono">{fmtNum(summary.metrics.susScore.modeA.mean)} ({summary.metrics.susScore.modeA.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.susScore.modeB.mean)} ({summary.metrics.susScore.modeB.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.susScore.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Post-interruption constraint errors</strong></td>
                    <td className="mono">{fmtNum(summary.metrics.postInterruptionConstraintErrors.modeA.mean)} ({summary.metrics.postInterruptionConstraintErrors.modeA.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.postInterruptionConstraintErrors.modeB.mean)} ({summary.metrics.postInterruptionConstraintErrors.modeB.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.postInterruptionConstraintErrors.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Unnecessary interactions</strong></td>
                    <td className="mono">{fmtNum(summary.metrics.unnecessaryInteractions.modeA.mean)} ({summary.metrics.unnecessaryInteractions.modeA.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.unnecessaryInteractions.modeB.mean)} ({summary.metrics.unnecessaryInteractions.modeB.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.unnecessaryInteractions.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Raw TLX (lower better)</strong></td>
                    <td className="mono">{fmtNum(summary.metrics.rawTlxScore.modeA.mean)} ({summary.metrics.rawTlxScore.modeA.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.rawTlxScore.modeB.mean)} ({summary.metrics.rawTlxScore.modeB.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.rawTlxScore.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Secondary-task accuracy (0–1, secondary)</strong></td>
                    <td className="mono">{fmtNum(summary.metrics.secondaryTaskAccuracy.modeA.mean)} ({summary.metrics.secondaryTaskAccuracy.modeA.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.secondaryTaskAccuracy.modeB.mean)} ({summary.metrics.secondaryTaskAccuracy.modeB.n})</td>
                    <td className="mono">{fmtNum(summary.metrics.secondaryTaskAccuracy.diffBMinusA.mean)}</td>
                  </tr>
                  <tr>
                    <td><strong>Secondary-task time (secondary)</strong></td>
                    <td className="mono">{fmtMsToSec(summary.metrics.secondaryTaskResponseTimeMs.modeA.mean)} ({summary.metrics.secondaryTaskResponseTimeMs.modeA.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.secondaryTaskResponseTimeMs.modeB.mean)} ({summary.metrics.secondaryTaskResponseTimeMs.modeB.n})</td>
                    <td className="mono">{fmtMsToSec(summary.metrics.secondaryTaskResponseTimeMs.diffBMinusA.mean)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="stack-sm" aria-labelledby="sessions-table-heading">
            <h2 id="sessions-table-heading">Recorded {filterType} Sessions</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Participant</th>
                    <th scope="col">Mode / Scenario</th>
                    <th scope="col">Status</th>
                    <th scope="col">Resumption Lag</th>
                    <th scope="col">Active Time</th>
                    <th scope="col">SUS</th>
                    <th scope="col">Raw TLX</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {scopedSessions.map((s) => (
                    <tr key={s.sessionId}>
                      <td className="mono">{s.participantId}</td>
                      <td>Mode {s.mode} · {s.scenarioId}</td>
                      <td>
                        {s.timingInvalidated ? `${s.status} (timing flagged)` : s.status}
                      </td>
                      <td className="mono">{fmtMsToSec(s.telemetry?.resumptionLagMs)}</td>
                      <td className="mono">{fmtMsToSec(s.telemetry?.activeTaskTimeMs)}</td>
                      <td className="mono">{fmtNum(s.questionnaire?.sus?.totalScore)}</td>
                      <td className="mono">{fmtNum(s.questionnaire?.rawTlx?.meanScore)}</td>
                      <td>
                        <Button
                          variant="ghost"
                          onClick={() => setPendingDeleteId(s.sessionId)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <NoticeBanner title="Exploratory interpretation notice">
            Descriptive summaries reflect only genuine locally recorded sessions. Do not claim
            statistical significance or population-level improvement from small undergraduate
            samples.
          </NoticeBanner>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete this session?"
        message="This removes the selected session record from local browser storage."
        confirmLabel="Delete Session"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteSingle}
        onCancel={() => setPendingDeleteId(null)}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear all evaluation records?"
        message="All locally saved formal, pilot, and demo session records will be permanently removed. Export CSV first if you want a backup."
        confirmLabel="Clear All Records"
        cancelLabel="Cancel"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  );
}

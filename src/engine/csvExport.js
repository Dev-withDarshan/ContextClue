/**
 * RFC 4180 CSV exporter with spreadsheet formula-injection protection
 * (including leading whitespace and control characters) plus anonymized event-log export (IA-022).
 */

function startsWithFormulaTrigger(str) {
  let idx = 0;
  while (idx < str.length) {
    const code = str.charCodeAt(idx);
    if (code <= 0x20 || code === 0x7f) {
      idx += 1;
    } else {
      break;
    }
  }
  const firstMeaningful = str[idx];
  return firstMeaningful === '=' || firstMeaningful === '+' || firstMeaningful === '-' || firstMeaningful === '@';
}

export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) {
    return '';
  }
  let str = String(value);
  if (startsWithFormulaTrigger(str) || str.startsWith('\t') || str.startsWith('\r')) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const CSV_COLUMNS = [
  'sessionId',
  'participantId',
  'sessionType',
  'protocolVersion',
  'counterbalanceOrder',
  'trialNumber',
  'consentGiven',
  'mode',
  'scenarioId',
  'status',
  'timingInvalidated',
  'refreshCount',
  'exclusionReason',
  'interruptionCompleted',
  'secondaryVariantId',
  'secondaryAttempted',
  'secondaryItemsPresented',
  'secondaryItemsAttempted',
  'secondaryItemsCorrect',
  'secondaryAccuracy',
  'secondaryResponseTimeMs',
  'lookupResponse',
  'startedAt',
  'interruptedAt',
  'resumedAt',
  'completedAt',
  'totalElapsedMs',
  'resumptionLagMs',
  'recoveryNavTimeMs',
  'constraintCorrectionTimeMs',
  'activeTaskTimeMs',
  'interruptionDurationMs',
  'validationErrors',
  'postInterruptionConstraintErrors',
  'unnecessaryInteractions',
  'susScore',
  'susResponses',
  'rawTlxScore',
  'rawTlxResponses',
  'questionnaireStatus',
  'comment'
];

export function serializeSessionsToCsv(sessions) {
  const rows = [CSV_COLUMNS.join(',')];
  for (const s of sessions || []) {
    const t = s.telemetry || {};
    const q = s.questionnaire || {};
    const values = [
      s.sessionId,
      s.participantId,
      s.sessionType,
      s.protocolVersion,
      s.counterbalanceOrder ?? '',
      s.trialNumber ?? '',
      Boolean(s.consentGiven),
      s.mode,
      s.scenarioId,
      s.status,
      Boolean(s.timingInvalidated),
      s.refreshCount ?? 0,
      s.exclusionReason || '',
      Boolean(s.interruptionCompleted),
      s.secondaryTask?.variantId ?? '',
      s.secondaryTask?.attempted ?? '',
      s.secondaryTask?.itemsPresented ?? '',
      s.secondaryTask?.itemsAttempted ?? '',
      s.secondaryTask?.itemsCorrect ?? '',
      s.secondaryTask?.accuracy ?? '',
      s.secondaryTask?.responseTimeMs ?? '',
      s.lookupResponse || '',
      s.startedAt || '',
      s.interruptedAt || '',
      s.resumedAt || '',
      s.completedAt || '',
      t.totalElapsedMs ?? '',
      t.resumptionLagMs ?? '',
      t.recoveryNavTimeMs ?? '',
      t.constraintCorrectionTimeMs ?? '',
      t.activeTaskTimeMs ?? '',
      t.interruptionDurationMs ?? '',
      t.validationErrors ?? '',
      t.postInterruptionConstraintErrors ?? '',
      t.unnecessaryInteractions ?? '',
      q.sus?.totalScore ?? '',
      Array.isArray(q.sus?.responses) ? q.sus.responses.join('|') : '',
      q.rawTlx?.meanScore ?? '',
      q.rawTlx?.dimensions
        ? ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration']
            .map((k) => `${k}:${q.rawTlx.dimensions[k]}`)
            .join('|')
        : '',
      q.status || 'incomplete',
      q.comment || ''
    ];
    rows.push(values.map(sanitizeCsvCell).join(','));
  }
  return rows.join('\r\n');
}

export function serializeEventLogsToJson(sessions) {
  const payload = {
    exportedAt: new Date().toISOString(),
    records: (sessions || []).map((s) => ({
      sessionId: s.sessionId,
      participantId: s.participantId,
      sessionType: s.sessionType,
      protocolVersion: s.protocolVersion,
      mode: s.mode,
      scenarioId: s.scenarioId,
      secondaryTask: s.secondaryTask || null,
      events: Array.isArray(s.events) ? s.events : []
    }))
  };
  return JSON.stringify(payload, null, 2);
}

export function triggerFileDownload(content, filename, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerCsvDownload(csvText, filename = 'contextclue-evaluation-sessions.csv') {
  triggerFileDownload(csvText, filename, 'text/csv;charset=utf-8;');
}

import { useRef, useState } from 'react';
import {
  computeRawTlxScore,
  computeSusScore,
  RAW_TLX_DIMENSIONS,
  SUS_ITEMS
} from '../../engine/index.js';
import { Button } from '../common/Button.jsx';

const LIKERT_OPTIONS = [
  { value: 1, label: '1 — Strongly disagree' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5 — Strongly agree' }
];

export function QuestionnaireForm({ onComplete, onSkip }) {
  // Zero midpoint defaults: every answer starts explicitly unanswered (null)
  const [susResponses, setSusResponses] = useState(() => Array(10).fill(null));
  const [tlxValues, setTlxValues] = useState(() =>
    RAW_TLX_DIMENSIONS.reduce((acc, d) => ({ ...acc, [d.key]: '' }), {})
  );
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const submitErrorRef = useRef(null);

  const showError = (msg) => {
    setErrorMsg(msg);
    requestAnimationFrame(() => {
      submitErrorRef.current?.focus();
    });
  };

  const handleSusChange = (index, val) => {
    setSusResponses((prev) => prev.map((item, idx) => (idx === index ? val : item)));
    if (errorMsg) setErrorMsg('');
  };

  const handleTlxChange = (key, rawVal) => {
    setTlxValues((prev) => ({ ...prev, [key]: rawVal }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const susResult = computeSusScore(susResponses);
    if (!susResult.valid) {
      const missingItems = susResponses
        .map((val, idx) => (val === null ? idx + 1 : null))
        .filter((n) => n !== null);
      showError(
        `Please answer all 10 System Usability Scale (SUS) items before saving (missing: ${missingItems.join(', ')}).`
      );
      return;
    }

    const numericDims = {};
    for (const dim of RAW_TLX_DIMENSIONS) {
      if (String(tlxValues[dim.key]).trim() === '') {
        showError(`Please enter a value (0–100) for all 6 NASA-TLX dimensions (missing: ${dim.label}).`);
        return;
      }
      numericDims[dim.key] = Number(tlxValues[dim.key]);
    }
    const tlxResult = computeRawTlxScore(numericDims);
    if (!tlxResult.valid) {
      showError('Each NASA-TLX dimension must be a number between 0 and 100.');
      return;
    }

    try {
      setErrorMsg('');
      onComplete({
        status: 'completed',
        sus: { responses: susResponses, totalScore: susResult.totalScore },
        rawTlx: { dimensions: numericDims, meanScore: tlxResult.meanScore },
        comment: comment.trim()
      });
    } catch (err) {
      showError(
        `Could not save questionnaire (${err?.message || 'unexpected error'}). Your responses are still preserved — please retry.`
      );
    }
  };

  return (
    <form className="panel stack-xl" onSubmit={handleSubmit} noValidate>
      <div className="stack-sm">
        <p className="page-eyebrow">Post-Task Questionnaire</p>
        <h2>Usability &amp; Workload Feedback</h2>
        <p className="muted">
          Complete both standardized questionnaires based on the task you just finished. No
          answers are pre-filled.
        </p>
      </div>

      <section className="stack-md" aria-labelledby="sus-heading">
        <h3 id="sus-heading">System Usability Scale (SUS, 1–5)</h3>
        <div className="stack-md">
          {SUS_ITEMS.map((item, index) => (
            <fieldset key={item.id} className="sus-item">
              <legend className="field-label">
                {item.id}. {item.text}
              </legend>
              <div className="likert-row">
                {LIKERT_OPTIONS.map((opt) => (
                  <label key={opt.value} className="likert-option">
                    <input
                      type="radio"
                      name={`sus-${item.id}`}
                      value={opt.value}
                      checked={susResponses[index] === opt.value}
                      onChange={() => handleSusChange(index, opt.value)}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <section className="stack-md" aria-labelledby="tlx-heading">
        <div className="stack-sm">
          <h3 id="tlx-heading">Raw NASA-TLX Workload (0–100)</h3>
          <p className="field-help">
            Enter a score from <code>0</code> to <code>100</code> for each dimension. Note:{' '}
            <strong>Performance</strong> runs from <code>0 = Perfect</code> to{' '}
            <code>100 = Failure</code> so lower scores always indicate lower workload.
          </p>
        </div>

        <div className="grid-two">
          {RAW_TLX_DIMENSIONS.map((dim) => (
            <div key={dim.key} className="field-group">
              <label className="field-label" htmlFor={`tlx-${dim.key}`}>
                {dim.label}
              </label>
              <p className="field-help">{dim.prompt}</p>
              <input
                id={`tlx-${dim.key}`}
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder="0–100"
                className="field-control"
                value={tlxValues[dim.key]}
                onChange={(e) => handleTlxChange(dim.key, e.target.value)}
              />
              <p className="field-help">
                {dim.lowLabel} · {dim.highLabel}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="field-group">
        <label className="field-label" htmlFor="post-task-comment">
          Optional Comment
        </label>
        <textarea
          id="post-task-comment"
          rows={3}
          className="field-control field-textarea"
          placeholder="What helped or hindered you when returning to the task?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      {errorMsg ? (
        <div
          ref={submitErrorRef}
          tabIndex={-1}
          className="notice notice-warning"
          role="alert"
        >
          <div className="notice-title">Cannot save yet</div>
          <div>{errorMsg}</div>
        </div>
      ) : null}

      <div className="form-footer">
        <Button type="submit" variant="primary">
          Save Questionnaire &amp; Session
        </Button>
        {onSkip ? (
          <Button variant="ghost" onClick={onSkip}>
            Save Session Without Questionnaire
          </Button>
        ) : null}
      </div>
    </form>
  );
}

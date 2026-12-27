export function FormField({
  field,
  value,
  error,
  onChange,
  onFocus,
  onBlur,
  inputId,
  anchored = false,
  anchorLabel = 'Updated policy field'
}) {
  const id = inputId || `field-${field.id}`;
  const helpId = field.helpText ? `${id}-help` : null;
  const anchorId = anchored ? `${id}-anchor` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [helpId, anchorId, errorId].filter(Boolean).join(' ') || undefined;

  const handleFieldFocus = () => {
    if (onFocus) onFocus(field.id);
  };

  const handleFieldBlur = () => {
    if (onBlur) onBlur(field.id);
  };

  if (field.type === 'checkbox') {
    return (
      <div className="field-group">
        <label className="checkbox-label" htmlFor={id}>
          <input
            id={id}
            name={field.id}
            type="checkbox"
            checked={Boolean(value)}
            aria-required={field.required ? 'true' : undefined}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange(field.id, e.target.checked)}
            onFocus={handleFieldFocus}
            onBlur={handleFieldBlur}
          />
          <span>
            {field.label}
            {field.required ? <span className="required-mark" aria-hidden="true"> *</span> : null}
          </span>
        </label>
        {field.helpText ? (
          <p id={helpId} className="field-help">
            {field.helpText}
          </p>
        ) : null}
        {error ? (
          <p id={errorId} className="field-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`field-group ${anchored ? 'field-recovery-anchor' : ''}`.trim()}>
      <label className="field-label" htmlFor={id}>
        {field.label}
        {field.required ? <span className="required-mark" aria-hidden="true"> *</span> : null}
        {anchored ? (
          <span id={anchorId} className="anchor-label">
            ({anchorLabel})
          </span>
        ) : null}
      </label>

      {field.type === 'textarea' ? (
        <textarea
          id={id}
          name={field.id}
          className={`field-control field-textarea ${error ? 'field-control-error' : ''}`.trim()}
          rows={3}
          value={value}
          placeholder={field.placeholder || undefined}
          aria-required={field.required ? 'true' : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(field.id, e.target.value)}
          onFocus={handleFieldFocus}
          onBlur={handleFieldBlur}
        />
      ) : field.type === 'select' ? (
        <select
          id={id}
          name={field.id}
          className={`field-control ${error ? 'field-control-error' : ''}`.trim()}
          value={value}
          aria-required={field.required ? 'true' : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(field.id, e.target.value)}
          onFocus={handleFieldFocus}
          onBlur={handleFieldBlur}
        >
          <option value="">Select an option…</option>
          {(field.options || []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={field.id}
          type={field.type}
          className={`field-control ${error ? 'field-control-error' : ''}`.trim()}
          value={value}
          min={field.min}
          max={field.max}
          step={field.step}
          placeholder={field.placeholder || undefined}
          aria-required={field.required ? 'true' : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(field.id, e.target.value)}
          onFocus={handleFieldFocus}
          onBlur={handleFieldBlur}
        />
      )}

      {field.helpText ? (
        <p id={helpId} className="field-help">
          {field.helpText}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function StatusTag({ label, tone = 'neutral' }) {
  const toneClass =
    tone === 'ready'
      ? 'status-tag-ready'
      : tone === 'planned'
        ? 'status-tag-planned'
        : '';
  return <span className={`status-tag ${toneClass}`.trim()}>{label}</span>;
}

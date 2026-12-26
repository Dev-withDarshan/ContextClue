export function NoticeBanner({ title, tone = 'info', children }) {
  const role = tone === 'warning' ? 'status' : 'note';
  const toneClass = tone === 'warning' ? 'notice-warning' : '';
  return (
    <div className={`notice ${toneClass}`.trim()} role={role}>
      {title ? <div className="notice-title">{title}</div> : null}
      <div>{children}</div>
    </div>
  );
}

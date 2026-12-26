const NAV_ITEMS = [
  { path: '/', label: 'Overview' },
  { path: '/run', label: 'Run Task' },
  { path: '/lab', label: 'Evaluation Lab' },
  { path: '/methodology', label: 'Methodology' }
];

export function AppShell({ currentPath, onNavigate, children }) {
  const handleNavClick = (event, path) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a
            href="#/"
            className="brand-link"
            onClick={(e) => handleNavClick(e, '/')}
          >
            <span className="brand-mark" aria-hidden="true">C</span>
            <span>ContextClue</span>
            <span className="brand-sub">HCI Research Prototype</span>
          </a>

          <nav aria-label="Primary navigation">
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => {
                const isActive = currentPath === item.path;
                return (
                  <li key={item.path}>
                    <a
                      href={`#${item.path}`}
                      className="nav-link"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => handleNavClick(e, item.path)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="main-content" tabIndex={-1}>
        <div className="container stack-xl">{children}</div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>ContextClue · BITE311L Human-Computer Interaction</span>
          <span>Foundation shell (Milestone 2) · Local-only storage · No fabricated data</span>
        </div>
      </footer>
    </div>
  );
}

import { lazy, Suspense, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { RunTaskPage } from './pages/RunTaskPage.jsx';
import { MethodologyPage } from './pages/MethodologyPage.jsx';
import { VivaDemoPage } from './pages/VivaDemoPage.jsx';

// M5-001: Lazy-load Evaluation Lab (and Recharts) so initial task workspace bundle stays lean
const LabPage = lazy(() => import('./pages/LabPage.jsx').then((m) => ({ default: m.LabPage })));

const VALID_PATHS = new Set(['/', '/run', '/lab', '/methodology', '/viva']);

function readHashPath() {
  const raw = window.location.hash.replace(/^#/, '');
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  return VALID_PATHS.has(normalized) ? normalized : '/';
}

export function App() {
  const [currentPath, setCurrentPath] = useState(readHashPath);
  const [quickDemoMode, setQuickDemoMode] = useState(null);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPath(readHashPath());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (path, options = {}) => {
    const target = VALID_PATHS.has(path) ? path : '/';
    if (options.demoMode) {
      setQuickDemoMode(options.demoMode);
    } else if (target !== '/run') {
      setQuickDemoMode(null);
    }
    if (window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    }
    setCurrentPath(target);
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.focus({ preventScroll: false });
    }
  };

  let page;
  switch (currentPath) {
    case '/run':
      page = <RunTaskPage initialDemoMode={quickDemoMode} onClearDemo={() => setQuickDemoMode(null)} />;
      break;
    case '/lab':
      page = (
        <Suspense
          fallback={
            <div className="panel" role="status" aria-live="polite">
              Loading Evaluation Lab…
            </div>
          }
        >
          <LabPage onNavigate={navigate} />
        </Suspense>
      );
      break;
    case '/methodology':
      page = <MethodologyPage />;
      break;
    case '/viva':
      page = <VivaDemoPage onNavigate={navigate} />;
      break;
    default:
      page = <HomePage onNavigate={navigate} />;
  }

  return (
    <AppShell currentPath={currentPath} onNavigate={navigate}>
      {page}
    </AppShell>
  );
}

export default App;

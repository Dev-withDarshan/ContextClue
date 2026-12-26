import { useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { RunTaskPage } from './pages/RunTaskPage.jsx';
import { LabPage } from './pages/LabPage.jsx';
import { MethodologyPage } from './pages/MethodologyPage.jsx';

const VALID_PATHS = new Set(['/', '/run', '/lab', '/methodology']);

function readHashPath() {
  const raw = window.location.hash.replace(/^#/, '');
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  return VALID_PATHS.has(normalized) ? normalized : '/';
}

export function App() {
  const [currentPath, setCurrentPath] = useState(readHashPath);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPath(readHashPath());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (path) => {
    const target = VALID_PATHS.has(path) ? path : '/';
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
      page = <RunTaskPage />;
      break;
    case '/lab':
      page = <LabPage onNavigate={navigate} />;
      break;
    case '/methodology':
      page = <MethodologyPage />;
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

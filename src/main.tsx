import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { isCouplePortalPath } from './couple/coupleAuth';

const CouplePortalApp = lazy(() =>
  import('./couple/CouplePortalApp').then((m) => ({
    default: m.CouplePortalApp,
  })),
);

if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  window.location.replace(
    `${window.location.protocol}//localhost${window.location.port ? `:${window.location.port}` : ''}${window.location.pathname}${window.location.search}${window.location.hash}`
  );
}

if (
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
    });
  });
}

const isCoupleRoute = isCouplePortalPath();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isCoupleRoute ? (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#09090b] text-xs font-medium text-zinc-400">
            Loading Our Private IAS Desk…
          </div>
        }
      >
        <CouplePortalApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);

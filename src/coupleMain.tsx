import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { CouplePortalApp } from './couple/CouplePortalApp';

if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  window.location.replace(
    `${window.location.protocol}//localhost${window.location.port ? `:${window.location.port}` : ''}${window.location.pathname}${window.location.search}${window.location.hash}`,
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CouplePortalApp />
  </StrictMode>,
);

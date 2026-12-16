import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { Providers } from './app/Providers';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { router } from './routes';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('В index.html нет элемента #root');

createRoot(rootElement).render(
  <StrictMode>
    <Providers>
      {}
      <AppErrorBoundary>
        <RouterProvider router={router} />
      </AppErrorBoundary>
    </Providers>
  </StrictMode>,
);

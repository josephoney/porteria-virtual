import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { applyTheme, getInitialTheme } from './lib/theme';
import { queryClient } from './lib/query-client';
import './styles/theme.css';
import './index.css';

applyTheme(getInitialTheme());

// Resto del selector de paletas temporal: ya nadie lee la clave.
localStorage.removeItem('porteria-palette');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);

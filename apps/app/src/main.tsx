import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BlurProvider } from '@/components/blur.provider';
import { ThemeProvider } from '@/components/theme.provider';
import { App } from './App';
import { QueryProvider } from './providers/query.provider';

import './styles.css';

const container = document.getElementById('root');

if (!container) throw new Error('Missing root element');

const root = createRoot(container);

root.render(
  <StrictMode>
    <ThemeProvider>
      <BlurProvider>
        <QueryProvider>
          <App />
        </QueryProvider>
      </BlurProvider>
    </ThemeProvider>
  </StrictMode>,
);

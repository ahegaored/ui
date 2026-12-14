import { type ReactNode, useEffect } from 'react';

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const savedTheme = localStorage.getItem('app-theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

    function applyTheme() {
      const theme =
        savedTheme === 'light' || savedTheme === 'dark'
          ? savedTheme
          : systemTheme.matches
            ? 'dark'
            : 'light';
      const root = document.documentElement;
      root.classList.remove('light', 'dark');
      root.classList.add(theme);
    }

    applyTheme();
    systemTheme.addEventListener('change', applyTheme);
    return () => systemTheme.removeEventListener('change', applyTheme);
  }, []);

  return children;
}

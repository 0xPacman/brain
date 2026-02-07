import { useCallback, useEffect, useState } from 'react';

const getSystemTheme = () => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const useTheme = (preference = 'system') => {
  const [themePref, setThemePref] = useState(preference);
  const [resolved, setResolved] = useState(() => {
    if (preference === 'system') return getSystemTheme();
    return preference;
  });

  useEffect(() => {
    if (themePref === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e) => setResolved(e.matches ? 'dark' : 'light');
      setResolved(mql.matches ? 'dark' : 'light');
      mql.addEventListener('change', handler);
      return () => mql.removeEventListener('change', handler);
    }
    setResolved(themePref);
  }, [themePref]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
    document.documentElement.setAttribute('data-theme', resolved);
  }, [resolved]);

  const setTheme = useCallback((t) => setThemePref(t), []);

  return { theme: resolved, themePref, setTheme };
};

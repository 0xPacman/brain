import { useCallback, useState } from 'react';
import { initialStore, STORAGE_KEY } from '../data/constants';
import { isQuotaExceeded } from '../utils/helpers';

export const useBrainfulStore = () => {
  const [store, setStore] = useState(() => {
    if (typeof window === 'undefined') return initialStore;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return initialStore;
      const parsed = JSON.parse(saved);
      return {
        ...initialStore,
        ...parsed,
        preferences: { ...initialStore.preferences, ...parsed.preferences },
        stats: { ...initialStore.stats, ...parsed.stats },
      };
    } catch {
      return initialStore;
    }
  });

  const [toastMessage, setToastMessage] = useState(null);

  const updateStore = useCallback((patch) => {
    setStore((previous) => {
      const nextState = typeof patch === 'function' ? patch(previous) : { ...previous, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch (error) {
        if (isQuotaExceeded(error)) {
          setToastMessage('Storage is full. Delete a journal or drawing to free space.');
        }
      }
      return nextState;
    });
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brainful-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [store]);

  const importData = useCallback((jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      const merged = {
        ...initialStore,
        ...parsed,
        preferences: { ...initialStore.preferences, ...parsed.preferences },
        stats: { ...initialStore.stats, ...parsed.stats },
      };
      updateStore(merged);
      setToastMessage('Data imported successfully!');
      return true;
    } catch {
      setToastMessage('Failed to import data. Check file format.');
      return false;
    }
  }, [updateStore]);

  const clearAllData = useCallback(() => {
    updateStore(initialStore);
    setToastMessage('All data cleared.');
  }, [updateStore]);

  return { store, updateStore, toastMessage, dismissToast, exportData, importData, clearAllData };
};

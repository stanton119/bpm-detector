import { useState, useCallback } from 'react';

export interface BPMEntry {
  time: number;
  bpm: number;
}

export const useBPMHistory = () => {
  const [history, setHistory] = useState<BPMEntry[]>([]);
  
  const addEntry = useCallback((bpm: number) => {
    const now = Date.now();
    setHistory(prev => [...prev, { time: now, bpm }]);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addEntry, clearHistory };
};

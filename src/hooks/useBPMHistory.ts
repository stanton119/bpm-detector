import { useState, useCallback } from 'react';

export interface BPMEntry {
  time: number;
  bpm: number;
}

export const useBPMHistory = (maxMinutes: number = 5) => {
  const [history, setHistory] = useState<BPMEntry[]>([]);
  
  const addEntry = useCallback((bpm: number) => {
    setHistory(prev => {
      const now = Date.now();
      return [...prev, { time: now, bpm }];
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addEntry, clearHistory };
};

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
      const newHistory = [...prev, { time: now, bpm }];
      
      // Filter out entries older than maxMinutes
      const cutoff = now - maxMinutes * 60 * 1000;
      return newHistory.filter(e => e.time >= cutoff);
    });
  }, [maxMinutes]);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addEntry, clearHistory };
};

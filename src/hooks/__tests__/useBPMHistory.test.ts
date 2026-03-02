import { renderHook, act } from '@testing-library/react';
import { useBPMHistory } from '../useBPMHistory';
import { vi, test, expect, describe, beforeEach, afterEach } from 'vitest';

describe('useBPMHistory', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('should retain history beyond maxMinutes', () => {
    const { result } = renderHook(() => useBPMHistory(1)); // 1 minute limit in original hook
    
    const startTime = Date.now();
    act(() => {
      result.current.addEntry(120);
    });

    // Advance time by 2 minutes (120,000 ms)
    vi.setSystemTime(startTime + 2 * 60 * 1000);

    act(() => {
      result.current.addEntry(125);
    });

    // If it's working correctly (retaining everything), we should have 2 entries
    // If it's trimming (old behavior), we'd only have 1 entry (the 125 BPM one)
    expect(result.current.history.length).toBe(2);
  });
});

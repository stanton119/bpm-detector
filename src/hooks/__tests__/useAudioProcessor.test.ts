import { renderHook, act } from '@testing-library/react';
import { useAudioProcessor } from '../useAudioProcessor';
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('useAudioProcessor', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: vi.fn() }],
        }),
      },
    });

    vi.stubGlobal('AudioContext', vi.fn().mockImplementation(function() {
      return {
        createMediaStreamSource: vi.fn().mockReturnValue({
          connect: vi.fn(),
        }),
        createScriptProcessor: vi.fn().mockReturnValue({
          connect: vi.fn(),
        }),
        destination: {},
        sampleRate: 44100,
        close: vi.fn(),
      };
    }));

    vi.stubGlobal('Worker', vi.fn().mockImplementation(function() {
      return {
        postMessage: vi.fn(),
        onmessage: null,
        terminate: vi.fn(),
      };
    }));
  });

  it('should initialize and start audio context', async () => {
    const { result } = renderHook(() => useAudioProcessor());
    
    await act(async () => {
      await result.current.start();
    });

    expect(result.current.isActive).toBe(true);
  });
});

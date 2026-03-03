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
        state: 'running',
        resume: vi.fn().mockResolvedValue(undefined),
        currentTime: 0,
        createMediaStreamSource: vi.fn().mockReturnValue({
          connect: vi.fn(),
        }),
        createGain: vi.fn().mockReturnValue({
          gain: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
        }),
        createBiquadFilter: vi.fn().mockReturnValue({
          type: 'lowpass',
          frequency: { setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
          Q: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
        }),
        createScriptProcessor: vi.fn().mockReturnValue({
          connect: vi.fn(),
          onaudioprocess: null,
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

  it('should allow switching detection methods', async () => {
    const { result } = renderHook(() => useAudioProcessor());
    
    await act(async () => {
      await result.current.start();
    });

    expect(result.current.detectionMethod).toBe('peak');

    await act(async () => {
      result.current.setDetectionMethod('autocorrelation');
    });

    expect(result.current.detectionMethod).toBe('autocorrelation');
  });
});

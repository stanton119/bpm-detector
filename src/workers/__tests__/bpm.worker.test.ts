import { describe, it, expect } from 'vitest';

// Simulating the function to be exported from the worker
// Since the worker is a self-executing script, we can export the detect function for testing.
import { detectBPM } from '../bpm.worker';

describe('BPM Detection Algorithm', () => {
  it('detects 120 BPM from a simple pulse', () => {
    const sampleRate = 44100;
    const buffer = new Float32Array(sampleRate).fill(0);
    // Pulse every 0.5s (22050 samples)
    buffer[0] = 1;
    buffer[22050] = 1;
    const bpm = detectBPM(buffer, sampleRate);
    expect(bpm).toBeCloseTo(120, 0);
  });

  it('detects 60 BPM from a slow pulse', () => {
    const sampleRate = 44100;
    const buffer = new Float32Array(sampleRate * 2).fill(0);
    // Pulse every 1.0s (44100 samples)
    buffer[0] = 1;
    buffer[44100] = 1;
    const bpm = detectBPM(buffer, sampleRate);
    expect(bpm).toBeCloseTo(60, 0);
  });
});

import { describe, it, expect } from 'vitest';
import { detectBPM, detectBPMAutocorrelation } from '../bpm.worker';

describe('BPM Detection Algorithm', () => {
  describe('Peak Detection (Legacy)', () => {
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

  describe('Autocorrelation Detection (New)', () => {
    it('detects 120 BPM from a complex pulse pattern', () => {
      const sampleRate = 44100;
      // We need at least 4 seconds of buffer for autocorrelation to work well
      const duration = 4.1; // seconds
      const buffer = new Float32Array(Math.floor(sampleRate * duration)).fill(0);
      
      // Pulse every 0.5s (120 BPM)
      // We use a short "burst" of noise to simulate a real transient
      for (let t = 0; t < duration; t += 0.5) {
        const start = Math.floor(t * sampleRate);
        for (let i = 0; i < 1000; i++) {
          if (start + i < buffer.length) {
            buffer[start + i] = 1;
          }
        }
      }
      
      const bpm = detectBPMAutocorrelation(buffer, sampleRate);
      // Autocorrelation should find 120 BPM
      expect(bpm).toBeCloseTo(120, 0);
    });

    it('detects 80 BPM from a complex pulse pattern', () => {
      const sampleRate = 44100;
      const duration = 4.5;
      const buffer = new Float32Array(Math.floor(sampleRate * duration)).fill(0);
      
      // Pulse every 0.75s (80 BPM)
      for (let t = 0; t < duration; t += 0.75) {
        const start = Math.floor(t * sampleRate);
        for (let i = 0; i < 1000; i++) {
          if (start + i < buffer.length) {
            buffer[start + i] = 1;
          }
        }
      }
      
      const bpm = detectBPMAutocorrelation(buffer, sampleRate);
      expect(bpm).toBeCloseTo(80, 0);
    });
  });
});

import { describe, it, expect } from 'vitest';
import { detectBPM, detectBPMAutocorrelation, getMedian } from '../bpm.worker';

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

    it('uses parabolic interpolation for precision (not just discrete samples)', () => {
      const sampleRate = 44100;
      const duration = 4.5;
      const buffer = new Float32Array(Math.floor(sampleRate * duration)).fill(0);
      
      // Target a BPM that falls between discrete lags
      // Lags are based on 441Hz downsampled rate (44100 / 100)
      // Lag for 120 BPM = 441 / 2 = 220.5 (Wait, 60 / 120 = 0.5s, 0.5 * 441 = 220.5)
      // Lag 220 = (60 * 441) / 220 = 120.27
      // Lag 221 = (60 * 441) / 221 = 119.72
      // We'll use 120 BPM which is 220.5 lag
      for (let t = 0; t < duration; t += 0.5) {
        const start = Math.floor(t * sampleRate);
        for (let i = 0; i < 1000; i++) {
          if (start + i < buffer.length) {
            buffer[start + i] = 1;
          }
        }
      }
      
      const bpm = detectBPMAutocorrelation(buffer, sampleRate);
      // Without parabolic interpolation, it would likely be 120.27 or 119.72
      // With it, it should be very close to 120.0
      expect(bpm).toBeCloseTo(120, 1);
    });

    it('rejects outliers using median filter', () => {
      const history = [120, 120.1, 120.2, 180, 119.9, 119.8, 120.3];
      const median = getMedian(history);
      // The sorted history: [119.8, 119.9, 120, 120.1, 120.2, 120.3, 180]
      // Median is the 4th element (index 3): 120.1
      expect(median).toBeCloseTo(120.1, 1);
      expect(median).toBeLessThan(130);
    });
  });
});

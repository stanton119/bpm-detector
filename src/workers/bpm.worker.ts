// src/workers/bpm.worker.ts

export const detectBPM = (buffer: Float32Array, sampleRate: number): number => {
  const peaks = [];
  const threshold = 0.05;
  const minInterval = sampleRate * (60 / 220); // Max 220 BPM
  
  let lastPeakIndex = -minInterval - 1;

  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i] > threshold && (i - lastPeakIndex) > minInterval) {
      peaks.push(i);
      lastPeakIndex = i;
    }
  }

  if (peaks.length < 2) return 0;

  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  // Median interval for stability
  intervals.sort((a, b) => a - b);
  const medianInterval = intervals[Math.floor(intervals.length / 2)];
  
  return (60 * sampleRate) / medianInterval;
};

let peaks: number[] = [];
let sampleOffset = 0;
const HISTORY_DURATION = 10; // seconds

self.onmessage = (e) => {
  const { buffer, sampleRate } = e.data;
  const threshold = 0.05;
  const minInterval = sampleRate * (60 / 220); // Max 220 BPM
  
  let lastPeakIndex = peaks.length > 0 ? peaks[peaks.length - 1] : -minInterval - 1;

  for (let i = 0; i < buffer.length; i++) {
    const globalIndex = i + sampleOffset;
    if (buffer[i] > threshold && (globalIndex - lastPeakIndex) > minInterval) {
      peaks.push(globalIndex);
      lastPeakIndex = globalIndex;
    }
  }

  sampleOffset += buffer.length;

  // Cleanup old peaks
  const cutoff = sampleOffset - HISTORY_DURATION * sampleRate;
  peaks = peaks.filter(p => p > cutoff);

  if (peaks.length < 2) return;

  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  // Median interval for stability
  intervals.sort((a, b) => a - b);
  const medianInterval = intervals[Math.floor(intervals.length / 2)];
  
  const bpm = (60 * sampleRate) / medianInterval;
  if (bpm > 0) {
    self.postMessage({ bpm });
  }
};

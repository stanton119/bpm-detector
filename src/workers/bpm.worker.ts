// src/workers/bpm.worker.ts
import type { WorkerInput } from '../types/bpm';

// --- Peak Detection State ---
let peaks: number[] = [];
let sampleOffset = 0;
const PEAK_HISTORY_DURATION = 10; // seconds
const PEAK_THRESHOLD = 0.05;

// --- Autocorrelation State ---
const ENVELOPE_DOWNSAMPLE_FACTOR = 100;
let envelopeHistoryDuration = 4; // seconds (Dynamic)
let envelopeHistory: Float32Array = new Float32Array(0);
let envelopeOffset = 0;
let lastEnvelopeValue = 0;
const ENVELOPE_SMOOTHING = 0.95; // Smoothing factor (α) for LPF

// --- Stability State ---
const MEDIAN_WINDOW_SIZE = 7;
let recentBPMs: number[] = [];

// Harmonic Weighting Constants
const TARGET_BPM = 110;
const SIGMA_BPM = 50; // Controls the width of the Gaussian bias

let isXRayEnabled = false;

let currentMethod: 'peak' | 'autocorrelation' = 'peak';

/**
 * Legacy Peak Detection Algorithm
 */
const processPeakDetection = (buffer: Float32Array, sampleRate: number) => {
  const minInterval = sampleRate * (60 / 220); // Max 220 BPM
  let lastPeakIndex = peaks.length > 0 ? peaks[peaks.length - 1] : -minInterval - 1;

  for (let i = 0; i < buffer.length; i++) {
    const globalIndex = i + sampleOffset;
    if (buffer[i] > PEAK_THRESHOLD && (globalIndex - lastPeakIndex) > minInterval) {
      peaks.push(globalIndex);
      lastPeakIndex = globalIndex;
    }
  }

  sampleOffset += buffer.length;

  // Cleanup old peaks
  const cutoff = sampleOffset - PEAK_HISTORY_DURATION * sampleRate;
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

/**
 * Autocorrelation Detection Algorithm
 */
const processAutocorrelation = (buffer: Float32Array, sampleRate: number) => {
  const downsampledRate = sampleRate / ENVELOPE_DOWNSAMPLE_FACTOR;
  const historySize = Math.floor(envelopeHistoryDuration * downsampledRate);
  
  if (envelopeHistory.length !== historySize) {
    envelopeHistory = new Float32Array(historySize);
    envelopeOffset = 0;
  }

  // 1. Preprocess: Rectification & Smoothing (Energy Envelope)
  for (let i = 0; i < buffer.length; i++) {
    const energy = buffer[i] * buffer[i];
    lastEnvelopeValue = ENVELOPE_SMOOTHING * lastEnvelopeValue + (1 - ENVELOPE_SMOOTHING) * energy;
    
    // 2. Downsample & store in circular buffer
    if ((sampleOffset + i) % ENVELOPE_DOWNSAMPLE_FACTOR === 0) {
      envelopeHistory[envelopeOffset] = lastEnvelopeValue;
      envelopeOffset = (envelopeOffset + 1) % historySize;
    }
  }

  sampleOffset += buffer.length;

  // 3. Autocorrelation (ACF)
  // Calculate R(τ) for lags τ corresponding to 60-220 BPM
  const minBPM = 60;
  const maxBPM = 220;
  const minLag = Math.floor(downsampledRate * (60 / maxBPM));
  const maxLag = Math.floor(downsampledRate * (60 / minBPM));

  const correlations = new Float32Array(maxLag + 1);
  const targetLag = downsampledRate * (60 / TARGET_BPM);

  // Mean Subtraction (DC Removal)
  let sum = 0;
  for (let i = 0; i < historySize; i++) {
    sum += envelopeHistory[i];
  }
  const mean = sum / historySize;

  // Pre-center the envelope for sharper peaks
  const centeredEnvelope = new Float32Array(historySize);
  for (let i = 0; i < historySize; i++) {
    centeredEnvelope[i] = envelopeHistory[i] - mean;
  }

  for (let lag = minLag; lag <= maxLag; lag++) {
    let correlation = 0;
    const windowSize = Math.floor(historySize / 2);
    
    for (let j = 0; j < windowSize; j++) {
      const idx1 = (envelopeOffset - 1 - j + historySize) % historySize;
      const idx2 = (envelopeOffset - 1 - j - lag + historySize) % historySize;
      correlation += centeredEnvelope[idx1] * centeredEnvelope[idx2];
    }
    
    // Normalize by window size for unbiased comparison
    const normalizedCorrelation = correlation / windowSize;
    
    // Apply harmonic weighting (Gentle 10% bias toward TARGET_BPM)
    const weight = Math.exp(-0.5 * Math.pow((lag - targetLag) / 100, 2));
    correlations[lag] = normalizedCorrelation * (0.9 + 0.1 * weight);
  }

  // Find the best lag (highest correlation)
  let bestLag = -1;
  let maxCorrelation = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (correlations[lag] > maxCorrelation) {
      maxCorrelation = correlations[lag];
      bestLag = lag;
    }
  }

  // Refine: if there is a strong peak at half the bestLag (double the BPM), prefer it
  // This helps with octave errors where the sub-harmonic is stronger
  if (bestLag > 0) {
    const halfLag = Math.round(bestLag / 2);
    if (halfLag >= minLag && correlations[halfLag] > maxCorrelation * 0.8) {
      bestLag = halfLag;
    }
  }

  let finalBPM = 0;
  if (bestLag > minLag && bestLag < maxLag) {
    const alpha = correlations[bestLag - 1];
    const beta = correlations[bestLag];
    const gamma = correlations[bestLag + 1];
    const p = 0.5 * (alpha - gamma) / (alpha - 2 * beta + gamma);
    const refinedLag = bestLag + p;
    finalBPM = (60 * downsampledRate) / refinedLag;
  } else if (bestLag > 0) {
    finalBPM = (60 * downsampledRate) / bestLag;
  }

  return { 
    bpm: finalBPM, 
    acfData: isXRayEnabled ? correlations.slice(minLag, maxLag + 1) : undefined,
    bestLag,
    minLag,
    maxLag
  };
};

export const getMedian = (arr: number[]) => {
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

// Handle messages from the main thread
self.onmessage = (e: MessageEvent<WorkerInput>) => {
  const data = e.data;

  if (data.type === 'SET_WINDOW_SIZE') {
    envelopeHistoryDuration = data.size;
    envelopeHistory = new Float32Array(0); // Clear to realloc in next process call
    recentBPMs = [];
    return;
  }

  if (data.type === 'SET_XRAY') {
    isXRayEnabled = data.enabled;
    return;
  }

  if (data.type === 'SET_METHOD') {
    currentMethod = data.method;
    // Reset states on method change to avoid cross-pollution
    recentBPMs = [];
    if (currentMethod === 'peak') {
      peaks = [];
      sampleOffset = 0;
    } else {
      envelopeOffset = 0;
      sampleOffset = 0;
    }
    return;
  }

  if (data.type === 'AUDIO_DATA') {
    const { buffer, sampleRate } = data;
    if (currentMethod === 'peak') {
      processPeakDetection(buffer, sampleRate);
    } else {
      const result = processAutocorrelation(buffer, sampleRate);
      const { bpm, acfData, bestLag, minLag, maxLag } = result;
      if (bpm > 0) {
        recentBPMs.push(bpm);
        if (recentBPMs.length > MEDIAN_WINDOW_SIZE) {
          recentBPMs.shift();
        }
        const stableBPM = getMedian(recentBPMs);
        self.postMessage({ 
          bpm: stableBPM,
          acfData,
          bestLag,
          minLag,
          maxLag
        });
      }
    }
  }
};

/**
 * Functional wrapper for testing autocorrelation
 */
export const detectBPMAutocorrelation = (buffer: Float32Array, sampleRate: number): { bpm: number } => {
  // Reset state for clean test
  envelopeHistory = new Float32Array(0);
  envelopeOffset = 0;
  sampleOffset = 0;
  lastEnvelopeValue = 0;
  recentBPMs = [];
  const result = processAutocorrelation(buffer, sampleRate);
  return { bpm: result.bpm };
};

// Keep the old export for existing tests (modified to fit new structure)
export const detectBPM = (buffer: Float32Array, sampleRate: number): number => {
  // Simple functional wrapper for testing the logic
  // Since we're refactoring to a stateful worker, this export is mostly for legacy tests
  // We should add proper stateful tests or update the tests.
  // For now, let's keep it simple to avoid breaking existing tests immediately.
  const threshold = 0.05;
  const minInterval = sampleRate * (60 / 220); // Max 220 BPM
  const p: number[] = [];
  let lastPeakIndex = -minInterval - 1;

  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i] > threshold && (i - lastPeakIndex) > minInterval) {
      p.push(i);
      lastPeakIndex = i;
    }
  }

  if (p.length < 2) return 0;
  const intervals = [];
  for (let i = 1; i < p.length; i++) {
    intervals.push(p[i] - p[i - 1]);
  }
  intervals.sort((a, b) => a - b);
  const medianInterval = intervals[Math.floor(intervals.length / 2)];
  return (60 * sampleRate) / medianInterval;
};

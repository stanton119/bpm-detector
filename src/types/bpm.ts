// src/types/bpm.ts

export const BPM_TYPES = true;

export type WorkerInput = 
  | { type: 'AUDIO_DATA'; buffer: Float32Array; sampleRate: number }
  | { type: 'SET_METHOD'; method: 'peak' | 'autocorrelation' }
  | { type: 'SET_WINDOW_SIZE'; size: number }
  | { type: 'SET_XRAY'; enabled: boolean };

export type WorkerOutput = { 
  bpm: number;
  acfData?: Float32Array;
  bestLag?: number;
  minLag?: number;
  maxLag?: number;
};

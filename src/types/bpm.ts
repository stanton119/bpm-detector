// src/types/bpm.ts

export type DetectionMethod = 'peak' | 'autocorrelation';

export type WorkerInput = 
  | { type: 'AUDIO_DATA'; buffer: Float32Array; sampleRate: number }
  | { type: 'SET_METHOD'; method: DetectionMethod };

export type WorkerOutput = { bpm: number };

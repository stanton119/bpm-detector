// src/workers/bpm.worker.ts
self.onmessage = (e) => {
  // To be implemented in Task 3
  const { buffer, sampleRate } = e.data;
  console.log('Worker received buffer:', buffer.length, 'at', sampleRate);
};
export {};

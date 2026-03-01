import { useState, useCallback, useRef } from 'react';

export const useAudioProcessor = () => {
  const [isActive, setIsActive] = useState(false);
  const [currentBPM, setCurrentBPM] = useState(0);
  const workerRef = useRef<Worker | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      
      // Load worker from a URL that Vite will resolve
      workerRef.current = new Worker(new URL('../workers/bpm.worker.ts', import.meta.url), {
        type: 'module'
      });
      
      workerRef.current.onmessage = (e) => {
        if (e.data.bpm) {
          setCurrentBPM(e.data.bpm);
        }
      };

      // Create a ScriptProcessorNode (deprecated, but useful for simple tasks. Consider AudioWorklet for later)
      const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      source.connect(processor);
      processor.connect(audioContextRef.current.destination);

      processor.onaudioprocess = (e) => {
        const inputBuffer = e.inputBuffer.getChannelData(0);
        // Copy data to send to worker to avoid mutation
        const bufferCopy = new Float32Array(inputBuffer);
        workerRef.current?.postMessage({
          buffer: bufferCopy,
          sampleRate: audioContextRef.current?.sampleRate
        });
      };

      setIsActive(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      setIsActive(false);
    }
  }, []);

  const stop = useCallback(() => {
    audioContextRef.current?.close();
    workerRef.current?.terminate();
    setIsActive(false);
    setCurrentBPM(0);
  }, []);

  return { isActive, start, stop, currentBPM };
};

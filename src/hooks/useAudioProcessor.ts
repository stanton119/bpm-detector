import { useState, useCallback, useRef } from 'react';

export const useAudioProcessor = () => {
  const [isActive, setIsActive] = useState(false);
  const [currentBPM, setCurrentBPM] = useState(0);
  const [volume, setVolume] = useState(0);
  const workerRef = useRef<Worker | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const start = useCallback(async () => {
    try {
      console.log('Starting audio processor...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new AudioContext();
      
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const source = audioContextRef.current.createMediaStreamSource(stream);
      
      // Boost the signal
      const gainNode = audioContextRef.current.createGain();
      gainNode.gain.setValueAtTime(3.0, audioContextRef.current.currentTime);

      // Add a Low-Pass Filter to help isolate the kick drum/bass
      const lowpass = audioContextRef.current.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(150, audioContextRef.current.currentTime);
      lowpass.Q.setValueAtTime(1, audioContextRef.current.currentTime);

      console.log('Initializing worker...');
      workerRef.current = new Worker(new URL('../workers/bpm.worker.ts', import.meta.url), {
        type: 'module'
      });
      
      workerRef.current.onmessage = (e) => {
        if (e.data.bpm) {
          setCurrentBPM(e.data.bpm);
        }
      };

      const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      // Chain: Source -> Gain -> Lowpass -> Processor
      source.connect(gainNode);
      gainNode.connect(lowpass);
      lowpass.connect(processor);
      processor.connect(audioContextRef.current.destination);

      processor.onaudioprocess = (e) => {
        const inputBuffer = e.inputBuffer.getChannelData(0);
        
        // Calculate volume (RMS)
        let sum = 0;
        for (let i = 0; i < inputBuffer.length; i++) {
          sum += inputBuffer[i] * inputBuffer[i];
        }
        const rms = Math.sqrt(sum / inputBuffer.length);
        
        // Convert to a 0-1 range that is more sensitive to low volumes
        // Using a simple logarithmic approximation
        const db = 20 * Math.log10(rms + 1e-6); // offset to avoid log(0)
        const normalized = Math.max(0, (db + 60) / 60); // -60dB to 0dB range
        setVolume(normalized);

        const bufferCopy = new Float32Array(inputBuffer);
        
        if (workerRef.current) {
          workerRef.current.postMessage({
            buffer: bufferCopy,
            sampleRate: audioContextRef.current?.sampleRate
          });
        }
      };

      setIsActive(true);
      console.log('Audio processor active');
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
    setVolume(0);
  }, []);

  return { isActive, start, stop, currentBPM, volume };
};

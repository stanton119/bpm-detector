import { useState, useCallback, useRef, useEffect } from 'react';

export type DetectionMethod = 'peak' | 'autocorrelation';

export const useAudioProcessor = () => {
  const [isActive, setIsActive] = useState(false);
  const [currentBPM, setCurrentBPM] = useState(0);
  const [volume, setVolume] = useState(0);
  const [detectionMethod, setDetectionMethod] = useState<DetectionMethod>('peak');
  const [windowSize, setWindowSize] = useState(4.0);
  const [isXRayMode, setIsXRayMode] = useState(false);
  const [acfData, setAcfData] = useState<{ data: Float32Array, bestLag: number, minLag: number, maxLag: number } | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lowpassRef = useRef<BiquadFilterNode | null>(null);

  // Update worker method when it changes
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'SET_METHOD',
        method: detectionMethod
      });
    }

    // Adjust filter frequency based on method
    if (lowpassRef.current && audioContextRef.current) {
      const freq = detectionMethod === 'peak' ? 150 : 2000; // Higher for guitar transients
      lowpassRef.current.frequency.setTargetAtTime(freq, audioContextRef.current.currentTime, 0.1);
    }
  }, [detectionMethod]);

  // Update worker window size when it changes
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'SET_WINDOW_SIZE',
        size: windowSize
      });
    }
  }, [windowSize]);

  // Update worker X-Ray mode when it changes
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'SET_XRAY',
        enabled: isXRayMode
      });
    }
  }, [isXRayMode]);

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
      lowpass.frequency.setValueAtTime(detectionMethod === 'peak' ? 150 : 2000, audioContextRef.current.currentTime);
      lowpass.Q.setValueAtTime(1, audioContextRef.current.currentTime);
      lowpassRef.current = lowpass;

      console.log('Initializing worker...');
      workerRef.current = new Worker(new URL('../workers/bpm.worker.ts', import.meta.url), {
        type: 'module'
      });

      // Set initial method
      workerRef.current.postMessage({
        type: 'SET_METHOD',
        method: detectionMethod
      });

      // Set initial window size
      workerRef.current.postMessage({
        type: 'SET_WINDOW_SIZE',
        size: windowSize
      });

      // Set initial X-Ray mode
      workerRef.current.postMessage({
        type: 'SET_XRAY',
        enabled: isXRayMode
      });
      
      workerRef.current.onmessage = (e) => {
        if (e.data.bpm) {
          setCurrentBPM(e.data.bpm);
        }
        if (e.data.acfData) {
          setAcfData({
            data: e.data.acfData,
            bestLag: e.data.bestLag,
            minLag: e.data.minLag,
            maxLag: e.data.maxLag
          });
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
        const db = 20 * Math.log10(rms + 1e-6);
        const normalized = Math.max(0, (db + 60) / 60);
        setVolume(normalized);

        const bufferCopy = new Float32Array(inputBuffer);
        
        if (workerRef.current) {
          workerRef.current.postMessage({
            type: 'AUDIO_DATA',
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
  }, [detectionMethod]);

  const stop = useCallback(() => {
    audioContextRef.current?.close();
    workerRef.current?.terminate();
    workerRef.current = null;
    audioContextRef.current = null;
    lowpassRef.current = null;
    setIsActive(false);
    setCurrentBPM(0);
    setVolume(0);
    setAcfData(null);
  }, []);

  return { 
    isActive, start, stop, currentBPM, volume, 
    detectionMethod, setDetectionMethod, 
    windowSize, setWindowSize,
    isXRayMode, setIsXRayMode,
    acfData
  };
};

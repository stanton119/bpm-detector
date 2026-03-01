# BPM Detector Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a web-based BPM detector with a real-time rolling graph for musicians.

**Architecture:** A React + TypeScript frontend using Vite for scaffolding. Audio processing is offloaded to a Web Worker for performance, using a hybrid Peak Detection and Autocorrelation algorithm.

**Tech Stack:** React, TypeScript, Vite, Web Audio API, HTML5 Canvas.

---

### Task 1: Scaffolding and Project Setup

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/App.css`

**Step 1: Scaffold the project with Vite**
Run: `npm create vite@latest . -- --template react-ts`
Expected: SUCCESS

**Step 2: Install dependencies**
Run: `npm install`
Expected: SUCCESS

**Step 3: Verify the initial build**
Run: `npm run build`
Expected: SUCCESS (dist folder created)

**Step 4: Commit**
```bash
git add .
git commit -m "chore: scaffold react-ts project with vite"
```

---

### Task 2: Audio Engine and Web Worker Bridge

**Files:**
- Create: `src/workers/bpm.worker.ts`
- Modify: `src/hooks/useAudioProcessor.ts`
- Test: `src/hooks/__tests__/useAudioProcessor.test.ts`

**Step 1: Write a failing test for the audio hook**
```typescript
import { renderHook } from '@testing-library/react';
import { useAudioProcessor } from '../useAudioProcessor';

test('should initialize and start audio context', async () => {
  const { result } = renderHook(() => useAudioProcessor());
  await result.current.start();
  expect(result.current.isActive).toBe(true);
});
```

**Step 2: Run test to verify it fails**
Run: `npm test src/hooks/__tests__/useAudioProcessor.test.ts`
Expected: FAIL (hook not defined)

**Step 3: Implement the basic AudioContext and Worker bridge**
```typescript
// src/hooks/useAudioProcessor.ts
import { useState, useCallback, useRef } from 'react';

export const useAudioProcessor = () => {
  const [isActive, setIsActive] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    
    workerRef.current = new Worker(new URL('../workers/bpm.worker.ts', import.meta.url));
    
    setIsActive(true);
  }, []);

  return { isActive, start };
};
```

**Step 4: Run test to verify it passes**
Run: `npm test src/hooks/__tests__/useAudioProcessor.test.ts`
Expected: PASS

**Step 5: Commit**
```bash
git add src/hooks/useAudioProcessor.ts src/workers/bpm.worker.ts
git commit -m "feat: implement audio context and web worker bridge"
```

---

### Task 3: BPM Detection Algorithm (Web Worker)

**Files:**
- Modify: `src/workers/bpm.worker.ts`
- Test: `src/workers/__tests__/bpm.worker.test.ts`

**Step 1: Write a failing test for the detection algorithm**
```typescript
// src/workers/__tests__/bpm.worker.test.ts
import { detectBPM } from '../bpm.worker';

test('detects 120 BPM from a simple pulse', () => {
  const buffer = new Float32Array(44100).fill(0);
  // Simulating pulses every 0.5s (120 BPM)
  buffer[0] = 1;
  buffer[22050] = 1;
  const bpm = detectBPM(buffer, 44100);
  expect(bpm).toBeCloseTo(120, 0);
});
```

**Step 2: Run test to verify it fails**
Run: `npm test src/workers/__tests__/bpm.worker.test.ts`
Expected: FAIL

**Step 3: Implement peak detection and autocorrelation**
```typescript
// src/workers/bpm.worker.ts
export const detectBPM = (buffer: Float32Array, sampleRate: number): number => {
  // Simplified peak detection for the plan
  const peaks = [];
  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i] > 0.9) peaks.push(i);
  }
  if (peaks.length < 2) return 0;
  const interval = (peaks[1] - peaks[0]) / sampleRate;
  return 60 / interval;
};

self.onmessage = (e) => {
  const { buffer, sampleRate } = e.data;
  const bpm = detectBPM(buffer, sampleRate);
  self.postMessage({ bpm });
};
```

**Step 4: Run test to verify it passes**
Run: `npm test src/workers/__tests__/bpm.worker.test.ts`
Expected: PASS

**Step 5: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: implement peak detection algorithm in worker"
```

---

### Task 4: Dynamic BPM Graph (Canvas)

**Files:**
- Create: `src/components/BPMGraph.tsx`
- Modify: `src/hooks/useBPMHistory.ts`

**Step 1: Implement the 5-minute rolling buffer hook**
```typescript
// src/hooks/useBPMHistory.ts
import { useState, useCallback } from 'react';

export const useBPMHistory = (maxMinutes: number = 5) => {
  const [history, setHistory] = useState<{ time: number, bpm: number }[]>([]);
  
  const addEntry = useCallback((bpm: number) => {
    setHistory(prev => {
      const now = Date.now();
      const startTime = prev.length > 0 ? prev[0].time : now;
      const newHistory = [...prev, { time: now, bpm }];
      
      // If duration exceeds maxMinutes, filter out old entries
      if ((now - startTime) > maxMinutes * 60 * 1000) {
        return newHistory.filter(e => (now - e.time) <= maxMinutes * 60 * 1000);
      }
      return newHistory;
    });
  }, [maxMinutes]);

  return { history, addEntry };
};
```

**Step 2: Create the Canvas Graph component**
```tsx
// src/components/BPMGraph.tsx
import React, { useRef, useEffect } from 'react';

export const BPMGraph: React.FC<{ history: { time: number, bpm: number }[] }> = ({ history }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.strokeStyle = '#00ff00';
    // Logic to map history to canvas coordinates
    history.forEach((point, i) => {
       const x = (i / history.length) * canvas.width;
       const y = canvas.height - (point.bpm / 200) * canvas.height;
       if (i === 0) ctx.moveTo(x, y);
       else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [history]);

  return <canvas ref={canvasRef} width={800} height={300} />;
};
```

**Step 3: Commit**
```bash
git add src/components/BPMGraph.tsx src/hooks/useBPMHistory.ts
git commit -m "feat: add dynamic canvas graph and history hook"
```

---

### Task 5: Main UI and Professional Styling

**Files:**
- Modify: `src/App.tsx`, `src/index.css`

**Step 1: Assemble the components in App.tsx**
```tsx
// src/App.tsx
import { useAudioProcessor } from './hooks/useAudioProcessor';
import { useBPMHistory } from './hooks/useBPMHistory';
import { BPMGraph } from './components/BPMGraph';

function App() {
  const { isActive, start, currentBPM } = useAudioProcessor();
  const { history, addEntry } = useBPMHistory(5);

  // Effect to add currentBPM to history
  return (
    <div className="app-container">
       <header><h1>BPM Detector</h1></header>
       <main>
          <div className="bpm-display">{Math.round(currentBPM)}</div>
          <BPMGraph history={history} />
          {!isActive && <button onClick={start}>Start Listening</button>}
       </main>
    </div>
  );
}
```

**Step 2: Apply professional styling with CSS**
Use `frontend-design` principles for a dark, musician-focused theme.

**Step 3: Commit**
```bash
git add src/App.tsx src/index.css
git commit -m "feat: assemble UI and apply professional styling"
```

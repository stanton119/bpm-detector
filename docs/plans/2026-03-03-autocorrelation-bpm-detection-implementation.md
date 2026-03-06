# Autocorrelation BPM Detection Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement autocorrelation-based BPM detection for improved accuracy with acoustic music and add a UI toggle to switch between methods.

**Architecture:** Refactor the BPM worker to support both peak-based and autocorrelation-based detection. Update the audio processor hook to manage the active detection method and provide a UI selector in the main app.

**Tech Stack:** TypeScript, React, Web Workers, Vitest.

---

### Task 1: Refactor BPM Worker for Multiple Methods

**Files:**
- Modify: `src/workers/bpm.worker.ts`
- Test: `src/workers/__tests__/bpm.worker.test.ts`

**Step 1: Update Worker Interface and types**
Refactor the worker to handle structured messages and define the `AutocorrelationDetector` class/logic.

```typescript
type WorkerInput = 
  | { type: 'AUDIO_DATA'; buffer: Float32Array; sampleRate: number }
  | { type: 'SET_METHOD'; method: 'peak' | 'autocorrelation' };

let currentMethod: 'peak' | 'autocorrelation' = 'peak';
// ...
```

**Step 2: Implement Autocorrelation Logic**
Implement the energy envelope, downsampling, and correlation calculation.

**Step 3: Update Tests**
Add tests for the `autocorrelation` method in `bpm.worker.test.ts`.

**Step 4: Commit**
```bash
git add src/workers/bpm.worker.ts src/workers/__tests__/bpm.worker.test.ts
git commit -m "feat: implement autocorrelation detection in BPM worker"
```

---

### Task 2: Update `useAudioProcessor` Hook

**Files:**
- Modify: `src/hooks/useAudioProcessor.ts`
- Test: `src/hooks/__tests__/useAudioProcessor.test.ts`

**Step 1: Add `detectionMethod` State**
Add state to track the active method and a setter to update it.

**Step 2: Update Worker Messaging**
Modify `onaudioprocess` to send structured messages and add a `useEffect` or function to send `SET_METHOD` when it changes.

**Step 3: Commit**
```bash
git add src/hooks/useAudioProcessor.ts src/hooks/__tests__/useAudioProcessor.test.ts
git commit -m "feat: support detection method switching in useAudioProcessor"
```

---

### Task 3: Add UI Selector to `App.tsx`

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

**Step 1: Add Method Selector UI**
Implement a simple button group or segmented control to switch between "Peak" and "Auto-Correlation".

**Step 2: Styling**
Add CSS for the new UI elements to match the existing design.

**Step 3: Commit**
```bash
git add src/App.tsx src/App.css
git commit -m "feat: add detection method selector to UI"
```

---

### Task 4: Final Validation and Testing

**Step 1: Run All Tests**
Run `npm test` to ensure no regressions.

**Step 2: Manual Verification**
Verify the UI toggle correctly updates the detection behavior (though hard to "hear", check console logs or observe graph stability).

**Step 3: Final Commit**
```bash
git commit -m "test: final validation of autocorrelation detection"
```

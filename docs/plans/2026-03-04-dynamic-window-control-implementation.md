# Dynamic Window Control Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement a user-controlled slider to adjust the autocorrelation window size for balancing responsiveness and accuracy.

**Architecture:** Update the BPM worker to handle dynamic window resizing, expose the state in `useAudioProcessor`, and add a styled slider to the main app.

**Tech Stack:** TypeScript, React, Web Workers.

---

### Task 1: Update Worker to Support Dynamic Window Sizing

**Files:**
- Modify: `src/workers/bpm.worker.ts`
- Modify: `src/types/bpm.ts`

**Step 1: Update Worker Input Type**
Add `SET_WINDOW_SIZE` to `WorkerInput`.

```typescript
// src/types/bpm.ts
export type WorkerInput = 
  | { type: 'AUDIO_DATA'; buffer: Float32Array; sampleRate: number }
  | { type: 'SET_METHOD'; method: 'peak' | 'autocorrelation' }
  | { type: 'SET_WINDOW_SIZE'; size: number };
```

**Step 2: Implement dynamic resizing in worker**
Change `ENVELOPE_HISTORY_DURATION` to a `let` and handle the message.

```typescript
// src/workers/bpm.worker.ts
let envelopeHistoryDuration = 4; // seconds

// inside onmessage
if (data.type === 'SET_WINDOW_SIZE') {
  envelopeHistoryDuration = data.size;
  envelopeHistory = new Float32Array(0); // Clear to realloc
  recentBPMs = [];
  return;
}
```

**Step 3: Commit**
```bash
git add src/types/bpm.ts src/workers/bpm.worker.ts
git commit -m "feat: support dynamic window resizing in BPM worker"
```

---

### Task 2: Update `useAudioProcessor` Hook

**Files:**
- Modify: `src/hooks/useAudioProcessor.ts`

**Step 1: Add `windowSize` state**
Initialize with `4.0`.

**Step 2: Add `setWindowSize` function**
The function should update the local state AND send the message to the worker.

**Step 3: Commit**
```bash
git add src/hooks/useAudioProcessor.ts
git commit -m "feat: expose window size control in useAudioProcessor"
```

---

### Task 3: Add Window Control Slider to UI

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

**Step 1: Add "Detection Stability" slider**
Place it below the method selector. Add dynamic labels based on the value.

**Step 2: Styling**
Add CSS for the new slider and labels.

**Step 3: Commit**
```bash
git add src/App.tsx src/App.css
git commit -m "feat: add dynamic window control slider to UI"
```

---

### Task 4: Final Validation

**Step 1: Run Tests**
Run: `npm test`
Expected: PASS

**Step 2: Manual Check**
Verify that moving the slider to 1.0s makes the detector react quickly (more noise), and 8.0s makes it slow and steady.

**Step 3: Commit**
```bash
git commit -m "test: final validation of dynamic window control"
```

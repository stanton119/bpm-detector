# X-Ray ACF Visualization Mode Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement a real-time debugging view that visualizes the raw Autocorrelation Function (ACF) curve.

**Architecture:** Update the BPM worker to send raw correlation data when requested, update the `useAudioProcessor` hook to manage the debug state, and modify `BPMGraph` to render the ACF curve in "X-Ray" mode.

**Tech Stack:** TypeScript, React, HTML5 Canvas.

---

### Task 1: Update Worker to Send ACF Data

**Files:**
- Modify: `src/workers/bpm.worker.ts`
- Modify: `src/types/bpm.ts`

**Step 1: Update `WorkerInput` and `WorkerOutput` types**
Add `SET_XRAY` to input and `acfData` to output.

```typescript
// src/types/bpm.ts
export type WorkerInput = 
  | ...
  | { type: 'SET_XRAY'; enabled: boolean };

export type WorkerOutput = { 
  bpm: number;
  acfData?: Float32Array; // raw correlation curve
  bestLag?: number;       // for debug highlight
};
```

**Step 2: Implement X-Ray logic in worker**
Add `isXRayEnabled` state and include `correlations` in the message.

```typescript
// src/workers/bpm.worker.ts
let isXRayEnabled = false;

// inside processAutocorrelation, after finding bestLag
if (isXRayEnabled) {
  self.postMessage({ 
    bpm: stableBPM, 
    acfData: correlations.slice(minLag, maxLag + 1),
    bestLag 
  });
}
```

**Step 3: Commit**
```bash
git add src/types/bpm.ts src/workers/bpm.worker.ts
git commit -m "feat: support X-Ray data transfer in BPM worker"
```

---

### Task 2: Update `useAudioProcessor` Hook

**Files:**
- Modify: `src/hooks/useAudioProcessor.ts`

**Step 1: Add `isXRayMode` and `acfData` State**
Add state to track the toggle and the raw curve data.

**Step 2: Update Worker Messaging**
Send `SET_XRAY` when the toggle changes. Update `onmessage` to catch `acfData` and `bestLag`.

**Step 3: Commit**
```bash
git add src/hooks/useAudioProcessor.ts
git commit -m "feat: add X-Ray state and messaging to useAudioProcessor"
```

---

### Task 3: Update `BPMGraph` for X-Ray Rendering

**Files:**
- Modify: `src/components/BPMGraph.tsx`

**Step 1: Add `xRayData` and `bestLag` props**
Update the component signature.

**Step 2: Implement ACF Rendering Mode**
If `xRayData` is present, clear the canvas and draw the ACF curve as a line graph instead of the BPM history.

**Step 3: Highlight the peak**
Draw a bright marker at the `bestLag` position.

**Step 4: Commit**
```bash
git add src/components/BPMGraph.tsx
git commit -m "feat: implement X-Ray mode rendering in BPMGraph"
```

---

### Task 4: Add X-Ray Toggle to UI

**Files:**
- Modify: `src/App.tsx`

**Step 1: Add "X-Ray Mode" button**
Place it in the stability control section.

**Step 2: Pass data to BPMGraph**
Connect `acfData` and `bestLag` from the hook to the graph component.

**Step 3: Commit**
```bash
git add src/App.tsx
git commit -m "feat: add X-Ray toggle to UI"
```

---

### Task 5: Final Validation

**Step 1: Verify Toggle**
Confirm that the graph correctly switches between "History" and "ACF" modes.

**Step 2: Verify Accuracy**
Confirm that the highlighted peak in X-Ray mode matches the perceived beat of the audio input.

**Step 3: Commit**
```bash
git commit -m "test: final validation of X-Ray ACF mode"
```

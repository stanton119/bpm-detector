# BPM Stability Improvements Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Eliminate jitter and harmonic jumps in BPM detection using harmonic weighting, parabolic interpolation, and median filtering.

**Architecture:** Update the `AutocorrelationDetector` logic in the BPM worker to apply a Gaussian bias toward common tempos, resolve sub-sample peaks for precision, and use a sliding median window to reject outliers.

**Tech Stack:** TypeScript, Web Workers, Vitest.

---

### Task 1: Initialize Stability State in BPM Worker

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Add stability state variables**
Add `recentBPMs` buffer and constants for weighting to the worker state.

```typescript
// --- Stability State ---
const MEDIAN_WINDOW_SIZE = 7;
let recentBPMs: number[] = [];

// Harmonic Weighting Constants
const TARGET_BPM = 110;
const SIGMA_BPM = 50; // Controls the width of the Gaussian bias
```

**Step 2: Reset stability state on method change**
Update the `SET_METHOD` handler to clear `recentBPMs`.

**Step 3: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: initialize stability state in BPM worker"
```

---

### Task 2: Implement Harmonic Weighting

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Implement Gaussian weighting in `processAutocorrelation`**
Apply the bias to the `correlations` array before finding the max.

```typescript
const targetLag = downsampledRate * (60 / TARGET_BPM);
// ... inside lag loop
const weight = Math.exp(-0.5 * Math.pow((lag - targetLag) / 100, 2));
correlations[lag] *= (0.8 + 0.2 * weight); // Gentle 20% bias
```

**Step 2: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: add harmonic weighting to break octave ties"
```

---

### Task 3: Implement Parabolic Interpolation

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Implement sub-sample peak refinement**
Refine `bestLag` using its neighbors.

```typescript
if (bestLag > minLag && bestLag < maxLag) {
  const alpha = correlations[bestLag - 1];
  const beta = correlations[bestLag];
  const gamma = correlations[bestLag + 1];
  const p = 0.5 * (alpha - gamma) / (alpha - 2 * beta + gamma);
  const refinedLag = bestLag + p;
  const bpm = (60 * downsampledRate) / refinedLag;
  // ...
}
```

**Step 2: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: add parabolic interpolation for sub-sample precision"
```

---

### Task 4: Implement Median Filtering

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Add `getMedian` helper**
```typescript
const getMedian = (arr: number[]) => {
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
```

**Step 2: Apply median filter to refined BPM**
Update the output logic to use the sliding window.

```typescript
recentBPMs.push(bpm);
if (recentBPMs.length > MEDIAN_WINDOW_SIZE) recentBPMs.shift();
const stableBPM = getMedian(recentBPMs);
self.postMessage({ bpm: stableBPM });
```

**Step 3: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: add median filtering to reject BPM outliers"
```

---

### Task 5: Verify Stability with Tests

**Files:**
- Modify: `src/workers/__tests__/bpm.worker.test.ts`

**Step 1: Add test for parabolic interpolation**
Verify that a peak between samples results in a fractional lag.

**Step 2: Add test for outlier rejection**
Verify that a single high BPM value in a sequence of stable values is ignored by the median filter.

**Step 3: Run all tests**
Run: `npm test`
Expected: PASS

**Step 4: Commit**
```bash
git add src/workers/__tests__/bpm.worker.test.ts
git commit -m "test: verify BPM stability improvements"
```

# ACF Sharpening & Normalization Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Improve peak clarity and eliminate decay in the autocorrelation detector using mean subtraction and lag normalization.

**Architecture:** Update the `processAutocorrelation` loop to calculate and subtract the mean of the envelope history, and then normalize each lag's correlation sum by the number of overlapping samples.

**Tech Stack:** TypeScript, Web Workers, Vitest.

---

### Task 1: Implement Envelope Mean Subtraction

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Calculate Mean of Envelope History**
Before the ACF loop, find the average value.

```typescript
let sum = 0;
for (let i = 0; i < historySize; i++) {
  sum += envelopeHistory[i];
}
const mean = sum / historySize;

// Pre-center the envelope in a temporary buffer for faster math
const centeredEnvelope = new Float32Array(historySize);
for (let i = 0; i < historySize; i++) {
  centeredEnvelope[i] = envelopeHistory[i] - mean;
}
```

**Step 2: Use centered envelope in the ACF loop**
Update the loop to use `centeredEnvelope` instead of `envelopeHistory`.

**Step 3: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: implement envelope mean subtraction for sharper ACF peaks"
```

---

### Task 2: Implement Lag Normalization

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Normalize correlation by overlap**
Divide the correlation sum by the number of overlapping samples to prevent decay.

```typescript
for (let lag = minLag; lag <= maxLag; lag++) {
  let correlation = 0;
  const overlapSize = historySize - lag; // All possible overlaps
  const windowSize = Math.floor(historySize / 2); // Current implementation uses fixed half-window
  
  // Update loop to utilize more overlap if available
  for (let j = 0; j < windowSize; j++) {
    const idx1 = (envelopeOffset - 1 - j + historySize) % historySize;
    const idx2 = (envelopeOffset - 1 - j - lag + historySize) % historySize;
    correlation += centeredEnvelope[idx1] * centeredEnvelope[idx2];
  }
  
  // Normalize (the current windowSize is fixed, but let's be explicit for correctness)
  correlations[lag] = (correlation / windowSize);
  // ... apply weighting
}
```

**Step 2: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: implement lag normalization for unbiased ACF curve"
```

---

### Task 3: Harmonic Bias Re-tuning

**Files:**
- Modify: `src/workers/bpm.worker.ts`

**Step 1: Adjust Gaussian Weighting**
Tweak the weighting curve to be more subtle now that peaks are sharper.

```typescript
// Gentle bias: favors TARGET_BPM by max 10% instead of 20%
correlations[lag] = (correlation / windowSize) * (0.9 + 0.1 * weight);
```

**Step 2: Commit**
```bash
git add src/workers/bpm.worker.ts
git commit -m "feat: re-tune harmonic weighting for sharper ACF peaks"
```

---

### Task 4: Final Validation

**Step 1: Run Tests**
Run: `npm test`
Expected: PASS

**Step 2: Manual Check (X-Ray)**
Observe the curve in X-Ray mode. It should be centered around the zero-line and the peaks should be more distinct.

**Step 3: Commit**
```bash
git commit -m "test: final validation of ACF sharpening improvements"
```

# Design: BPM Detection Stability Improvements

## Goal
To eliminate the ±5 BPM jitter and large harmonic jumps (e.g., 60/120/180) in the autocorrelation-based BPM detector by implementing a multi-stage stabilization pipeline.

## Architecture: The "Stable-Beat" Pipeline

The `processAutocorrelation` function in `src/workers/bpm.worker.ts` will be updated to include three distinct stages of stabilization:

### 1. Harmonic Weighting (Pre-Peak Selection)
Apply a Gaussian (Bell Curve) weighting to the raw autocorrelation results before selecting the "best lag."
- **Center:** 110 BPM (corresponding to a lag of `downsampledRate * (60 / 110)`).
- **Width (Sigma):** Optimized to provide a gentle bias toward the human-feeling tempo range (90–140 BPM).
- **Purpose:** Breaks ties between competing harmonics (e.g., 60 vs 120 BPM) by slightly favoring the more "musical" center range.

### 2. Parabolic Interpolation (Sub-Sample Precision)
Once the `bestLag` is identified, use the values of its immediate neighbors to calculate the "true" peak between discrete samples.
- **Formula:** 
  ```typescript
  const p = 0.5 * (alpha - gamma) / (alpha - 2 * beta + gamma);
  const refinedLag = bestLag + p;
  ```
  where `alpha` is the correlation at `bestLag - 1`, `beta` is at `bestLag`, and `gamma` is at `bestLag + 1`.
- **Purpose:** Eliminates the ±5 BPM "quantization jitter" caused by picking discrete samples from a downsampled buffer.

### 3. Median Filtering (Temporal Outlier Rejection)
Maintain a sliding window of the last 7 refined BPM detections in the worker's state.
- **Selection:** The median value of this window is returned as the final BPM.
- **Purpose:** Acts as a safety net against "glitches" or single-frame harmonic jumps. A sudden jump to 180 BPM will only affect the output if it persists for at least 4 consecutive frames (approx. 1 second).

## Success Criteria
- Jitter is reduced from ±5 BPM to < ±0.5 BPM on stable signals.
- Harmonic jumps (60/120/180) are eliminated for standard 4/4 musical tracks.
- The detector remains responsive to actual tempo changes (within 1-2 seconds).

## Testing Strategy
- **Worker Unit Tests:** 
    - Verify that `refinedLag` is correctly calculated for synthetic peaks between samples.
    - Verify that the median filter correctly rejects single-frame outliers.
- **Simulation:** Run a series of "noisy" synthetic autocorrelation buffers through the pipeline and confirm stable output.

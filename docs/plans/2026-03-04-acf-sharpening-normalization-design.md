# Design: ACF Peak Sharpening & Normalization

## Goal
To improve the precision and "lock-on" ability of the autocorrelation detector by sharpening the rhythmic peaks and eliminating the "droop" at higher lags.

## Architecture

### 1. Envelope Mean Subtraction (DC Removal)
Before calculating the autocorrelation, the worker will calculate the mean value of the current `envelopeHistory` buffer and subtract it from every sample.
- **Formula:** `E'[t] = E[t] - Mean(E)`
- **Benefit:** Removes the "base" energy offset, allowing rhythmic transients to appear as positive/negative swings around zero. This significantly increases the "signal-to-noise" ratio of the peaks in the ACF curve.

### 2. Lag Normalization (Unbiased ACF)
The autocorrelation sum will be normalized by the number of overlapping samples for each lag.
- **Formula:** `R'(τ) = (1 / (N - τ)) * Σ [E'[t] * E'[t - τ]]`
- **Benefit:** Prevents the correlation curve from naturally decaying at higher lags (lower BPMs). This ensures that 60 BPM and 180 BPM are evaluated on an equal mathematical footing.

### 3. Harmonic Bias Tuning
The Gaussian weighting (Harmonic Weighting) will be re-tuned to account for the sharpened peaks. Since the peaks will be more distinct, we can slightly reduce the bias to allow for more natural tempo discovery.

## Success Criteria
- The ACF curve in X-Ray mode shows sharper, more distinct peaks that cross the zero-line.
- The detector "locks on" to the correct BPM faster (within 1-2 seconds) for complex acoustic signals.
- Low BPMs (60-80) are detected as accurately as high BPMs (160-220).

## Testing Strategy
- **Worker Unit Tests:** 
    - Verify that the mean subtraction correctly centers a synthetic pulse pattern around zero.
    - Verify that the normalization prevents "droop" on a stable sine-like pulse at various lags.
- **Visual Validation:** Use X-Ray mode to confirm that the correlation curve is "level" and the peaks are sharp.

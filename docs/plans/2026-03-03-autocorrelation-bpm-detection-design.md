# Design: Autocorrelation-based BPM Detection for Acoustic Music

## Goal
To improve the accuracy of the BPM detector for musical signals with subtle or complex transients (like acoustic guitar strumming and fingerpicking) and to provide a UI mechanism to switch between detection methods.

## Architecture

### 1. Dual-Engine BPM Worker (`src/workers/bpm.worker.ts`)
The worker will be refactored to support multiple detection methods:
- **`PeakDetector` (Legacy):** Simple threshold-based peak detection for strong transients (e.g., kick drums).
- **`AutocorrelationDetector` (New):** Energy envelope autocorrelation for musical signals with complex rhythm patterns.

#### Autocorrelation Algorithm
1.  **Rectification & Smoothing:** Square incoming audio samples (`x[i] = x[i]^2`) and apply a low-pass filter (approx. 10Hz) to extract the "energy envelope".
2.  **Downsampling:** Only store 1 sample for every `N` raw audio samples (e.g., `N=100`, downsampling from 44.1kHz to ~441Hz) to make correlation computationally efficient.
3.  **Circular Buffer:** Maintain a sliding 4-second window of the energy envelope.
4.  **Autocorrelation (ACF):** Calculate the correlation `R(τ) = Σ [E(t) * E(t - τ)]` for lags `τ` corresponding to 60-220 BPM.
5.  **Peak Picking:** Find the strongest peak in the `R(τ)` curve to determine the beat period.

### 2. UI & Interaction Layer
- **`useAudioProcessor.ts`:**
    - New state: `detectionMethod: 'peak' | 'autocorrelation'`.
    - Function: `setDetectionMethod(method: 'peak' | 'autocorrelation')`.
    - Message: Sends `type: 'SET_METHOD', method: '...'` to the worker.
- **`App.tsx`:**
    - Adds a Segmented Control or Toggle button group to switch between "Peak" and "Auto-Correlation" modes.
    - Displays current method status.

### 3. Data Structures
- **Worker Message Interface:**
    ```typescript
    type WorkerInput = 
      | { type: 'AUDIO_DATA'; buffer: Float32Array; sampleRate: number }
      | { type: 'SET_METHOD'; method: 'peak' | 'autocorrelation' };
    ```

## Success Criteria
- Accurately detects BPM of acoustic guitar strumming (typically 80-160 BPM).
- Successfully detects BPM of melodic fingerpicking with less defined transients.
- UI allows seamless switching without interrupting the audio stream.

## Testing Strategy
- **Worker Unit Tests:** Compare `AutocorrelationDetector` output against synthetic pulses and recorded guitar clips.
- **UI Integration Tests:** Verify that the `SET_METHOD` message is sent and correctly handled by the worker.

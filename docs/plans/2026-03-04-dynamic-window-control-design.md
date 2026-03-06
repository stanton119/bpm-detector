# Design: Dynamic Autocorrelation Window Control

## Goal
To allow the user to manually adjust the autocorrelation window size (1–8 seconds) to balance between "Live Responsiveness" and "Rock-Solid Accuracy."

## Architecture

### 1. Worker Update (`src/workers/bpm.worker.ts`)
The worker will handle a new `SET_WINDOW_SIZE` message:
- **State Change:** Update `ENVELOPE_HISTORY_DURATION`.
- **Buffer Reallocation:** Resize `envelopeHistory` based on the new duration.
- **Stability Reset:** Clear `recentBPMs` to prevent old detections from polluting the new window.

### 2. Hook Update (`src/hooks/useAudioProcessor.ts`)
- **New State:** `windowSize: number` (default: 4.0).
- **Function:** `setWindowSize(seconds: number)`.
- **Effect:** Sends `{ type: 'SET_WINDOW_SIZE', size: seconds }` to the worker whenever the state changes.

### 3. UI Update (`src/App.tsx`)
Add a "Detection Stability" section to the control panel:
- **Slider:** Range `1.0` to `8.0` seconds.
- **Step:** `0.5` seconds.
- **Dynamic Labels:** 
    - `1.0s - 2.5s`: "Live Tracking"
    - `3.0s - 5.5s`: "Balanced"
    - `6.0s - 8.0s`: "Rock Solid"

## Success Criteria
- Adjusting the slider correctly updates the worker's window size.
- Smaller windows (1–2s) respond faster to tempo changes but are more prone to jitter.
- Larger windows (6–8s) are extremely stable but slow to react to tempo shifts.
- No crashes or audio dropouts occur during buffer reallocation.

## Testing Strategy
- **Worker Unit Tests:** Verify that `SET_WINDOW_SIZE` correctly resizes the buffer and clears state.
- **UI Integration Tests:** Confirm that the slider sends the correct message to the worker via the hook.

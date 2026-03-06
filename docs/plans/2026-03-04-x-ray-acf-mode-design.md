# Design: X-Ray ACF Visualization Mode

## Goal
To allow real-time debugging of the autocorrelation function (ACF) by visualizing the raw "Lag vs Correlation" curve directly in the main graph.

## Architecture

### 1. Worker Update (`src/workers/bpm.worker.ts`)
The worker will handle a new `SET_XRAY` message:
- **State Change:** Add `isXRayEnabled: boolean` to the worker state.
- **Data Transfer:** If `isXRayEnabled` is true, the `processAutocorrelation` function will include the raw `correlations` array in its `postMessage` (downsampled for performance).

### 2. Hook Update (`src/hooks/useAudioProcessor.ts`)
- **New State:** `isXRayMode: boolean` (default: false).
- **New State:** `acfData: Float32Array` (the raw correlation curve).
- **Message:** Sends `{ type: 'SET_XRAY', enabled: boolean }` to the worker whenever the state changes.
- **Listener:** Updates `acfData` whenever a message with `{ type: 'ACF_DATA' }` is received from the worker.

### 3. UI Visualization (`src/components/BPMGraph.tsx`)
Update `BPMGraph` to support a new `xRayData?: Float32Array` prop:
- **Rendering Switch:** If `xRayData` is present, the component switches from "BPM History" mode to "ACF Curve" mode.
- **X-Axis:** Lags (60 to 220 BPM range).
- **Y-Axis:** Correlation amplitude.
- **Peak Highlight:** Draw a vertical line or circle at the current `bestLag` position for debugging.

## Success Criteria
- Toggling "X-Ray Mode" in the UI correctly switches the graph to show the correlation curve.
- The curve responds in real-time to audio input (e.g., drumming or strumming).
- The "Best Lag" identified by the worker matches the peak of the curve in the UI.
- No significant performance lag is introduced when the mode is active.

## Testing Strategy
- **Worker Unit Tests:** Verify that `SET_XRAY` correctly enables/disables the inclusion of correlation data in the output message.
- **UI Integration Tests:** Confirm that the graph switches rendering modes when the `xRayData` prop is provided.

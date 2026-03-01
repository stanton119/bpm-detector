# BPM Detector Design Document

**Date:** 2026-03-01
**Status:** Approved
**Target Audience:** Musicians

## Overview
A web-based BPM (Beats Per Minute) detector that analyzes live microphone input to identify and graph tempo over time. It is optimized for common musical genres including rock, pop, and jazz.

## Core Features
- **Real-time BPM Detection:** High-precision analysis of incoming audio.
- **Dynamic Time Window Graph:** 
    - Initially expands as audio is captured.
    - Transitions to a 5-minute rolling/scrolling window once the limit is reached.
- **Professional UI:** High-visibility digital readout with a performance-optimized graph.

## Technical Architecture
### 1. Audio Engine Layer
- **Technology:** Web Audio API (`AudioContext`).
- **Input:** `navigator.mediaDevices.getUserMedia` for microphone access.
- **Preprocessing:** Low-pass filtering to isolate rhythmic peaks (kick drums, bass).

### 2. Processing Layer (BPM Worker)
- **Technology:** Web Worker for off-main-thread processing.
- **Algorithm:** Hybrid approach using Peak Detection (for clear transients) and Autocorrelation (for complex jazz/rock syncopation).
- **Communication:** `postMessage` for low-latency data transfer between the worker and the main thread.

### 3. Visualization Layer
- **Technology:** HTML5 `<canvas>` for high-frequency graphing.
- **Behavior:** 
    - **Expansion Phase:** X-axis scales from 0 to 5 minutes.
    - **Scrolling Phase:** X-axis locks to a 5-minute duration, scrolling the most recent data into view.
- **State Management:** Custom React hook (`useBPMHistory`) to manage the 5-minute rolling buffer efficiently.

## UI/UX Design
- **Visual Style:** Modern, dark-themed interface using `frontend-design` principles.
- **Key Elements:**
    - Large, centered BPM readout (monospaced font).
    - Responsive, full-width BPM graph.
    - Clear microphone permission and status indicators ("Listening...", "Low Confidence").

## Implementation Phases
1. **Scaffolding:** Setup React (TypeScript) and Vite.
2. **Audio/Worker Setup:** Implement the `AudioContext` and Web Worker bridge.
3. **Detection Algorithm:** Implement and tune the peak detection/autocorrelation logic.
4. **Graphing Engine:** Build the dynamic `<canvas>` graph with the 5-minute rolling window.
5. **Refinement:** Apply professional styling and cross-browser testing.

# BPM Graph Zoomer Design Document

**Date:** 2026-03-02
**Status:** Approved
**Target Audience:** Musicians

## Overview
Add a zoom capability to the BPM graph to allow users to switch between a detailed 5-minute rolling view and a full-session overview once the session exceeds 5 minutes.

## Core Features
- **Adaptive Zoom Slider:** A range input that appears when the session duration exceeds 5 minutes.
- **Full Session Retention:** Modify the history hook to retain the entire session's BPM data.
- **Dynamic X-Axis Scaling:** The graph will dynamically calculate its time window based on the slider's value.
- **Smart Defaulting:** By default, the graph will continue to show the last 5 minutes (scrolling) unless the user interacts with the zoomer.

## Technical Design
### 1. Data Layer (`useBPMHistory.ts`)
- **Memory Management:** Remove the 5-minute hard-cap filter. BPM data points are tiny (~16 bytes each), so even a 4-hour session at 1 sample/sec is only ~230KB.
- **Optional Cleanup:** Add a `maxEntries` or `sessionLimit` (e.g., 24 hours) just as a safety boundary, but effectively allow "full session" retention.

### 2. UI Layer (`BPMGraph.tsx`)
- **State:** New `viewWindowMinutes` state (number).
- **Controls:** 
    - `<input type="range">` for zooming.
    - Labels showing the current zoom level (e.g., "Zoom: 5m" or "Full Session").
- **Canvas Logic:**
    - `totalDuration = now - history[0].time`.
    - `viewWindowMs = viewWindowMinutes * 60 * 1000`.
    - If `viewWindowMs >= totalDuration`, `windowStart = history[0].time` (Full Session).
    - If `viewWindowMs < totalDuration`, `windowStart = now - viewWindowMs` (Most recent X minutes).

## UI/UX Design
- **Dark Theme Integration:** The slider will be styled to match the dark, performance-oriented aesthetic of the app.
- **Conditional Visibility:** The zoom control only appears when there is data beyond the 5-minute mark to avoid cluttering short sessions.

## Verification Plan
1. **Retention Test:** Verify `useBPMHistory` retains data beyond 5 minutes.
2. **Visual Test:** Manually verify the slider appears after 5 minutes of simulated or real data.
3. **Scaling Test:** Verify the graph correctly shows the full history when "Full Session" is selected.

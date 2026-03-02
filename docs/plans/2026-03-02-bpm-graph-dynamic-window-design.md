# BPM Graph Dynamic Window Design Document

**Date:** 2026-03-02
**Status:** Approved
**Target Audience:** Musicians

## Overview
Update the BPM graph to start with a 30-second window, which automatically expands to a 5-minute rolling window as data is collected. Once the session duration exceeds 30 seconds, a zoom slider allows users to manually adjust the view between 30 seconds and the current session duration.

## Core Features
- **Initial Window (30s):** The graph starts with a 0.5-minute (30s) window by default.
- **Auto-Expansion (30s to 5m):** As the session grows, the view automatically expands until it reaches a 5-minute window.
- **Rolling View (5m+):** Once the session exceeds 5 minutes, the graph transitions to a rolling window (scrolling) showing the last 5 minutes by default.
- **Dynamic Zoom Slider:**
    - Appears after 30 seconds of data.
    - Minimum: 0.5 minutes (30 seconds).
    - Maximum: Total session duration.
    - Behavior: If the slider is at the "current maximum" (e.g., matching the expanding session duration), it stays at the maximum as it grows.

## Technical Design
### 1. Window Logic (`BPMGraph.tsx`)
- **Constants:** `DEFAULT_START_WINDOW = 0.5`, `MAX_AUTO_EXPAND_WINDOW = 5.0`.
- **Zoom State:** `zoomMinutes` initial state will be `0.5`.
- **Expansion Logic:** 
    - A `useEffect` will monitor the `sessionDurationMinutes`.
    - If `zoomMinutes` is at the current session maximum AND `sessionDurationMinutes < MAX_AUTO_EXPAND_WINDOW`, then `zoomMinutes` will auto-update to match the session duration.
    - Once `sessionDurationMinutes >= MAX_AUTO_EXPAND_WINDOW`, `zoomMinutes` will default to `5.0` (rolling view) unless the user manually overrides it via the slider.

### 2. UI Layer
- **Slider Visibility:** Show slider when `sessionDurationMinutes > 0.5`.
- **Slider Range:** `min=0.5`, `max=Math.ceil(sessionDurationMinutes)`.
- **Labels:** Update labels to reflect seconds if zoom is under 1 minute (e.g., "30s" vs "0.5m").

## Verification Plan
1. **Initial Phase Test:** Verify the graph starts at a 30s window.
2. **Expansion Test:** Verify the graph automatically expands to 5m without manual input.
3. **Rolling Test:** Verify the graph stops expanding at 5m and starts scrolling.
4. **Zoom Test:** Verify the slider can zoom back in to 30s and out to full session at any point after 30s.

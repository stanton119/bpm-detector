# BPM Graph Zoomer Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a zoom slider to the BPM graph to allow toggling between a detailed rolling view and a full session overview.

**Architecture:** Modify `useBPMHistory` to retain all data and update `BPMGraph` to include a slider that controls the X-axis time window. Use React state for the zoom level and calculate the canvas `windowStart` dynamically.

**Tech Stack:** React, TypeScript, HTML5 Canvas.

---

### Task 1: Update BPM History Hook

**Files:**
- Modify: `src/hooks/useBPMHistory.ts`
- Create: `src/hooks/__tests__/useBPMHistory.test.ts`

**Step 1: Create a test for history retention**
```typescript
import { renderHook, act } from '@testing-library/react';
import { useBPMHistory } from '../useBPMHistory';
import { vi, test, expect } from 'vitest';

test('should retain history beyond maxMinutes', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBPMHistory(1)); // 1 minute limit in original hook
  
  const startTime = Date.now();
  act(() => {
    result.current.addEntry(120);
  });

  // Advance time by 2 minutes
  vi.setSystemTime(startTime + 2 * 60 * 1000);

  act(() => {
    result.current.addEntry(125);
  });

  expect(result.current.history.length).toBe(2);
  vi.useRealTimers();
});
```

**Step 2: Run test to verify it fails**
Run: `npm test src/hooks/__tests__/useBPMHistory.test.ts`
Expected: FAIL (it currently trims to 1 minute)

**Step 3: Remove trimming logic in `useBPMHistory.ts`**
Remove the filtering logic and `maxMinutes` dependency on retention.

**Step 4: Run test to verify it passes**
Run: `npm test src/hooks/__tests__/useBPMHistory.test.ts`
Expected: PASS

**Step 5: Commit**
```bash
git add src/hooks/useBPMHistory.ts src/hooks/__tests__/useBPMHistory.test.ts
git commit -m "feat: retain full session history in useBPMHistory"
```

---

### Task 2: Add Zoom State and Slider to BPMGraph

**Files:**
- Modify: `src/components/BPMGraph.tsx`

**Step 1: Add `zoomMinutes` state and slider UI**
Implement a slider that appears when `sessionDuration > 5`.

**Step 2: Update Canvas rendering logic to use `zoomMinutes`**
Calculate `windowStart` and `duration` based on `zoomMinutes` and `totalSessionTime`.

**Step 3: Commit**
```bash
git add src/components/BPMGraph.tsx
git commit -m "feat: add zoom slider to BPMGraph"
```

---

### Task 3: Styling and Polish

**Files:**
- Modify: `src/App.css`

**Step 1: Style the zoomer to match the dark theme**
Add styles for `.zoom-controls` and the range input.

**Step 2: Verify the build**
Run: `npm run build`
Expected: SUCCESS

**Step 3: Commit**
```bash
git add src/App.css
git commit -m "style: polish zoomer UI"
```

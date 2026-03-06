# BPM Graph Dynamic Window Implementation Plan

> **For Gemini:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement a tiered window evolution (30s → 5m → Full) with an adaptive zoom slider.

**Architecture:** Update `BPMGraph.tsx` to use `0.5` minutes as the starting window. Implement a `useEffect` to auto-expand the `zoomMinutes` up to `5.0` as the session grows, and then switch to a rolling window. Show the zoom slider after 30 seconds of data.

**Tech Stack:** React, TypeScript, HTML5 Canvas.

---

### Task 1: Update Default Window and Auto-Expansion

**Files:**
- Modify: `src/components/BPMGraph.tsx`

**Step 1: Set initial zoom to 0.5 and implement expansion logic**
- Change `maxMinutes` default prop to `0.5`.
- Change `zoomMinutes` initial state to `0.5`.
- Update the auto-expansion `useEffect` to follow `sessionDurationMinutes` up to `5.0` if `zoomMinutes` is at the maximum.

**Step 2: Update Slider visibility and range**
- Show slider when `sessionDurationMinutes > 0.5`.
- Set slider `min` to `0.5`.
- Set slider `step` to `0.1`.

**Step 3: Update labels**
- Format label to show "30s" if `zoomMinutes === 0.5`.

**Step 4: Commit**
```bash
git add src/components/BPMGraph.tsx
git commit -m "feat: implement 30s-5m auto-expansion and adaptive zoom slider"
```

---

### Task 2: Refine Canvas Window Rendering

**Files:**
- Modify: `src/components/BPMGraph.tsx`

**Step 1: Update effectiveDuration logic**
- Ensure `effectiveDuration` starts at `0.5 * 60 * 1000`.
- Ensure it grows to `5.0 * 60 * 1000` automatically.

**Step 2: Commit**
```bash
git add src/components/BPMGraph.tsx
git commit -m "feat: refine canvas window rendering for dynamic evolution"
```

---

### Task 3: Verification and Polish

**Step 1: Run build**
Run: `npm run build`
Expected: SUCCESS

**Step 2: Commit**
```bash
git commit -m "chore: verify build for dynamic window"
```

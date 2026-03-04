import React, { useRef, useEffect, useState } from 'react';
import type { BPMEntry } from '../hooks/useBPMHistory';

interface BPMGraphProps {
  history: BPMEntry[];
  maxMinutes?: number;
  xRayData?: { data: Float32Array, bestLag: number, minLag: number, maxLag: number } | null;
}

export const BPMGraph: React.FC<BPMGraphProps> = ({ history, maxMinutes = 0.5, xRayData }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomMinutes, setZoomMinutes] = useState(maxMinutes);

  // Calculate total session duration in minutes
  const sessionStart = history.length > 0 ? history[0].time : Date.now();
  // Round to nearest 0.1s to avoid redraws on every tiny clock tick/re-render
  const sessionDurationMinutes = Math.round((Date.now() - sessionStart) / 100) / 600;

  // Auto-expand zoomMinutes if it's already at or beyond the current session duration
  // This keeps the "Full Session" view active as new data comes in.
  // Expansion stops at 5 minutes by default, but the slider can still go beyond it.
  useEffect(() => {
    if (history.length > 0 && sessionDurationMinutes > maxMinutes) {
      // If we are in the "expanding" phase (under 5m) and the zoom is at the current max,
      // keep following the expansion.
      const isAtCurrentMax = zoomMinutes >= Math.floor(sessionDurationMinutes * 10) / 10;
      
      if (isAtCurrentMax && sessionDurationMinutes <= 5.0) {
        setZoomMinutes(sessionDurationMinutes);
      } else if (zoomMinutes >= Math.floor(sessionDurationMinutes)) {
        // Beyond 5m, only follow if at the very end (Full Session view)
        setZoomMinutes(Math.ceil(sessionDurationMinutes));
      }
    }
  }, [history.length, sessionDurationMinutes, maxMinutes, zoomMinutes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Use parent container width for responsiveness
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = 300;
    }

    const { width, height } = canvas;
    const padding = 40;
    const plotWidth = width - padding * 2;
    const plotHeight = height - padding * 2;

    ctx.clearRect(0, 0, width, height);

    // X-Ray Mode (ACF Curve) Rendering
    if (xRayData) {
      // Draw background
      ctx.fillStyle = '#1e1e1e';
      ctx.fillRect(0, 0, width, height);

      const { data, bestLag, minLag, maxLag } = xRayData;
      const numPoints = data.length;
      
      // Find max value for normalization
      let maxValue = 0.001;
      for (let i = 0; i < numPoints; i++) {
        if (data[i] > maxValue) maxValue = data[i];
      }

      // Draw ACF Curve
      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      
      for (let i = 0; i < numPoints; i++) {
        // Map lag position to X (from minLag to maxLag)
        const x = padding + (i / (numPoints - 1)) * plotWidth;
        const y = padding + (1 - data[i] / maxValue) * plotHeight;
        
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Highlight best lag
      if (bestLag >= minLag && bestLag <= maxLag) {
        const x = padding + ((bestLag - minLag) / (maxLag - minLag)) * plotWidth;
        ctx.strokeStyle = '#fff';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, height - padding);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Draw a label for the peak
        ctx.fillStyle = '#fff';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('DETECTED BEAT', x, padding - 15);
        ctx.textAlign = 'left';
      }

      // Draw axis labels
      ctx.fillStyle = '#666';
      ctx.font = '10px Arial';
      ctx.fillText('60 BPM', padding, height - 10);
      ctx.fillText('220 BPM', width - padding - 40, height - 10);
      ctx.fillText('Correlation Amplitude (Normalized)', padding, padding - 10);
      
      return;
    }

    // Normal History Rendering
    // Draw background
    ctx.fillRect(0, 0, width, height);

    // Draw Grid
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Horizontal grid (BPM)
    for (let i = 0; i <= 4; i++) {
      const y = padding + (i / 4) * plotHeight;
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      
      const bpmValue = 200 - i * 50;
      ctx.fillStyle = '#666';
      ctx.font = '10px Arial';
      ctx.fillText(bpmValue.toString(), 5, y + 3);
    }
    ctx.stroke();

    if (history.length === 0) return;

    const now = Date.now();
    const endTime = now;
    
    // Zoom logic:
    // If zoomMinutes is larger than session duration, we show the whole session.
    // Otherwise, we show the most recent zoomMinutes.
    const durationMs = Math.min(zoomMinutes, sessionDurationMinutes) * 60 * 1000;
    // However, if session duration is less than maxMinutes (initial phase), 
    // we use maxMinutes as the base window to avoid flickering/excessive scaling.
    const effectiveDuration = Math.max(durationMs, maxMinutes * 60 * 1000);
    
    const windowStart = endTime - effectiveDuration;

    // Draw Plot
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 2;
    ctx.beginPath();

    history.forEach((point, i) => {
      // Map time to X (window from windowStart to endTime)
      const x = padding + ((point.time - windowStart) / effectiveDuration) * plotWidth;
      // Map BPM to Y (0 to 200)
      const y = padding + (1 - point.bpm / 200) * plotHeight;

      // Only draw points that are within the current window
      if (x >= padding && x <= width - padding) {
        if (ctx.getLineDash().length === 0 && i > 0 && history[i-1].time < windowStart) {
            // If the previous point was outside the window, we should move to the first point inside
            ctx.moveTo(x, y);
        } else if (i === 0 || history[i-1].time < windowStart) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
    });
    ctx.stroke();

    // Add current dot
    if (history.length > 0) {
      const lastPoint = history[history.length - 1];
      const x = padding + ((lastPoint.time - windowStart) / effectiveDuration) * plotWidth;
      const y = padding + (1 - lastPoint.bpm / 200) * plotHeight;
      ctx.fillStyle = '#00ffcc';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

  }, [history, maxMinutes, zoomMinutes, sessionDurationMinutes, xRayData]);

  const showSlider = sessionDurationMinutes > 0.5;
  const isFullSession = zoomMinutes >= sessionDurationMinutes && sessionDurationMinutes > 0.5;

  const formatZoomLabel = (mins: number) => {
    if (mins <= 0.5) return '30 Seconds';
    if (mins < 1) return `${Math.round(mins * 60)} Seconds`;
    return `${mins.toFixed(1)} Minutes`;
  };

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '20px auto' }}>
      <canvas ref={canvasRef} style={{ width: '100%', borderRadius: '8px' }} />
      {showSlider && (
        <div className="zoom-controls">
          <label className="zoom-label">
            {isFullSession ? 'Full Session Overview' : `Viewing Last ${formatZoomLabel(zoomMinutes)}`}
          </label>
          <input
            type="range"
            min={0.5}
            max={Math.max(0.5, sessionDurationMinutes)}
            step={0.1}
            value={zoomMinutes}
            onChange={(e) => setZoomMinutes(Number(e.target.value))}
            className="zoom-slider"
          />
        </div>
      )}
    </div>
  );
};

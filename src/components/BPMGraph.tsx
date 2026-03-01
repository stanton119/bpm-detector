import React, { useRef, useEffect } from 'react';
import { BPMEntry } from '../hooks/useBPMHistory';

interface BPMGraphProps {
  history: BPMEntry[];
  maxMinutes?: number;
}

export const BPMGraph: React.FC<BPMGraphProps> = ({ history, maxMinutes = 5 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    // Draw background
    ctx.fillStyle = '#1e1e1e';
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
    const startTime = history.length > 0 ? Math.min(history[0].time, now - maxMinutes * 60 * 1000) : now;
    const endTime = now;
    const duration = Math.max(now - history[0].time, maxMinutes * 60 * 1000);
    const windowStart = endTime - duration;

    // Draw Plot
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 2;
    ctx.beginPath();

    history.forEach((point, i) => {
      // Map time to X (window from windowStart to endTime)
      const x = padding + ((point.time - windowStart) / duration) * plotWidth;
      // Map BPM to Y (0 to 200)
      const y = padding + (1 - point.bpm / 200) * plotHeight;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    // Add current dot
    if (history.length > 0) {
      const lastPoint = history[history.length - 1];
      const x = padding + ((lastPoint.time - windowStart) / duration) * plotWidth;
      const y = padding + (1 - lastPoint.bpm / 200) * plotHeight;
      ctx.fillStyle = '#00ffcc';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

  }, [history, maxMinutes]);

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '20px auto' }}>
      <canvas ref={canvasRef} style={{ width: '100%', borderRadius: '8px' }} />
    </div>
  );
};

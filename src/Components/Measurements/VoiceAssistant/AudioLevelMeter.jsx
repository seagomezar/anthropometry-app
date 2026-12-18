import React, { useEffect, useRef } from 'react';

const BAR_COUNT = 9;
const WEIGHTS = [0.42, 0.68, 0.88, 1.0, 0.92, 1.0, 0.82, 0.62, 0.38];

/**
 * Code-first <canvas> live acoustic level meter driven purely by real microphone RMS amplitude.
 * Remains completely still when level is 0 (no decorative idle motion).
 */
export const AudioLevelMeter = ({ level = 0, active = false, width = 76, height = 24 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetWidth = Math.round(width * dpr);
    const targetHeight = Math.round(height * dpr);
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const gap = 3;
    const barWidth = Math.max(3, Math.floor((width - gap * (BAR_COUNT - 1)) / BAR_COUNT));
    const totalBarsWidth = barWidth * BAR_COUNT + gap * (BAR_COUNT - 1);
    const startX = Math.floor((width - totalBarsWidth) / 2);
    const clamped = active ? Math.max(0, Math.min(1, level)) : 0;

    for (let i = 0; i < BAR_COUNT; i++) {
      const scaled = clamped * WEIGHTS[i];
      const barHeight = Math.max(3, Math.round(scaled * (height - 4)) + 3);
      const x = startX + i * (barWidth + gap);
      const y = Math.round((height - barHeight) / 2);

      ctx.fillStyle =
        clamped > 0.12
          ? '#c29b38' // Antique brass when voice energy is active
          : active
            ? 'rgba(27, 59, 43, 0.45)'
            : 'rgba(66, 72, 67, 0.28)';

      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, [level, active, width, height]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};

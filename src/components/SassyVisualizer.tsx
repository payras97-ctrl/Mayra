/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { ConnectionState } from '../types';

interface SassyVisualizerProps {
  state: ConnectionState;
}

export const SassyVisualizer: React.FC<SassyVisualizerProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let phase = 0;
    let particles: Array<{ x: number; y: number; r: number; speed: number; angle: number; color: string }> = [];

    // Initialize decorative ambient particles
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * 300 - 150,
        y: Math.random() * 300 - 150,
        r: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.3 + 0.1,
        angle: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? 'rgba(236, 72, 153, 0.4)' : 'rgba(6, 182, 212, 0.4)' // Pink or Cyan
      });
    }

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 300;
      canvas.height = canvas.parentElement?.clientHeight || 300;
    };
    resize();

    window.addEventListener('resize', resize);

    const drawRing = (cx: number, cy: number, radius: number, glowColor: string, strokeColor: string, lineWidth: number, isAnimated = true) => {
      ctx.save();
      ctx.shadowBlur = isAnimated ? 20 + Math.sin(phase * 2) * 5 : 10;
      ctx.shadowColor = glowColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawWave = (cx: number, cy: number, radius: number, amplitude: number, frequency: number, color: string) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;

      const numPoints = 120;
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        // Modulate distance with sine phase
        const waveOffset = Math.sin(theta * frequency + phase * 4) * amplitude;
        const currentRadius = radius + waveOffset;
        const x = cx + Math.cos(theta) * currentRadius;
        const y = cy + Math.sin(theta) * currentRadius;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.stroke();
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const minDim = Math.min(canvas.width, canvas.height);
      const baseRadius = minDim * 0.28;

      phase += 0.02;

      // Render starfield particles
      ctx.save();
      ctx.translate(cx, cy);
      particles.forEach((p) => {
        // Spiral outer motion
        p.angle += p.speed * 0.02;
        const drift = Math.sin(phase) * 10;
        const px = Math.cos(p.angle) * (baseRadius * 1.5 + drift) + p.x * 0.1;
        const py = Math.sin(p.angle) * (baseRadius * 1.5 + drift) + p.y * 0.1;

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      });
      ctx.restore();

      switch (state) {
        case 'disconnected':
          // Sleek inactive pulsing dark amber/maroon
          drawRing(cx, cy, baseRadius, '#3f1523', 'rgba(120, 20, 50, 0.4)', 2, false);
          drawRing(cx, cy, baseRadius + 15, '#24081c', 'rgba(80, 10, 40, 0.2)', 1, false);
          break;

        case 'connecting':
          // Spiraling spinning cyan rings
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(phase * 2);
          ctx.translate(-cx, -cy);
          drawRing(cx, cy, baseRadius, 'rgba(6, 182, 212, 0.8)', 'rgba(6, 182, 212, 0.5)', 3);
          drawRing(cx, cy, baseRadius - 10, 'rgba(236, 72, 153, 0.6)', 'rgba(236, 72, 153, 0.3)', 1);
          ctx.restore();
          break;

        case 'idle':
          // Breathing warm pink-golden gradient aura
          const scale = 1 + Math.sin(phase) * 0.03;
          drawRing(cx, cy, baseRadius * scale, 'rgba(244, 63, 94, 0.8)', 'rgba(244, 63, 94, 0.4)', 3);
          drawRing(cx, cy, (baseRadius + 12) * scale, 'rgba(236, 72, 153, 0.4)', 'rgba(236, 72, 153, 0.15)', 1);
          break;

        case 'listening':
          // Multi-layer high-frequency sine ripples (Cyan/Magenta)
          drawWave(cx, cy, baseRadius, 8, 8, 'rgba(236, 72, 153, 0.9)'); // Pink
          drawWave(cx, cy, baseRadius - 12, 5, 12, 'rgba(6, 182, 212, 0.8)'); // Cyan
          // Subtle breathing core
          drawRing(cx, cy, baseRadius * (1 + Math.sin(phase * 1.5) * 0.05), 'rgba(244, 63, 94, 0.5)', 'rgba(244, 63, 94, 0.2)', 1);
          break;

        case 'speaking':
          // Broad, sweeping low-frequency melodic curves indicating vocal speech
          const speakScale = 1 + Math.abs(Math.sin(phase * 5)) * 0.08;
          drawWave(cx, cy, baseRadius, 14, 4, 'rgba(244, 63, 94, 0.95)'); // Soft Rose
          drawWave(cx, cy, baseRadius + 10, 10, 6, 'rgba(236, 72, 153, 0.7)'); // Hot Pink
          drawRing(cx, cy, baseRadius - 15, 'rgba(6, 182, 212, 0.7)', 'rgba(6, 182, 212, 0.4)', 2); // Core cyan stabilizer
          break;

        case 'error':
          // Agitated red spiky rings
          drawWave(cx, cy, baseRadius, 6, 24, 'rgba(239, 68, 68, 0.9)');
          drawRing(cx, cy, baseRadius + 8, 'rgba(239, 68, 68, 0.4)', 'rgba(239, 68, 68, 0.2)', 1, false);
          break;
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [state]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
    </div>
  );
};

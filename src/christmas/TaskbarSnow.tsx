'use client';

import React, { useEffect, useRef } from 'react';
import { useChristmas } from './ChristmasContext';
import { useReducedMotion, useViewport } from './hooks';
import { TASKBAR_HEIGHT } from './stageLayout';
import { PALETTE } from './palette';

const PIXEL = 2;
const OVERHANG = 24; // Altura sobre la barra desde la que cae la nieve
const FRAME_MS = 50; // 20 fps: suficiente para el look retro y ligero en móviles

type Flake = { x: number; y: number; speed: number; drift: number; size: number };

/** Nieve pixelada sobre la barra de tareas. Es decorativa y nunca captura clics. */
export const TaskbarSnow = () => {
  const { inSeason } = useChristmas();
  const viewport = useViewport();
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportWidth = viewport?.width ?? 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!inSeason || !canvas || !ctx || viewportWidth === 0) return;

    const width = Math.ceil(viewportWidth / PIXEL);
    const height = (TASKBAR_HEIGHT + OVERHANG) / PIXEL;
    const edge = OVERHANG / PIXEL;
    canvas.width = width;
    canvas.height = height;

    const drawBank = () => {
      // Capa acumulada en el borde superior de la barra
      ctx.fillStyle = PALETTE.white;
      for (let x = 0; x < width; x += 1) {
        const depth = Math.round(1.4 + Math.sin(x * 0.11) * 0.8 + Math.sin(x * 0.037 + 2) * 0.8);
        if (depth > 0) ctx.fillRect(x, edge - depth, 1, depth + 1);
      }
    };

    if (reducedMotion) {
      drawBank();
      return;
    }

    const flakes: Flake[] = Array.from({ length: Math.min(70, Math.round(width / 9)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: 0.15 + Math.random() * 0.3,
      drift: Math.random() * Math.PI * 2,
      size: Math.random() < 0.25 ? 2 : 1,
    }));

    let frame = 0;
    let last = 0;
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (now - last < FRAME_MS) return;
      last = now;
      ctx.clearRect(0, 0, width, height);
      drawBank();
      flakes.forEach((flake) => {
        flake.y += flake.speed;
        flake.drift += 0.05;
        flake.x = (flake.x + Math.sin(flake.drift) * 0.2 + width) % width;
        if (flake.y > height) {
          flake.y = -flake.size;
          flake.x = Math.random() * width;
        }
        ctx.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
      });
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [inSeason, viewportWidth, reducedMotion]);

  if (!inSeason) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="taskbar-snow"
      className="pixelated absolute left-0 bottom-0 w-full pointer-events-none"
      style={{ height: TASKBAR_HEIGHT + OVERHANG, imageRendering: 'pixelated' }}
    />
  );
};

'use client';

import React, { useEffect, useRef, type RefObject } from 'react';
import type { StarPhase } from './starReducer';
import { PALETTE } from './palette';
import type { getStage } from './stageLayout';

const PIXEL = 3; // Cada píxel del lienzo ocupa 3 px en pantalla
const MAX_PARTICLES = 140;

type Particle = { x: number; y: number; vx: number; vy: number; life: number; decay: number; color: string };

type StarSkyProps = {
  phase: StarPhase;
  duration: number;
  width: number;
  height: number;
  stage: ReturnType<typeof getStage>;
  reducedMotion: boolean;
  jandyRef: RefObject<HTMLDivElement | null>;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Cielo, caída e impacto dibujados en un canvas de baja resolución.
 * Mueve también a Jandy (elemento DOM) para que caiga aferrado a la estrella.
 */
export const StarSky = ({ phase, duration, width, height, stage, reducedMotion, jandyRef }: StarSkyProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clockRef = useRef({ phase, duration, startedAt: 0 });
  const { x: landingX, y: landingY } = stage.star;
  const actorWidth = stage.actor.width;
  const actorHeight = stage.actor.height;

  useEffect(() => {
    clockRef.current = { phase, duration, startedAt: performance.now() };
  }, [phase, duration]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const w = Math.ceil(width / PIXEL);
    const h = Math.ceil(height / PIXEL);
    canvas.width = w;
    canvas.height = h;

    // Tres capas de estrellas: las cercanas son más brillantes y se desplazan más
    const stars = Array.from({ length: Math.min(220, Math.round((w * h) / 500)) }, () => {
      const depth = Math.floor(Math.random() * 3);
      return { x: Math.random() * w, y: Math.random() * h, depth, twinkle: Math.random() * Math.PI * 2 };
    });
    const particles: Particle[] = [];
    let burstDone = false;

    const origin = { x: w * 0.1, y: h * 0.12 };
    const target = { x: landingX / PIXEL, y: landingY / PIXEL };
    const positionAt = (t: number) => {
      const eased = Math.pow(clamp01(t), 1.9); // Velocidad progresiva
      return {
        x: origin.x + (target.x - origin.x) * eased,
        y: origin.y + (target.y - origin.y) * Math.pow(eased, 1.15),
        scale: 1 + eased * 8,
      };
    };

    const square = (x: number, y: number, size: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), Math.ceil(size), Math.ceil(size));
    };

    const drawStar = (x: number, y: number, size: number) => {
      square(x, y, size * 1.2, PALETTE.star);
      ctx.fillStyle = PALETTE.starLight;
      const arm = Math.round(size * 1.6);
      ctx.fillRect(Math.round(x) - arm, Math.round(y), arm * 2 + 1, 1);
      ctx.fillRect(Math.round(x), Math.round(y) - arm, 1, arm * 2 + 1);
      square(x, y, size * 0.7, PALETTE.white);
    };

    const spawn = (x: number, y: number, vx: number, vy: number, decay: number) => {
      if (particles.length >= MAX_PARTICLES) return;
      const colors = [PALETTE.white, PALETTE.starLight, PALETTE.star, PALETTE.pink];
      particles.push({ x, y, vx, vy, life: 1, decay, color: colors[Math.floor(Math.random() * colors.length)] });
    };

    let frame = 0;
    let last = performance.now();
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      const clock = clockRef.current;
      const progress = clamp01((now - clock.startedAt) / clock.duration);
      const impact = clock.phase === 'star_impact';

      let skyAlpha = 1;
      if (clock.phase === 'space_transition') skyAlpha = clamp01(progress * 1.6);
      if (impact) skyAlpha = clamp01(1 - (progress - 0.25) / 0.75);

      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);

      // Bandas planas de color en lugar de un degradado suave
      ctx.globalAlpha = skyAlpha;
      const band = Math.ceil(h / PALETTE.sky.length);
      PALETTE.sky.forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, index * band, w, band);
      });

      stars.forEach((star) => {
        const drift = reducedMotion ? 0 : (now / 1000) * (star.depth + 1) * 0.7;
        const glow = reducedMotion ? 1 : 0.65 + Math.sin(now / 400 + star.twinkle) * 0.35;
        ctx.globalAlpha = skyAlpha * glow;
        ctx.fillStyle = PALETTE.skyStars[star.depth];
        const size = star.depth === 2 ? 2 : 1;
        ctx.fillRect(Math.round((star.x + drift) % w), Math.round(star.y), size, size);
      });

      if (clock.phase === 'space_transition') {
        // La estrella se distingue a lo lejos
        ctx.globalAlpha = clamp01((progress - 0.4) * 3);
        drawStar(origin.x, origin.y, 1.5 + (reducedMotion ? 0 : Math.sin(now / 180) * 0.5));
      }

      if (clock.phase === 'star_approaching') {
        if (reducedMotion) {
          ctx.globalAlpha = progress;
          drawStar(target.x, target.y, 9);
        } else {
          // Estela: posiciones anteriores cada vez más pequeñas y transparentes
          for (let i = 22; i >= 1; i -= 1) {
            const past = positionAt(progress - i * 0.016);
            ctx.globalAlpha = (1 - i / 23) * 0.85;
            square(past.x, past.y, Math.max(1, past.scale * (1 - i / 26)), i < 8 ? PALETTE.starLight : PALETTE.star);
          }
          const current = positionAt(progress);
          ctx.globalAlpha = 1;
          drawStar(current.x, current.y, current.scale + Math.sin(now / 60));
          spawn(current.x, current.y, (Math.random() - 0.8) * 0.7, (Math.random() - 0.8) * 0.7, 0.02);

          const jandy = jandyRef.current;
          if (jandy) {
            const scale = 0.25 + ((current.scale - 1) / 8) * 0.75;
            const x = current.x * PIXEL - actorWidth / 2 - 34 * scale;
            const y = current.y * PIXEL - actorHeight / 2 - 40 * scale;
            jandy.style.opacity = '1';
            jandy.style.transform = `translate(${x}px, ${y}px) rotate(${18 + Math.sin(now / 90) * 8}deg) scale(${scale})`;
          }
        }
      }

      if (impact && !reducedMotion) {
        if (!burstDone) {
          burstDone = true;
          for (let i = 0; i < 60; i += 1) {
            const angle = Math.PI + Math.random() * Math.PI; // Solo hacia arriba
            const speed = 0.4 + Math.random() * 1.6;
            spawn(target.x, target.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.009 + Math.random() * 0.01);
          }
        }
        // Anillo delicado de luz
        const radius = progress * 48;
        for (let i = 0; i < 40; i += 1) {
          const angle = (i / 40) * Math.PI * 2;
          ctx.globalAlpha = (1 - progress) * 0.8;
          square(target.x + Math.cos(angle) * radius, target.y + Math.sin(angle) * radius * 0.5, 2, PALETTE.starLight);
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += 0.008 * step;
        p.life -= p.decay * step;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        square(p.x, p.y, p.life > 0.5 ? 2 : 1, p.color);
      }
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [width, height, landingX, landingY, actorWidth, actorHeight, reducedMotion, jandyRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

'use client';

import React from 'react';
import { PixelStar } from './PixelStar';
import { STAR_SIZE } from './stageLayout';

const SPARKS = Array.from({ length: 8 }, (_, index) => index);

type FallenStarProps = {
  x: number;
  y: number;
  label: string;
  interactive: boolean;
  /** Copa del árbol: al definirla, la estrella se ilumina y viaja hasta allí */
  target?: { x: number; y: number };
  /** Ya descansa en la copa del árbol fijo del escritorio */
  settled?: boolean;
  scale?: number;
  onDiscover: () => void;
};

export const FallenStar = ({ x, y, label, interactive, target, settled = false, scale = 1, onDiscover }: FallenStarProps) => {
  const position = target ?? { x, y };
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!interactive}
      onClick={(event) => {
        event.stopPropagation();
        onDiscover();
      }}
      data-testid="fallen-star"
      className={`fallen-star absolute left-0 top-0 p-0 border-0 bg-transparent ${
        interactive ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      } ${settled ? 'fallen-star-settled' : target ? 'fallen-star-rising' : ''}`}
      style={{
        width: STAR_SIZE,
        height: STAR_SIZE,
        transform: `translate(${position.x - STAR_SIZE / 2}px, ${position.y - STAR_SIZE / 2}px) scale(${scale})`,
      }}
    >
      {interactive && <span aria-hidden="true" className="fallen-star-ring" />}
      {SPARKS.map((index) => (
        <span
          key={index}
          aria-hidden="true"
          className="fallen-star-spark"
          style={{ '--spark-angle': `${index * 45}deg`, animationDelay: `${index * -0.3}s` } as React.CSSProperties}
        />
      ))}
      <PixelStar className="fallen-star-body relative block w-full h-full" />
    </button>
  );
};

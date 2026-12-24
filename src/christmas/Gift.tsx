import React from 'react';
import { PixelArt } from './PixelArt';
import { PALETTE } from './palette';

const CLOSED = [
  '..##....##..',
  '.#RR#..#RR#.',
  '.#RRR##RRR#.',
  '############',
  '#BBBBRRBBBB#',
  '#BBBBRRBBBB#',
  '############',
  '.#BBBRRBBB#.',
  '.#BBBRRBBB#.',
  '.#BBBRRBBB#.',
  '.#BBBRRBBB#.',
  '.##########.',
];

const OPENED = [
  '............',
  '..W......W..',
  '.....W......',
  '...W....W...',
  '......W.....',
  '............',
  '############',
  '.#kkkkkkkk#.',
  '.#BBBRRBBB#.',
  '.#BBBRRBBB#.',
  '.#BBBRRBBB#.',
  '.##########.',
];

const WRAPS = [
  { box: PALETTE.red, ribbon: PALETTE.star },
  { box: PALETTE.blue, ribbon: PALETTE.white },
  { box: PALETTE.pink, ribbon: PALETTE.red },
  { box: PALETTE.star, ribbon: PALETTE.red },
  { box: PALETTE.white, ribbon: PALETTE.blue },
  { box: PALETTE.lilac, ribbon: PALETTE.starLight },
];

type GiftProps = {
  index: number;
  x: number;
  y: number;
  size: number;
  /** Altura desde la que cae; 0 si ya estaba en el suelo */
  dropFrom: number;
  opened: boolean;
  interactive: boolean;
  label: string;
  onOpen: () => void;
};

/** Caja de regalo: cae del árbol, rebota y espera a que la abran. */
export const Gift = ({ index, x, y, size, dropFrom, opened, interactive, label, onOpen }: GiftProps) => {
  const wrap = WRAPS[index % WRAPS.length];
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!interactive}
      onClick={onOpen}
      data-testid="christmas-gift"
      className={`christmas-gift absolute p-0 border-0 bg-transparent ${dropFrom > 0 ? 'christmas-gift-falling' : ''} ${
        interactive ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      }`}
      style={{ left: x, top: y, width: size, height: size, '--gift-drop': `${-dropFrom}px` } as React.CSSProperties}
    >
      <span
        className={`block w-full h-full ${interactive && !opened ? 'christmas-gift-waiting' : ''}`}
        style={{ animationDelay: `${index * 0.25}s` }}
      >
        <PixelArt
          rows={opened ? OPENED : CLOSED}
          colors={{
            '#': PALETTE.outline,
            B: wrap.box,
            R: wrap.ribbon,
            W: PALETTE.starLight,
            k: PALETTE.trunkDark,
          }}
          className="block w-full h-full"
        />
      </span>
    </button>
  );
};

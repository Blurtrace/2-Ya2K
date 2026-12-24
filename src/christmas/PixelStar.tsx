import React from 'react';
import { PixelArt } from './PixelArt';
import { PALETTE } from './palette';

const STAR_ROWS = [
  '.......#.......',
  '......#L#......',
  '......#L#......',
  '.....#LLY#.....',
  '.....#LYY#.....',
  '######LYY######',
  '#LLLLLLYYYYYYO#',
  '.#LLWWLYYYYYO#.',
  '..##LLLYYYO##..',
  '....#LYYYO#....',
  '...#LLYYYYO#...',
  '...#LYY#YYO#...',
  '..#LYY#.#YYO#..',
  '..#Y##...##O#..',
  '..##.......##..',
];

const STAR_COLORS = {
  '#': PALETTE.outline,
  W: PALETTE.white,
  L: PALETTE.starLight,
  Y: PALETTE.star,
  O: PALETTE.starShade,
};

export const PixelStar = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <PixelArt rows={STAR_ROWS} colors={STAR_COLORS} className={className} style={style} />
);

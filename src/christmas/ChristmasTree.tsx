import React from 'react';
import { PixelArt } from './PixelArt';
import { PALETTE } from './palette';

const COLS = 47;
const CENTER = 23;
/** Cada piso del árbol: fila inicial, número de filas y medio ancho inicial y final */
const TIERS = [
  { top: 0, rows: 14, from: 1, to: 11 },
  { top: 12, rows: 15, from: 5, to: 17 },
  { top: 25, rows: 17, from: 9, to: 22 },
];
const TREE_ROWS = 50;

export const TREE_RATIO = COLS / TREE_ROWS;

const LIGHTS: { x: number; y: number; color: string }[] = [
  [23, 7, PALETTE.red], [19, 11, PALETTE.star], [27, 11, PALETTE.blue],
  [16, 21, PALETTE.pink], [23, 19, PALETTE.star], [30, 22, PALETTE.red], [11, 24, PALETTE.blue], [35, 25, PALETTE.star],
  [12, 34, PALETTE.star], [19, 32, PALETTE.red], [27, 33, PALETTE.blue], [34, 35, PALETTE.pink],
  [7, 39, PALETTE.red], [16, 39, PALETTE.blue], [24, 39, PALETTE.pink], [31, 40, PALETTE.star], [40, 39, PALETTE.red],
].map(([x, y, color]) => ({ x: x as number, y: y as number, color: color as string }));

const buildTree = (): string[] => {
  const grid = Array.from({ length: TREE_ROWS }, () => Array<string>(COLS).fill('.'));

  // Tronco
  for (let y = 42; y < TREE_ROWS; y += 1) {
    for (let dx = -4; dx <= 4; dx += 1) {
      grid[y][CENTER + dx] = Math.abs(dx) === 4 || y === TREE_ROWS - 1 ? '#' : dx > 1 ? 't' : 'T';
    }
  }

  // Los pisos superiores se dibujan al final para solaparse sobre los inferiores
  [...TIERS].reverse().forEach((tier) => {
    for (let row = 0; row < tier.rows; row += 1) {
      const half = Math.round(tier.from + ((tier.to - tier.from) * row) / (tier.rows - 1));
      const y = tier.top + row;
      const lastRow = row === tier.rows - 1;
      for (let dx = -half; dx <= half; dx += 1) {
        const outline = Math.abs(dx) === half || lastRow || (tier.top === 0 && row === 0);
        const snow = row === tier.rows - 2 && (dx + half) % 5 < 3;
        const texture = (dx * 3 + row * 5) % 11 === 0;
        grid[y][CENTER + dx] = outline
          ? '#'
          : snow
          ? 'W'
          : dx > half * 0.45
          ? 'd'
          : dx < -half * 0.35 || texture
          ? 'l'
          : 'g';
      }
    }
  });
  return grid.map((row) => row.join(''));
};

const TREE_PIXELS = buildTree();
const TREE_COLORS = {
  '#': PALETTE.outline,
  W: PALETTE.white,
  g: PALETTE.green,
  l: PALETTE.greenLight,
  d: PALETTE.greenDark,
  T: PALETTE.trunk,
  t: PALETTE.trunkDark,
};

type ChristmasTreeProps = {
  height: number;
  label: string;
  /** De 0 (apagado) a 1 (todas las luces encendidas) */
  power: number;
};

/** Árbol en píxeles; la copa queda libre para la estrella que cayó en ECOS. */
export const ChristmasTree = ({ height, label, power }: ChristmasTreeProps) => (
  <div
    role="img"
    aria-label={label}
    className="christmas-tree relative"
    style={{ height, width: height * TREE_RATIO, filter: `brightness(${0.6 + power * 0.4})` }}
  >
    <PixelArt rows={TREE_PIXELS} colors={TREE_COLORS} className="absolute inset-0 w-full h-full" />
    <svg
      viewBox={`0 0 ${COLS} ${TREE_ROWS}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full"
    >
      {LIGHTS.map((light, index) => {
        // Orden salteado para que se enciendan repartidas por todo el árbol
        const lit = (index * 7) % LIGHTS.length < Math.round(power * LIGHTS.length);
        const color = lit ? light.color : PALETTE.lightOff;
        return (
        <g key={`${light.x}-${light.y}`} className={lit ? 'tree-light' : undefined} style={{ animationDelay: `${(index % 4) * -0.5}s` }}>
          <rect x={light.x - 1} y={light.y - 1} width={3} height={3} fill={PALETTE.outline} />
          <rect x={light.x - 1} y={light.y} width={3} height={1} fill={color} />
          <rect x={light.x} y={light.y - 1} width={1} height={3} fill={color} />
          {lit && <rect x={light.x} y={light.y} width={1} height={1} fill={PALETTE.white} />}
        </g>
        );
      })}
    </svg>
  </div>
);

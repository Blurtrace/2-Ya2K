import React from 'react';

type PixelArtProps = {
  rows: string[];
  colors: Record<string, string>;
  className?: string;
  style?: React.CSSProperties;
};

/** Dibuja una matriz de caracteres como SVG de píxeles nítidos ('.' es transparente). */
export const PixelArt = ({ rows, colors, className, style }: PixelArtProps) => (
  <svg
    viewBox={`0 0 ${rows[0].length} ${rows.length}`}
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
    style={style}
  >
    {rows.flatMap((row, y) =>
      Array.from(row.matchAll(/([^.])\1*/g), (run) => (
        <rect key={`${run.index}-${y}`} x={run.index} y={y} width={run[0].length} height={1} fill={colors[run[1]]} />
      ))
    )}
  </svg>
);

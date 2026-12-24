// Genera public/guides/jandy-poses.png a partir de la lámina de referencia de Jandy.
// Uso: node scripts/make-jandy-sprite.mjs [ruta/a/jandy-guide.png]
import sharp from 'sharp';

const SOURCE = process.argv[2] ?? 'output/guides/jandy-guide.png';
const OUTPUT = 'public/guides/jandy-poses.png';

const GRID = 4.5; // Tamaño en px de cada "píxel" dibujado en la referencia
const COLS = 384; // 4 poses de 96 columnas
const ROWS = 128;
const LIFT = 8; // Filas que sube el dibujo para que los pies coincidan con TATA y COOKY
const SCALE = 4;

const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (info.width !== COLS * GRID || info.height !== ROWS * GRID) {
  throw new Error(`Se esperaba ${COLS * GRID}x${ROWS * GRID} y llegó ${info.width}x${info.height}`);
}

// Toma el centro de cada celda y elimina el halo semitransparente
const out = Buffer.alloc(COLS * ROWS * 4);
for (let row = 0; row < ROWS - LIFT; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    const x = Math.floor((col + 0.5) * GRID);
    const y = Math.floor((row + LIFT + 0.5) * GRID);
    const from = (y * info.width + x) * 4;
    if (data[from + 3] < 128) continue;
    const to = (row * COLS + col) * 4;
    data.copy(out, to, from, from + 3);
    out[to + 3] = 255;
  }
}

await sharp(out, { raw: { width: COLS, height: ROWS, channels: 4 } })
  .resize(COLS * SCALE, ROWS * SCALE, { kernel: 'nearest' })
  .png({ compressionLevel: 9 }) // Sin paleta reducida: alteraba el tono de piel
  .toFile(OUTPUT);
console.log(`Creado ${OUTPUT}`);

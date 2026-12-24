/** Geometría del escenario, calculada solo a partir del tamaño de la pantalla. */
export const TASKBAR_HEIGHT = 28;
export const STAR_SIZE = 60;
const GAP = 6;

export type Rect = { x: number; y: number; width: number; height: number };

export const getStage = (width: number, height: number) => {
  const compact = width <= 768;
  const actor = compact ? { width: 54, height: 72 } : { width: 78, height: 104 };
  const half = STAR_SIZE / 2;

  // Deja sitio a Jandy (izquierda) y a TATA y COOKY (derecha)
  const maxX = width - half - 2 * actor.width - 3 * GAP;
  const minX = half + actor.width + 2 * GAP;
  const starX = Math.round(Math.max(minX, Math.min(maxX, width * 0.62)));
  const ground = height - TASKBAR_HEIGHT;

  return {
    compact,
    actor,
    ground,
    star: { x: starX, y: ground - half - 4 },
    jandyX: starX - half - GAP - actor.width,
    tata: { home: width - 2 * actor.width - 2 * GAP, near: starX + half + GAP },
    cooky: { home: width - actor.width - GAP, near: starX + half + 2 * GAP + actor.width },
  };
};

export const getRevealLayout = (width: number, height: number) => {
  const usable = height - TASKBAR_HEIGHT;
  const sideBySide = width > 768 || (width > usable && width >= 560);
  const treeHeight = Math.round(
    sideBySide ? Math.min(usable * 0.72, 460) : Math.min(usable * 0.44, 320)
  );
  return {
    sideBySide,
    treeHeight,
    treeX: Math.round(sideBySide ? width * 0.29 : width / 2),
    treeTop: Math.round(sideBySide ? (usable - treeHeight) / 2 + 12 : 48),
  };
};

/** Lugar permanente del árbol: de pie sobre la barra de tareas, entre Paint y la guía. */
export const getDesktopTree = (width: number, height: number, ratio: number) => {
  const usable = height - TASKBAR_HEIGHT;
  const compact = width <= 768;
  const treeHeight = Math.round(compact ? Math.min(usable * 0.3, 190) : Math.min(usable * 0.45, 320));
  const treeX = compact ? width - (treeHeight * ratio) / 2 - 8 : width * 0.56;
  return { treeHeight, treeX: Math.round(treeX), treeTop: usable - treeHeight };
};

type DesktopTree = ReturnType<typeof getDesktopTree>;

/** Puestos de los tres guías junto al árbol fijo. */
export const getTreeGuides = (
  width: number,
  stage: ReturnType<typeof getStage>,
  tree: DesktopTree,
  ratio: number
) => {
  const actor = stage.actor.width;
  const half = (tree.treeHeight * ratio) / 2;
  if (stage.compact) return { tata: 2, cooky: 2 + actor, jandy: 2 + 2 * actor, flipped: false };
  const right = Math.min(tree.treeX + half + GAP, width - 2 * actor - 2 * GAP);
  return { jandy: tree.treeX - half - GAP - actor, tata: right, cooky: right + actor + GAP, flipped: true };
};

/** Dónde queda cada regalo: una fila en escritorio, dos filas de tres en móvil. */
export const getGiftSpots = (width: number, stage: ReturnType<typeof getStage>, tree: DesktopTree) => {
  const size = 46;
  const perRow = stage.compact ? 3 : 6;
  const step = stage.compact ? 54 : 49;
  const rowWidth = step * (perRow - 1) + size;
  const left = Math.max(4, Math.min(width - rowWidth - 4, tree.treeX - rowWidth / 2));
  // El orden mezclado hace que no caigan en fila de izquierda a derecha
  return [2, 4, 0, 5, 1, 3].map((slot) => ({
    x: Math.round(left + (slot % perRow) * step),
    y: stage.ground - size - (stage.compact && slot < 3 ? size + 2 : 0),
    size,
  }));
};

export const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

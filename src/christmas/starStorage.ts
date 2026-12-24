const STORAGE_KEY = 'ECOS_CHRISTMAS_STAR_V1';

export type StarProgress = { seen: boolean; discovered: boolean; fallen: number; opened: number[] };

const MAX_GIFTS = 6;

export const loadStarProgress = (): StarProgress => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    const fallen = Number.isInteger(parsed?.fallen) ? Math.max(0, Math.min(MAX_GIFTS, parsed.fallen)) : 0;
    const opened: unknown[] = Array.isArray(parsed?.opened) ? parsed.opened : [];
    return {
      seen: parsed?.seen === true,
      discovered: parsed?.discovered === true,
      fallen,
      opened: [...new Set(opened)].filter(
        (index): index is number => Number.isInteger(index) && (index as number) >= 0 && (index as number) < fallen
      ),
    };
  } catch {
    return { seen: false, discovered: false, fallen: 0, opened: [] };
  }
};

export const saveStarProgress = (progress: StarProgress): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Sin almacenamiento disponible, la experiencia funciona pero no se recuerda
  }
};

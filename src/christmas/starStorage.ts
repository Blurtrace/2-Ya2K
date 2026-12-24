const STORAGE_KEY = 'ECOS_CHRISTMAS_STAR_V1';

export type StarProgress = { seen: boolean; discovered: boolean };

export const loadStarProgress = (): StarProgress => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { seen: parsed?.seen === true, discovered: parsed?.discovered === true };
  } catch {
    return { seen: false, discovered: false };
  }
};

export const saveStarProgress = (progress: StarProgress): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Sin almacenamiento disponible, la experiencia funciona pero no se recuerda
  }
};

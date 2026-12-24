/** Temporada navideña de ECOS: del 1 de diciembre al 6 de enero, hora de Bogotá (UTC-5 fijo). */
const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;

export const isChristmasSeason = (timestampMs: number): boolean => {
  const bogota = new Date(timestampMs - BOGOTA_OFFSET_MS);
  const month = bogota.getUTCMonth();
  return month === 11 || (month === 0 && bogota.getUTCDate() <= 6);
};

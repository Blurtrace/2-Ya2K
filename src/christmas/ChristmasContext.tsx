'use client';

import React, { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { initialStarState, starReducer, type StarAction, type StarState } from './starReducer';
import { loadStarProgress, saveStarProgress } from './starStorage';
import { isChristmasSeason } from './season';

type ChristmasContextValue = {
  star: StarState;
  dispatchStar: React.Dispatch<StarAction>;
  inSeason: boolean;
};

const ChristmasContext = createContext<ChristmasContextValue | null>(null);

/** Estado de la edición navideña, separado del reducer del sistema operativo. */
export const ChristmasProvider = ({ children }: { children: ReactNode }) => {
  const [star, dispatchStar] = useReducer(starReducer, initialStarState);
  const [inSeason, setInSeason] = useState(false);

  useEffect(() => {
    dispatchStar({ type: 'HYDRATE', ...loadStarProgress() });

    // La fecha la decide el servidor; si no responde, se usa el reloj local
    let cancelled = false;
    fetch('/api/time')
      .then((response) => response.json())
      .then((data) => Number(data.serverTime) || Date.now())
      .catch(() => Date.now())
      .then((now) => {
        if (!cancelled) setInSeason(isChristmasSeason(now));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { hydrated, seen, discovered, fallen, opened } = star;
  useEffect(() => {
    if (hydrated && (seen || discovered)) saveStarProgress({ seen, discovered, fallen, opened });
  }, [hydrated, seen, discovered, fallen, opened]);

  // Pide al navegador que no borre estos datos al liberar espacio
  useEffect(() => {
    if (discovered) navigator.storage?.persist?.().catch(() => {});
  }, [discovered]);

  const value = useMemo(() => ({ star, dispatchStar, inSeason }), [star, inSeason]);
  return <ChristmasContext.Provider value={value}>{children}</ChristmasContext.Provider>;
};

export const useChristmas = (): ChristmasContextValue => {
  const context = useContext(ChristmasContext);
  if (!context) throw new Error('useChristmas debe utilizarse dentro de ChristmasProvider');
  return context;
};

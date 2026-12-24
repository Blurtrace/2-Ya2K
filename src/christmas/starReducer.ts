/**
 * Máquina de estados de "The Falling Star".
 * Reducer puro: cada transición declara desde qué fase es válida, así que los clics
 * repetidos o los temporizadores atrasados se ignoran sin iniciar otra secuencia.
 */
export type StarPhase =
  | 'idle'
  | 'space_transition'
  | 'star_approaching'
  | 'star_impact'
  | 'guides_reacting'
  | 'star_discovered'
  | 'christmas_reveal'
  | 'message_visible'
  | 'completed';

export type StarState = {
  phase: StarPhase;
  line: number; // Diálogo actual de los guías
  hydrated: boolean; // Ya se leyó el progreso guardado
  seen: boolean; // La estrella ya cayó alguna vez
  discovered: boolean; // El mensaje ya se mostró alguna vez
  fallen: number; // Regalos que ya cayeron del árbol
  opened: number[]; // Índices de los regalos abiertos
};

export type StarAction =
  | { type: 'HYDRATE'; seen: boolean; discovered: boolean; fallen?: number; opened?: number[] }
  | { type: 'START' }
  | { type: 'ADVANCE'; from: StarPhase }
  | { type: 'NEXT_LINE'; from: number }
  | { type: 'SKIP' }
  | { type: 'SHAKE'; from: number }
  | { type: 'OPEN_GIFT'; index: number };

export const DIALOGUE_LENGTH = 4;
export const GIFT_COUNT = 6;

export const initialStarState: StarState = {
  phase: 'idle',
  line: 0,
  hydrated: false,
  seen: false,
  discovered: false,
  fallen: 0,
  opened: [],
};

const NEXT_PHASE: Partial<Record<StarPhase, StarPhase>> = {
  space_transition: 'star_approaching',
  star_approaching: 'star_impact',
  star_impact: 'guides_reacting',
  star_discovered: 'christmas_reveal',
  christmas_reveal: 'message_visible',
  message_visible: 'completed',
};

const enterPhase = (state: StarState, phase: StarPhase): StarState => ({
  ...state,
  phase,
  line: 0,
  seen: state.seen || phase === 'star_discovered',
  discovered: state.discovered || phase === 'message_visible',
});

export const starReducer = (state: StarState, action: StarAction): StarState => {
  switch (action.type) {
    case 'HYDRATE': {
      if (state.hydrated) return state;
      const next = {
        ...state,
        hydrated: true,
        seen: action.seen,
        discovered: action.discovered,
        fallen: action.fallen ?? 0,
        opened: action.opened ?? [],
      };
      if (state.phase !== 'idle') return next;
      if (action.discovered) return { ...next, phase: 'completed' };
      if (action.seen) return { ...next, phase: 'star_discovered' };
      return next;
    }

    case 'START':
      return state.phase === 'idle' || state.phase === 'completed' || state.phase === 'star_discovered'
        ? { ...enterPhase(state, 'space_transition'), fallen: 0, opened: [] } // Repetir apaga el árbol otra vez
        : state;

    case 'ADVANCE': {
      const next = NEXT_PHASE[state.phase];
      return state.phase === action.from && next ? enterPhase(state, next) : state;
    }

    case 'NEXT_LINE': {
      if (state.phase !== 'guides_reacting' || state.line !== action.from) return state;
      return state.line + 1 < DIALOGUE_LENGTH
        ? { ...state, line: state.line + 1 }
        : enterPhase(state, 'star_discovered');
    }

    case 'SKIP': {
      if (isCinematic(state.phase)) return enterPhase(state, 'star_discovered');
      if (state.phase === 'christmas_reveal') return enterPhase(state, 'message_visible');
      return state;
    }

    case 'SHAKE':
      return state.phase === 'completed' && state.fallen === action.from && state.fallen < GIFT_COUNT
        ? { ...state, fallen: state.fallen + 1 }
        : state;

    // Los regalos solo se abren cuando ya cayeron todos
    case 'OPEN_GIFT':
      return state.phase === 'completed' &&
        state.fallen >= GIFT_COUNT &&
        action.index >= 0 &&
        action.index < GIFT_COUNT &&
        !state.opened.includes(action.index)
        ? { ...state, opened: [...state.opened, action.index] }
        : state;

    default:
      return state;
  }
};

/** El cielo cubre el escritorio */
export const isSkyPhase = (phase: StarPhase): boolean =>
  phase === 'space_transition' || phase === 'star_approaching' || phase === 'star_impact';

/** Secuencia automática, desde el cielo hasta el último diálogo */
export const isCinematic = (phase: StarPhase): boolean =>
  isSkyPhase(phase) || phase === 'guides_reacting';

/** Cualquier fase en la que el asistente habitual debe ceder el escenario */
export const isStagePhase = (phase: StarPhase): boolean =>
  isCinematic(phase) || phase === 'christmas_reveal' || phase === 'message_visible';

'use client';

import React, { useEffect } from 'react';
import { GuideCharacter, type CharacterType, type PoseIndex } from '@/guide/GuideCharacter';
import { useT } from '@/i18n/I18nContext';
import type { getStage } from './stageLayout';

const LINE_MS = 3600;
const APPROACH_LINE = 2; // En esta línea dejan la sorpresa y caminan hacia la estrella
const FEET_OFFSET = 0.144; // Margen transparente bajo los pies en los sprites

type Stage = ReturnType<typeof getStage>;

/** Guía 1 = TATA, Guía 2 = COOKY */
const LINES: { speaker: 'tata' | 'cooky'; textKey: string; tata: PoseIndex; cooky: PoseIndex }[] = [
  { speaker: 'tata', textKey: 'christmas.line1', tata: 1, cooky: 0 },
  { speaker: 'cooky', textKey: 'christmas.line2', tata: 0, cooky: 1 },
  { speaker: 'tata', textKey: 'christmas.line3', tata: 3, cooky: 0 },
  { speaker: 'cooky', textKey: 'christmas.line4', tata: 0, cooky: 2 },
];

type ActorProps = {
  character: CharacterType;
  pose: PoseIndex;
  x: number;
  stage: Stage;
  flipped?: boolean;
  motion?: 'surprise' | 'walk' | 'dizzy';
};

/** Personaje de pie sobre la barra de tareas, animado con CSS sobre las poses originales. */
export const Actor = ({ character, pose, x, stage, flipped, motion }: ActorProps) => (
  <div
    data-actor={character}
    className="star-actor absolute left-0 pointer-events-none"
    style={{
      top: stage.ground - stage.actor.height * (1 - FEET_OFFSET),
      transform: `translateX(${x}px)`,
    }}
  >
    <div className={motion ? `star-actor-${motion}` : undefined}>
      <div style={flipped ? { transform: 'scaleX(-1)' } : undefined}>
        <GuideCharacter character={character} pose={pose} size={stage.compact ? 'sm' : 'md'} />
      </div>
    </div>
  </div>
);

type BubbleProps = {
  speakerX: number;
  stage: Stage;
  width: number;
  name: string;
  text: string;
  onNext?: () => void;
  /** Límite derecho del globo, para no chocar con el avatar flotante de la guía */
  maxRight?: number;
  /** Límite izquierdo, para no quedar debajo de una ventana */
  minLeft?: number;
};

/** Globo de diálogo amarillo de Windows 98, siempre dentro de la pantalla. */
export const SpeechBubble = ({ speakerX, stage, width, name, text, onNext, maxRight = width - 8, minLeft = 8 }: BubbleProps) => {
  const { t } = useT();
  const bubbleWidth = Math.min(230, maxRight - 8);
  const center = speakerX + stage.actor.width / 2;
  const left = Math.max(minLeft, Math.min(maxRight - bubbleWidth, center - bubbleWidth / 2));

  return (
    <div
      className={`absolute win-raised bg-tooltip-bg text-window-text p-2 ${
        onNext ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{ left, width: bubbleWidth, top: stage.ground - stage.actor.height - 4, transform: 'translateY(-100%)' }}
    >
      <p role="status" className="text-[12px] leading-snug m-0">
        <strong className="block text-highlight text-[10px]">{name}</strong>
        {text}
      </p>
      {onNext && (
        <button type="button" onClick={onNext} className="win-button mt-1.5 ml-auto !flex min-h-[24px]">
          {t('christmas.next')}
        </button>
      )}
      <span
        aria-hidden="true"
        className="absolute top-full w-2 h-2 bg-tooltip-bg border-r border-b border-dark-shadow-3d"
        style={{ left: center - left - 4, transform: 'translateY(-4px) rotate(45deg)' }}
      />
    </div>
  );
};

type GuidesSceneProps = {
  line: number;
  stage: Stage;
  width: number;
  onNextLine: (from: number) => void;
};

export const GuidesScene = ({ line, stage, width, onNextLine }: GuidesSceneProps) => {
  const { t } = useT();
  const current = LINES[line];
  const near = line >= APPROACH_LINE;
  const tataX = near ? stage.tata.near : stage.tata.home;
  const cookyX = near ? stage.cooky.near : stage.cooky.home;
  const motion = near ? (line === APPROACH_LINE ? 'walk' : undefined) : 'surprise';

  useEffect(() => {
    const timer = setTimeout(() => onNextLine(line), LINE_MS);
    return () => clearTimeout(timer);
  }, [line, onNextLine]);

  return (
    <>
      <Actor character="tata" pose={current.tata} x={tataX} stage={stage} flipped motion={motion} />
      <Actor character="cooky" pose={current.cooky} x={cookyX} stage={stage} flipped motion={motion} />
      <SpeechBubble
        speakerX={current.speaker === 'tata' ? tataX : cookyX}
        stage={stage}
        width={width}
        name={current.speaker.toUpperCase()}
        text={t(current.textKey)}
        onNext={() => onNextLine(line)}
      />
    </>
  );
};

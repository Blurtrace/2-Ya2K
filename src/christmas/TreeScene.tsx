'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterType, PoseIndex } from '@/guide/GuideCharacter';
import { useT } from '@/i18n/I18nContext';
import { GIFT_COUNT, type StarAction, type StarState } from './starReducer';
import { getGiftSpots, getTreeGuides, type getDesktopTree, type getStage } from './stageLayout';
import { Actor, SpeechBubble } from './GuidesScene';
import { Gift } from './Gift';
import { GIFTS } from './giftsData';

const IDLE_MS = 6000; // Sin tocar el árbol, los guías empiezan a animarla
const HINT_MS = 5000;
const SONGS_DELAY_MS = 900;
const SONGS_MS = 8000;
const SHAKE_COOLDOWN_MS = 380;

type Hint = { speaker: CharacterType | 'all'; textKey: string };

const SHAKE_HINTS: Hint[] = [
  { speaker: 'tata', textKey: 'christmas.treeHint1' },
  { speaker: 'cooky', textKey: 'christmas.treeHint2' },
  { speaker: 'jandy', textKey: 'christmas.treeHint3' },
  { speaker: 'jandy', textKey: 'christmas.newSongs' },
];
const MORE_HINTS: Hint[] = [{ speaker: 'cooky', textKey: 'christmas.treeHintMore' }];
const SONGS_HINT: Hint = { speaker: 'jandy', textKey: 'christmas.newSongs' };
const OPEN_HINTS: Hint[] = [{ speaker: 'all', textKey: 'christmas.openEach' }];

type TreeSceneProps = {
  star: StarState;
  dispatchStar: React.Dispatch<StarAction>;
  stage: ReturnType<typeof getStage>;
  tree: ReturnType<typeof getDesktopTree>;
  treeRatio: number;
  width: number;
  /** Hay un regalo abierto en pantalla */
  paused: boolean;
  /** Acaba de cerrarse el mensaje: Jandy cuenta que trajo canciones */
  announceSongs: boolean;
  onShake: () => void;
  onOpenGift: (index: number) => void;
};

/** Árbol fijo del escritorio: sacudirlo suelta los regalos y los guías la acompañan. */
export const TreeScene = ({
  star,
  dispatchStar,
  stage,
  tree,
  treeRatio,
  width,
  paused,
  announceSongs,
  onShake,
  onOpenGift,
}: TreeSceneProps) => {
  const { t } = useT();
  const { fallen, opened } = star;
  const allFallen = fallen >= GIFT_COUNT;
  const pending = opened.length < GIFT_COUNT;
  const [initialFallen] = useState(fallen); // Los que ya estaban en el suelo no vuelven a caer
  const lastShakeRef = useRef(0);

  const hints = allFallen ? OPEN_HINTS : fallen > 0 ? MORE_HINTS : SHAKE_HINTS;
  const [hintIndex, setHintIndex] = useState(-1);

  // El aviso de las canciones sale primero; las demás pistas esperan su turno
  const [songsStep, setSongsStep] = useState<'waiting' | 'talking' | 'done'>(announceSongs ? 'waiting' : 'done');
  useEffect(() => {
    if (!announceSongs) return;
    const timers = [
      setTimeout(() => setSongsStep('talking'), SONGS_DELAY_MS),
      setTimeout(() => setSongsStep('done'), SONGS_DELAY_MS + SONGS_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [announceSongs]);
  const announcing = songsStep !== 'done';

  // "Abre cada uno" llega apenas cae el último regalo; el resto espera a que haya inactividad
  useEffect(() => {
    setHintIndex(-1);
    if (paused || announcing || !pending) return;
    const firstDelay = allFallen && opened.length === 0 ? 900 : IDLE_MS;
    const timers = hints.map((_, index) => setTimeout(() => setHintIndex(index), firstDelay + index * HINT_MS));
    return () => timers.forEach(clearTimeout);
  }, [paused, announcing, pending, allFallen, opened.length, fallen, hints]);

  // Las fotos se cargan antes de abrir la primera caja
  useEffect(() => {
    if (!allFallen) return;
    GIFTS.forEach((gift) => {
      new window.Image().src = gift.photo;
    });
  }, [allFallen]);

  const shake = useCallback(() => {
    const now = performance.now();
    if (now - lastShakeRef.current < SHAKE_COOLDOWN_MS) return;
    lastShakeRef.current = now;
    dispatchStar({ type: 'SHAKE', from: fallen });
    onShake();
  }, [dispatchStar, fallen, onShake]);

  const guides = getTreeGuides(width, stage, tree, treeRatio);
  const spots = getGiftSpots(width, stage, tree);
  const hint = songsStep === 'talking' ? SONGS_HINT : hintIndex >= 0 ? hints[hintIndex] : undefined;
  const speaks = (character: CharacterType) => hint?.speaker === character || hint?.speaker === 'all';
  const poseOf = (character: CharacterType, talking: PoseIndex): PoseIndex => (speaks(character) ? talking : 0);

  return (
    <>
      {!allFallen && (
        <button
          type="button"
          aria-label={t('christmas.shakeLabel')}
          onClick={shake}
          data-testid="shake-tree"
          className="shake-tree absolute p-0 border-0 bg-transparent pointer-events-auto cursor-pointer"
          style={{
            left: tree.treeX - (tree.treeHeight * treeRatio) / 2,
            top: tree.treeTop - 20,
            width: tree.treeHeight * treeRatio,
            height: tree.treeHeight + 20,
          }}
        />
      )}

      {(pending || announcing) && (
        <>
          <Actor character="tata" pose={poseOf('tata', 3)} x={guides.tata} stage={stage} flipped={guides.flipped} />
          <Actor character="cooky" pose={poseOf('cooky', 2)} x={guides.cooky} stage={stage} flipped={guides.flipped} />
          <Actor character="jandy" pose={poseOf('jandy', 2)} x={guides.jandy} stage={stage} />
        </>
      )}

      {spots.slice(0, fallen).map((spot, index) => (
        <Gift
          key={GIFTS[index].id}
          index={index}
          x={spot.x}
          y={spot.y}
          size={spot.size}
          dropFrom={index >= initialFallen ? tree.treeHeight * 0.55 : 0}
          opened={opened.includes(index)}
          interactive={allFallen}
          label={t(opened.includes(index) ? 'christmas.giftOpenedLabel' : 'christmas.giftLabel', { current: index + 1 })}
          onOpen={() => {
            dispatchStar({ type: 'OPEN_GIFT', index });
            onOpenGift(index);
          }}
        />
      ))}

      {hint && (
        <SpeechBubble
          speakerX={guides[hint.speaker === 'all' ? 'cooky' : hint.speaker]}
          stage={stage}
          width={width}
          name={hint.speaker === 'all' ? 'TATA · COOKY · JANDY' : hint.speaker.toUpperCase()}
          text={t(hint.textKey)}
          minLeft={!stage.compact && hint.speaker === 'jandy' ? guides.jandy + 24 : undefined}
          maxRight={stage.compact ? Math.min(...spots.map((spot) => spot.x)) - 4 : undefined}
        />
      )}
    </>
  );
};

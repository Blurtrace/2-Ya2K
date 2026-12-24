'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GuideCharacter } from '@/guide/GuideCharacter';
import { useOs } from '@/os/state/OsContext';
import { useT } from '@/i18n/I18nContext';
import { useChristmas } from './ChristmasContext';
import { useReducedMotion, useViewport } from './hooks';
import { GIFT_COUNT, isCinematic, isSkyPhase, isStagePhase, type StarPhase } from './starReducer';
import { getDesktopTree, getRevealLayout, getStage, overlaps, STAR_SIZE } from './stageLayout';
import { StarSky } from './StarSky';
import { Actor, GuidesScene, SpeechBubble } from './GuidesScene';
import { FallenStar } from './FallenStar';
import { ChristmasTree, TREE_RATIO } from './ChristmasTree';
import { ChristmasMessage } from './ChristmasMessage';
import { TreeScene } from './TreeScene';
import { GiftDialog } from './GiftDialog';

const CALM_MS = 20_000; // Calma necesaria antes de la caída automática
const RETRY_MS = 3_000;

/** Duración de las fases que avanzan solas */
const DURATIONS: Partial<Record<StarPhase, number>> = {
  space_transition: 3200,
  star_approaching: 3000,
  star_impact: 1600,
  christmas_reveal: 3600,
};
const REDUCED_DURATIONS: Partial<Record<StarPhase, number>> = {
  space_transition: 1500,
  star_approaching: 1000,
  star_impact: 700,
  christmas_reveal: 1200,
};

// Capas: detrás de las ventanas (zIndex >= 10) o sobre ellas, bajo la barra de tareas (9990)
const LAYER_DESKTOP = 5;
const LAYER_STAGE = 9980;

/** Orquesta la caída de la estrella sobre el escritorio sin modificar ventanas ni carpetas. */
export const FallingStarEvent = () => {
  const { state: os, dispatch } = useOs();
  const { star, dispatchStar, inSeason } = useChristmas();
  const { t } = useT();
  const viewport = useViewport();
  const reducedMotion = useReducedMotion();
  const jandyRef = useRef<HTMLDivElement>(null);
  const { phase, line } = star;

  const compact = (viewport?.width ?? 0) <= 768;
  const visibleWindows = os.windows.filter((win) => !win.minimized);
  // Paint se abre solo al entrar: en escritorio no cuenta como actividad
  const isBusy =
    visibleWindows.some((win) => compact || win.id !== 'paint') ||
    (os.guideOpen && !os.guideMinimized) ||
    os.modal !== null ||
    os.startMenuOpen ||
    os.contextMenu !== null;

  // Inicio automático tras un rato de calma
  const canAutoStart = viewport !== null && star.hydrated && phase === 'idle' && inSeason && !isBusy;
  useEffect(() => {
    if (!canAutoStart) return;
    let timer: ReturnType<typeof setTimeout>;
    const tryStart = () => {
      if (document.hidden || document.querySelector('[aria-modal="true"]')) {
        timer = setTimeout(tryStart, RETRY_MS);
        return;
      }
      dispatchStar({ type: 'START' });
    };
    timer = setTimeout(tryStart, CALM_MS);
    return () => clearTimeout(timer);
  }, [canAutoStart, dispatchStar]);

  // Activación manual, solo en desarrollo: /?christmas=star
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || !star.hydrated) return;
    if (new URLSearchParams(window.location.search).get('christmas') !== 'star') return;
    const timer = setTimeout(() => dispatchStar({ type: 'START' }), 800);
    return () => clearTimeout(timer);
  }, [star.hydrated, dispatchStar]);

  // Enlace para compartir: /?navidad inicia la escena solo si la estrella aún no ha caído
  const [fromLink, setFromLink] = useState(false);
  useEffect(() => {
    setFromLink(new URLSearchParams(window.location.search).has('navidad'));
  }, []);
  const startFromLink = fromLink && viewport !== null && star.hydrated && phase === 'idle';
  const linkUsedRef = useRef(false);
  useEffect(() => {
    if (!startFromLink || linkUsedRef.current) return;
    const timer = setTimeout(() => {
      linkUsedRef.current = true;
      dispatchStar({ type: 'START' });
    }, 2500);
    return () => clearTimeout(timer);
  }, [startFromLink, dispatchStar]);

  // La guía se aparta al empezar para no tapar después la estrella ni su pista
  useEffect(() => {
    if (phase === 'space_transition') dispatch({ type: 'MINIMIZE_GUIDE' });
  }, [phase, dispatch]);

  // Avance de las fases con duración fija
  const duration = (reducedMotion ? REDUCED_DURATIONS : DURATIONS)[phase];
  useEffect(() => {
    if (duration === undefined) return;
    const timer = setTimeout(() => dispatchStar({ type: 'ADVANCE', from: phase }), duration);
    return () => clearTimeout(timer);
  }, [phase, duration, dispatchStar]);

  const skip = useCallback(() => dispatchStar({ type: 'SKIP' }), [dispatchStar]);
  const nextLine = useCallback((from: number) => dispatchStar({ type: 'NEXT_LINE', from }), [dispatchStar]);
  const finish = useCallback(() => dispatchStar({ type: 'ADVANCE', from: 'message_visible' }), [dispatchStar]);

  const skippable = isCinematic(phase) || phase === 'christmas_reveal';
  useEffect(() => {
    if (!skippable && phase !== 'message_visible') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') (skippable ? skip : finish)();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [skippable, phase, skip, finish]);

  // Si al caer queda tapada por una ventana, la estrella se mantiene visible
  // hasta que la usuaria abra, enfoque o mueva el foco a otra ventana.
  const [cinematicZ, setCinematicZ] = useState<number | null>(null);
  const inCinematic = isCinematic(phase);
  useEffect(() => {
    if (inCinematic) setCinematicZ(os.nextZ);
  }, [inCinematic, os.nextZ]);

  // Jandy anuncia las canciones justo después de cerrar el mensaje
  const [announce, setAnnounce] = useState(false);
  useEffect(() => {
    if (phase === 'message_visible') setAnnounce(true);
  }, [phase]);

  // Con regalos pendientes, se minimizan una vez las ventanas que tapan el árbol
  const [shakes, setShakes] = useState(0);
  const [openGift, setOpenGift] = useState<number | null>(null);
  const closeGift = useCallback(() => setOpenGift(null), []);
  const countShake = useCallback(() => setShakes((count) => count + 1), []);
  const clearedRef = useRef(false);
  useEffect(() => {
    if (phase !== 'completed') {
      clearedRef.current = false;
      return;
    }
    if (!viewport || clearedRef.current) return;
    clearedRef.current = true;
    if (star.opened.length >= GIFT_COUNT) return;
    const spot = getDesktopTree(viewport.width, viewport.height, TREE_RATIO);
    const treeWidth = spot.treeHeight * TREE_RATIO;
    const treeRect = { x: spot.treeX - treeWidth / 2, y: spot.treeTop, width: treeWidth, height: spot.treeHeight };
    os.windows
      .filter((win) => !win.minimized && (viewport.width <= 768 || win.maximized || overlaps(treeRect, win)))
      .forEach((win) => dispatch({ type: 'MINIMIZE', id: win.id }));
  }, [phase, viewport, star.opened.length, os.windows, dispatch]);

  if (!viewport || phase === 'idle') return null;

  const { width, height } = viewport;
  const stage = getStage(width, height);
  const reveal = getRevealLayout(width, height);
  const revealing = phase === 'christmas_reveal' || phase === 'message_visible';
  // Tras el mensaje, el árbol se muda al escritorio y se queda allí en cada visita
  const settled = phase === 'completed';
  const desktopTree = getDesktopTree(width, height, TREE_RATIO);
  const tree = settled ? desktopTree : reveal;
  const starScale = tree.treeHeight / 460;
  const landed = phase === 'star_impact' || phase === 'guides_reacting' || phase === 'star_discovered';

  const starRect = {
    x: stage.star.x - STAR_SIZE / 2,
    y: stage.star.y - STAR_SIZE / 2,
    width: STAR_SIZE,
    height: STAR_SIZE,
  };
  const covered = visibleWindows.some((win) => compact || win.maximized || overlaps(starRect, win));
  const elevated = isStagePhase(phase) || (phase === 'star_discovered' && covered && cinematicZ === os.nextZ);
  const blocksDesktop = isSkyPhase(phase) || revealing;

  return (
    <>
    <div
      data-testid="falling-star"
      data-phase={phase}
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      className={`fixed inset-0 overflow-hidden ${blocksDesktop ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ zIndex: elevated ? LAYER_STAGE : LAYER_DESKTOP }}
    >
      {isSkyPhase(phase) && (
        <StarSky
          phase={phase}
          duration={duration ?? 1}
          width={width}
          height={height}
          stage={stage}
          reducedMotion={reducedMotion}
          jandyRef={jandyRef}
        />
      )}

      {/* Jandy cae aferrado a la estrella; StarSky actualiza su posición */}
      {phase === 'star_approaching' && !reducedMotion && (
        <div ref={jandyRef} className="absolute left-0 top-0 pointer-events-none" style={{ opacity: 0 }}>
          <GuideCharacter character="jandy" pose={1} size={stage.compact ? 'sm' : 'md'} />
        </div>
      )}

      {landed && (
        <Actor
          character="jandy"
          pose={phase === 'star_discovered' || line >= 2 ? 2 : 0}
          x={stage.jandyX}
          stage={stage}
          motion={phase === 'star_impact' || (phase === 'guides_reacting' && line < 2) ? 'dizzy' : undefined}
        />
      )}

      {phase === 'guides_reacting' && (
        <GuidesScene line={line} stage={stage} width={width} onNextLine={nextLine} />
      )}

      {phase === 'star_discovered' && (
        <SpeechBubble
          speakerX={stage.jandyX}
          stage={stage}
          width={width}
          name="JANDY"
          text={t('christmas.hint')}
          maxRight={stage.compact ? width - 170 : undefined}
        />
      )}

      {revealing && <div aria-hidden="true" className="christmas-night absolute inset-0" />}

      {(revealing || settled) && (
        <div
          data-testid="christmas-tree"
          className="christmas-tree-spot absolute"
          style={{ left: tree.treeX, top: tree.treeTop, transform: 'translateX(-50%)' }}
        >
          <div
            key={settled ? shakes : 0}
            className={revealing ? 'christmas-tree-grow' : shakes > 0 ? 'christmas-tree-shake' : undefined}
          >
            <ChristmasTree
              height={tree.treeHeight}
              label={t(star.fallen >= GIFT_COUNT ? 'christmas.treeAlt' : 'christmas.treeOffAlt')}
              power={star.fallen / GIFT_COUNT}
            />
          </div>
        </div>
      )}

      {(landed || revealing || settled) && (
        <FallenStar
          x={stage.star.x}
          y={stage.star.y}
          label={t('christmas.starLabel')}
          interactive={phase === 'star_discovered'}
          target={revealing || settled ? { x: tree.treeX, y: tree.treeTop - 8 * starScale } : undefined}
          settled={settled}
          scale={revealing || settled ? Math.max(0.5, starScale) : 1}
          onDiscover={() => dispatchStar({ type: 'ADVANCE', from: 'star_discovered' })}
        />
      )}

      {settled && (
        <TreeScene
          star={star}
          dispatchStar={dispatchStar}
          stage={stage}
          tree={desktopTree}
          treeRatio={TREE_RATIO}
          width={width}
          paused={openGift !== null}
          announceSongs={announce}
          onShake={countShake}
          onOpenGift={setOpenGift}
        />
      )}

      {phase === 'message_visible' && (
        <ChristmasMessage
          onContinue={finish}
          style={
            reveal.sideBySide
              ? { left: width * 0.52, width: Math.min(380, width * 0.44), top: '50%', transform: 'translateY(-55%)' }
              : { left: 12, right: 12, top: reveal.treeTop + reveal.treeHeight + 12 }
          }
        />
      )}

      {skippable && (
        <button
          type="button"
          onClick={skip}
          className="win-button absolute top-3 right-3 min-h-[28px] pointer-events-auto"
        >
          {t('christmas.skip')}
        </button>
      )}
    </div>

    {openGift !== null && <GiftDialog index={openGift} onClose={closeGift} />}
    </>
  );
};

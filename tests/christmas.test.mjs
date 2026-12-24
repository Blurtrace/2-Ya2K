import test from 'node:test';
import assert from 'node:assert/strict';
import { initialStarState, starReducer, DIALOGUE_LENGTH, GIFT_COUNT } from '../src/christmas/starReducer.ts';
import { isChristmasSeason } from '../src/christmas/season.ts';
import { loadStarProgress, saveStarProgress } from '../src/christmas/starStorage.ts';
import { getStage, getRevealLayout, getDesktopTree, getGiftSpots, getTreeGuides, STAR_SIZE } from '../src/christmas/stageLayout.ts';
import { GIFTS } from '../src/christmas/giftsData.ts';
import { existsSync } from 'node:fs';
import { dictionaryEs } from '../src/i18n/dictionaries/es.ts';
import { dictionaryEn } from '../src/i18n/dictionaries/en.ts';

const run = (state, ...actions) => actions.reduce(starReducer, state);
const advance = (from) => ({ type: 'ADVANCE', from });
const fresh = run(initialStarState, { type: 'HYDRATE', seen: false, discovered: false });

test('recorre la secuencia completa en orden', () => {
  let state = run(fresh, { type: 'START' });
  for (const phase of ['space_transition', 'star_approaching', 'star_impact']) {
    assert.equal(state.phase, phase);
    state = run(state, advance(phase));
  }
  for (let line = 0; line < DIALOGUE_LENGTH; line += 1) {
    assert.equal(state.phase, 'guides_reacting');
    assert.equal(state.line, line);
    state = run(state, { type: 'NEXT_LINE', from: line });
  }
  assert.equal(state.phase, 'star_discovered');
  assert.deepEqual([state.seen, state.discovered], [true, false]);
  state = run(state, advance('star_discovered'), advance('christmas_reveal'));
  assert.equal(state.phase, 'message_visible');
  assert.equal(state.discovered, true);
  assert.equal(run(state, advance('message_visible')).phase, 'completed');
});

test('ignora clics repetidos y temporizadores atrasados', () => {
  const started = run(fresh, { type: 'START' });
  assert.equal(run(started, { type: 'START' }), started);
  const approaching = run(started, advance('space_transition'));
  assert.equal(run(approaching, advance('space_transition')), approaching);
  const talking = run(approaching, advance('star_approaching'), advance('star_impact'), { type: 'NEXT_LINE', from: 0 });
  assert.equal(run(talking, { type: 'NEXT_LINE', from: 0 }), talking);
});

test('omitir conserva la estrella y el mensaje', () => {
  const skipped = run(fresh, { type: 'START' }, { type: 'SKIP' });
  assert.equal(skipped.phase, 'star_discovered');
  assert.equal(run(skipped, { type: 'SKIP' }), skipped);
  assert.equal(run(skipped, advance('star_discovered'), { type: 'SKIP' }).phase, 'message_visible');
});

test('restaura el progreso y permite repetir', () => {
  assert.equal(run(initialStarState, { type: 'HYDRATE', seen: true, discovered: false }).phase, 'star_discovered');
  const done = run(initialStarState, { type: 'HYDRATE', seen: true, discovered: true });
  assert.equal(done.phase, 'completed');
  const replay = run(done, { type: 'START' });
  assert.equal(replay.phase, 'space_transition');
  assert.equal(replay.discovered, true);
});

const treeReady = run(initialStarState, { type: 'HYDRATE', seen: true, discovered: true });
const shakeAll = (state) => {
  let next = state;
  for (let i = 0; i < GIFT_COUNT; i += 1) next = run(next, { type: 'SHAKE', from: i });
  return next;
};

test('cada sacudida suelta un regalo y solo se abren al caer todos', () => {
  const one = run(treeReady, { type: 'SHAKE', from: 0 });
  assert.equal(one.fallen, 1);
  assert.equal(run(one, { type: 'SHAKE', from: 0 }), one);
  assert.equal(run(one, { type: 'OPEN_GIFT', index: 0 }), one);
  const all = shakeAll(treeReady);
  assert.equal(all.fallen, GIFT_COUNT);
  assert.equal(run(all, { type: 'SHAKE', from: GIFT_COUNT }), all);
  const opened = run(all, { type: 'OPEN_GIFT', index: 3 }, { type: 'OPEN_GIFT', index: 3 }, { type: 'OPEN_GIFT', index: 99 });
  assert.deepEqual(opened.opened, [3]);
  assert.equal(run(fresh, { type: 'SHAKE', from: 0 }), fresh);
});

test('repetir la escena conserva los regalos', () => {
  const replay = run(shakeAll(treeReady), { type: 'OPEN_GIFT', index: 0 }, { type: 'START' });
  assert.deepEqual([replay.fallen, replay.opened], [GIFT_COUNT, [0]]);
});

test('cada regalo tiene foto y dedicatoria en ambos idiomas', () => {
  assert.equal(GIFTS.length, GIFT_COUNT);
  for (const gift of GIFTS) {
    assert.ok(existsSync(`public${gift.photo}`), gift.photo);
    for (const dictionary of [dictionaryEs, dictionaryEn]) {
      assert.ok(dictionary[gift.textKey] && dictionary[gift.altKey], gift.id);
    }
  }
});

test('la temporada usa la hora de Bogotá', () => {
  assert.equal(isChristmasSeason(Date.parse('2026-11-30T23:59:59-05:00')), false);
  assert.equal(isChristmasSeason(Date.parse('2026-12-01T00:00:00-05:00')), true);
  assert.equal(isChristmasSeason(Date.parse('2027-01-06T23:59:59-05:00')), true);
  assert.equal(isChristmasSeason(Date.parse('2027-01-07T00:00:00-05:00')), false);
});

test('la persistencia tolera datos dañados o ausencia de localStorage', () => {
  const none = { seen: false, discovered: false, fallen: 0, opened: [] };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const useStorage = (value) =>
    Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
  try {
    useStorage(undefined);
    assert.deepEqual(loadStarProgress(), none);
    saveStarProgress(none);
    const data = new Map();
    useStorage({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) });
    const progress = { seen: true, discovered: true, fallen: 6, opened: [0, 4] };
    saveStarProgress(progress);
    assert.deepEqual(loadStarProgress(), progress);
    saveStarProgress({ seen: true, discovered: true, fallen: 0, opened: [2] }); // Pestaña con datos viejos
    assert.deepEqual(loadStarProgress(), { ...progress, opened: [0, 4, 2] });
    localStorage.setItem('ECOS_CHRISTMAS_STAR_V1', JSON.stringify({ ...progress, fallen: 2, opened: [0, 4, 'x', 0] }));
    assert.deepEqual(loadStarProgress().opened, [0]);
    data.forEach((_, key) => data.set(key, '{roto'));
    assert.deepEqual(loadStarProgress(), none);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('el escenario cabe en pantallas pequeñas y grandes', () => {
  for (const [w, h] of [[320, 568], [375, 812], [667, 375], [768, 1024], [1280, 720], [1920, 1080]]) {
    const stage = getStage(w, h);
    assert.ok(stage.jandyX >= 0, `Jandy en ${w}x${h}`);
    assert.ok(stage.star.x + STAR_SIZE / 2 <= stage.tata.near, `estrella en ${w}x${h}`);
    assert.ok(stage.cooky.near + stage.actor.width <= w, `COOKY en ${w}x${h}`);
    const ratio = 47 / 50;
    const fixed = getDesktopTree(w, h, ratio);
    const halfTree = (fixed.treeHeight * ratio) / 2;
    assert.ok(fixed.treeTop > 0 && fixed.treeX - halfTree >= 0 && fixed.treeX + halfTree <= w, `árbol fijo en ${w}x${h}`);
    const guides = getTreeGuides(w, stage, fixed, ratio);
    for (const x of [guides.tata, guides.cooky, guides.jandy]) {
      assert.ok(x >= 0 && x + stage.actor.width <= w, `guías del árbol en ${w}x${h}`);
    }
    const spots = getGiftSpots(w, stage, fixed);
    assert.equal(new Set(spots.map((spot) => `${spot.x},${spot.y}`)).size, GIFT_COUNT);
    for (const spot of spots) {
      assert.ok(spot.size >= 44 && spot.x >= 0 && spot.x + spot.size <= w, `regalos en ${w}x${h}`);
    }
    const reveal = getRevealLayout(w, h);
    assert.ok(reveal.treeTop > 0 && reveal.treeTop + reveal.treeHeight < h, `árbol en ${w}x${h}`);
  }
});

test('los textos navideños existen en ambos idiomas', () => {
  const keys = (dictionary) => Object.keys(dictionary).filter((key) => key.startsWith('christmas.')).sort();
  assert.ok(keys(dictionaryEs).length > 0);
  assert.deepEqual(keys(dictionaryEs), keys(dictionaryEn));
});

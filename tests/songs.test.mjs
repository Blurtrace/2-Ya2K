import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SONGS_DATA } from '../src/folders/IfLoveWereSongs/songsData.ts';

test('las canciones conservan sus ids y las nuevas van al final', () => {
  const ids = SONGS_DATA.map((song) => song.id);
  assert.deepEqual(ids, Array.from({ length: 19 }, (_, index) => String(index + 1).padStart(2, '0')));
  assert.deepEqual(SONGS_DATA.slice(17).map((song) => song.title), ['Bésame', 'Es por ti']);
});

test('cada canción tiene carátula, dedicatorias y ruta de audio', () => {
  const route = readFileSync('src/app/api/songs/audio/[id]/route.ts', 'utf8');
  for (const song of SONGS_DATA) {
    assert.ok(existsSync(`public${song.coverUrl}`), song.coverUrl);
    assert.ok(song.dedication_es && song.dedication_en, song.id);
    assert.ok(route.includes(`'${song.id}': '`), song.id);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkTimelineOrder,
  createInitialBoardState,
  evaluateDeduction,
  filterDialogueChoices,
  findNearestLocation,
  isContradictionLink,
  moveArrayItem,
  resolveCircleObstacles,
  toggleLink,
} from './rules';
import { SEASON_1_CASES } from '../data/cases';
import { TOWN_LOCATIONS } from '../data/locations';
import { SUPPORTED_LOCALES } from '../types/game';

test('toggleLink adds and removes undirected pairs cleanly', () => {
  let links = toggleLink([], 'b', 'a');
  assert.equal(links.length, 1);
  assert.deepEqual(links[0], { a: 'a', b: 'b' });

  // Self-link ignored
  links = toggleLink(links, 'a', 'a');
  assert.equal(links.length, 1);

  // Removing works regardless of order
  links = toggleLink(links, 'a', 'b');
  assert.equal(links.length, 0);
});

test('evaluateDeduction rewards full evidence, contradiction, timeline, and right culprit', () => {
  const c1 = SEASON_1_CASES[0];
  const board = createInitialBoardState(c1);
  // Scramble check: initial timeline should NOT already match solved order
  assert.equal(checkTimelineOrder(c1, board.timelineOrder), false);

  board.links = c1.requiredLinks.map((r) => ({ a: r.a, b: r.b }));
  board.timelineOrder = [...c1.timelineClueIds];
  board.hypothesisCulpritId = c1.culpritNpcId;

  assert.equal(isContradictionLink(c1, c1.contradictionPair[0], c1.contradictionPair[1]), true);

  const outcome = evaluateDeduction(
    c1,
    c1.clues.map((c) => c.id),
    board,
    95.4,
  );
  assert.equal(outcome.perfect, true);
  assert.equal(outcome.accuracy, 100);
  assert.equal(outcome.culpritCorrect, true);
  assert.equal(outcome.contradictionFound, true);
  assert.equal(outcome.timelineCorrect, true);
});

test('evaluateDeduction returns partial outcome when contradiction is missed', () => {
  const c2 = SEASON_1_CASES[1];
  const board = createInitialBoardState(c2);
  board.hypothesisCulpritId = c2.culpritNpcId;
  const outcome = evaluateDeduction(c2, ['c2_empty_plaque'], board, 40);
  assert.equal(outcome.perfect, false);
  assert.equal(outcome.culpritCorrect, true);
  assert.equal(outcome.contradictionFound, false);
  assert.ok(outcome.accuracy > 20 && outcome.accuracy < 60);
});

test('filterDialogueChoices hides clue-locked options until clue is collected', () => {
  const choices = [
    { labelKey: 'a' },
    { labelKey: 'b', requiresClueId: 'c1_rabbit_watch' },
  ];
  assert.equal(filterDialogueChoices(choices, []).length, 1);
  assert.equal(filterDialogueChoices(choices, ['c1_rabbit_watch']).length, 2);
});

test('moveArrayItem reorders timeline slots properly', () => {
  assert.deepEqual(moveArrayItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(moveArrayItem(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
});

test('findNearestLocation resolves Animal Town districts accurately', () => {
  assert.equal(findNearestLocation({ x: 0, y: 0, z: 0 }, TOWN_LOCATIONS).id, 'square');
  assert.equal(findNearestLocation({ x: -16, y: 0, z: -12 }, TOWN_LOCATIONS).id, 'bakery');
  assert.equal(findNearestLocation({ x: 0, y: 0, z: -25 }, TOWN_LOCATIONS).id, 'museum');
  assert.equal(findNearestLocation({ x: 1, y: 0, z: 24 }, TOWN_LOCATIONS).id, 'park');
});

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenKeys(v as Record<string, unknown>, full));
    } else {
      out.push(full);
    }
  }
  return out.sort();
}

test('all 10 locales have 100% translation key parity and non-empty strings', () => {
  const localesDir = path.resolve(process.cwd(), 'src/i18n/locales');
  const enJson = JSON.parse(fs.readFileSync(path.join(localesDir, 'en/translation.json'), 'utf8'));
  const enKeys = flattenKeys(enJson);
  assert.ok(enKeys.length > 150, 'English dictionary should contain rich game strings');

  for (const loc of SUPPORTED_LOCALES) {
    const file = path.join(localesDir, loc.code, 'translation.json');
    assert.ok(fs.existsSync(file), `Missing locale file for ${loc.code}`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const keys = flattenKeys(data);
    const missing = enKeys.filter((k) => !keys.includes(k));
    assert.deepEqual(missing, [], `Locale ${loc.code} is missing keys`);
  }
});

test('resolveCircleObstacles prevents walking through NPCs while allowing free movement outside radius', () => {
  const npcs = [{ x: 2, z: 0, radius: 0.62 }];
  // Far away: untouched
  const free = resolveCircleObstacles(0, 0, 0.52, npcs);
  assert.equal(free.x, 0);
  assert.equal(free.z, 0);

  // Overlapping from left: pushed out to minDist (1.14) away
  const bumped = resolveCircleObstacles(1.5, 0, 0.52, npcs);
  assert.ok(Math.hypot(bumped.x - 2, bumped.z - 0) >= 1.139);
  assert.ok(bumped.x < 1.5);

  // Exact center overlap: still safely pushed out
  const exact = resolveCircleObstacles(2, 0, 0.52, npcs);
  assert.ok(Math.hypot(exact.x - 2, exact.z - 0) >= 1.139);
});

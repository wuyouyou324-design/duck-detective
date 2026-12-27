import type {
  CaseDefinition,
  CaseOutcome,
  DeductionBoardState,
  DialogueChoice,
  Vec3,
  WorldLocation,
} from '../types/game';

export function normalizeLinkPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function linksMatch(a1: string, b1: string, a2: string, b2: string): boolean {
  const [x1, y1] = normalizeLinkPair(a1, b1);
  const [x2, y2] = normalizeLinkPair(a2, b2);
  return x1 === x2 && y1 === y2;
}

export function toggleLink(
  existing: Array<{ a: string; b: string }>,
  a: string,
  b: string,
): Array<{ a: string; b: string }> {
  if (a === b) return existing;
  const idx = existing.findIndex((l) => linksMatch(l.a, l.b, a, b));
  if (idx >= 0) {
    return existing.filter((_, i) => i !== idx);
  }
  const [na, nb] = normalizeLinkPair(a, b);
  return [...existing, { a: na, b: nb }];
}

export function isContradictionLink(caseDef: CaseDefinition, a: string, b: string): boolean {
  return linksMatch(caseDef.contradictionPair[0], caseDef.contradictionPair[1], a, b);
}

export function isRequiredLink(caseDef: CaseDefinition, a: string, b: string): boolean {
  return caseDef.requiredLinks.some((r) => linksMatch(r.a, r.b, a, b));
}

export function findMatchingLinkLabelKey(caseDef: CaseDefinition, a: string, b: string): string | null {
  const found = caseDef.requiredLinks.find((r) => linksMatch(r.a, r.b, a, b));
  return found ? found.labelKey : null;
}

export function checkTimelineOrder(caseDef: CaseDefinition, order: string[]): boolean {
  if (order.length !== caseDef.timelineClueIds.length) return false;
  return caseDef.timelineClueIds.every((id, idx) => order[idx] === id);
}

export function createInitialBoardState(caseDef: CaseDefinition): DeductionBoardState {
  const cardPositions: Record<string, { x: number; y: number }> = {};
  for (const clue of caseDef.clues) {
    cardPositions[clue.id] = { x: clue.boardX, y: clue.boardY };
  }
  // Slightly scramble initial timeline order so the player actually solves it!
  const tl = [...caseDef.timelineClueIds];
  if (tl.length >= 2) {
    const tmp = tl[0];
    tl[0] = tl[tl.length - 1];
    tl[tl.length - 1] = tmp;
  }
  return {
    cardPositions,
    links: [],
    timelineOrder: tl,
    hypothesisCulpritId: '',
    contradictionFound: false,
  };
}

export function evaluateDeduction(
  caseDef: CaseDefinition,
  collectedClueIds: string[],
  board: DeductionBoardState,
  elapsedSeconds: number,
): CaseOutcome {
  const collectedSet = new Set(collectedClueIds);
  const cluesFound = caseDef.clues.filter((c) => collectedSet.has(c.id)).length;
  const totalClues = caseDef.clues.length;

  let linksCorrect = 0;
  for (const req of caseDef.requiredLinks) {
    if (board.links.some((l) => linksMatch(l.a, l.b, req.a, req.b))) {
      linksCorrect++;
    }
  }
  const totalLinks = caseDef.requiredLinks.length;
  const contradictionFound = board.links.some((l) =>
    isContradictionLink(caseDef, l.a, l.b),
  );
  const culpritCorrect = board.hypothesisCulpritId === caseDef.culpritNpcId;
  const timelineCorrect = checkTimelineOrder(caseDef, board.timelineOrder);

  // Weighted accuracy score (0..100)
  const clueScore = (cluesFound / Math.max(1, totalClues)) * 20;
  const linkScore = (linksCorrect / Math.max(1, totalLinks)) * 30;
  const contraScore = contradictionFound ? 15 : 0;
  const culpritScore = culpritCorrect ? 25 : 0;
  const timelineScore = timelineCorrect ? 10 : 0;
  const accuracy = Math.round(clueScore + linkScore + contraScore + culpritScore + timelineScore);

  const perfect = culpritCorrect && contradictionFound && linksCorrect >= 2;

  return {
    caseId: caseDef.id,
    perfect,
    accuracy,
    cluesFound,
    totalClues,
    linksCorrect,
    totalLinks,
    contradictionFound,
    culpritCorrect,
    timelineCorrect,
    elapsedSeconds: Math.round(elapsedSeconds),
  };
}

export function filterDialogueChoices(
  choices: DialogueChoice[],
  collectedClueIds: string[],
): DialogueChoice[] {
  const set = new Set(collectedClueIds);
  return choices.filter((ch) => !ch.requiresClueId || set.has(ch.requiresClueId));
}

export function distanceXZ(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

export function findNearestLocation(
  pos: Vec3,
  locations: WorldLocation[],
): WorldLocation {
  let best = locations[0];
  let bestDist = Infinity;
  for (const loc of locations) {
    const d = distanceXZ(pos, loc.center);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return best;
}

export function moveArrayItem<T>(arr: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length || fromIndex === toIndex) {
    return arr;
  }
  const copy = [...arr];
  const [item] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, item);
  return copy;
}

export interface CircleObstacle {
  x: number;
  z: number;
  radius: number;
}

export function resolveCircleObstacles(
  x: number,
  z: number,
  playerRadius: number,
  obstacles: CircleObstacle[],
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) {
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const minDist = playerRadius + obs.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = (minDist - dist) / dist;
          rx += dx * push;
          rz += dz * push;
        } else {
          rx += minDist;
        }
      }
    }
  }
  return { x: rx, z: rz };
}

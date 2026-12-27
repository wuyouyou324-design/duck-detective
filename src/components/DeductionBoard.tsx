import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, ArrowLeft, ArrowRight, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SEASON_1_CASES } from '../data/cases';
import { NPCS } from '../data/npcs';
import {
  createInitialBoardState,
  findMatchingLinkLabelKey,
  isContradictionLink,
  isRequiredLink,
} from '../game/rules';
import { useGameStore } from '../store/gameStore';

export function DeductionBoard() {
  const { t } = useTranslation();
  const currentCaseId = useGameStore((s) => s.currentCaseId);
  const collectedIds = useGameStore((s) => s.collectedClues[s.currentCaseId] ?? []);
  const boardRaw = useGameStore((s) => s.boardStates[s.currentCaseId]);
  const updateBoardCardPos = useGameStore((s) => s.updateBoardCardPos);
  const toggleBoardLink = useGameStore((s) => s.toggleBoardLink);
  const clearBoardLinks = useGameStore((s) => s.clearBoardLinks);
  const moveTimelineClue = useGameStore((s) => s.moveTimelineClue);
  const setHypothesisCulprit = useGameStore((s) => s.setHypothesisCulprit);
  const submitDeduction = useGameStore((s) => s.submitDeduction);
  const setModal = useGameStore((s) => s.setModal);

  const caseDef = SEASON_1_CASES.find((c) => c.id === currentCaseId) ?? SEASON_1_CASES[0];
  const board = boardRaw ?? createInitialBoardState(caseDef);

  const [selectedClueId, setSelectedClueId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [boardSize, setBoardSize] = useState<{ w: number; h: number }>({ w: 960, h: 420 });
  const [cardHalfHeights, setCardHalfHeights] = useState<Record<string, number>>({});
  const dragMovedRef = useRef(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const collectedClues = caseDef.clues.filter((c) => collectedIds.includes(c.id));

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoardSize({ w: rect.width, h: rect.height });
      }
      const heights: Record<string, number> = {};
      for (const [id, node] of Object.entries(cardRefs.current)) {
        if (node) heights[id] = node.offsetHeight * 0.5;
      }
      setCardHalfHeights(heights);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const node of Object.values(cardRefs.current)) {
      if (node) ro.observe(node);
    }
    return () => ro.disconnect();
  }, [collectedClues.length]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !canvasRef.current) return;
    dragMovedRef.current = true;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    updateBoardCardPos(draggingId, xPct, yPct);
  };

  const handleCardClick = (clueId: string) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    if (collectedClues.length < 2) return;
    if (!selectedClueId) {
      setSelectedClueId(clueId);
      return;
    }
    if (selectedClueId === clueId) {
      setSelectedClueId(null);
      return;
    }
    toggleBoardLink(selectedClueId, clueId, t('board.contradictionFound'));
    setSelectedClueId(null);
  };

  const selectedClue = selectedClueId
    ? caseDef.clues.find((c) => c.id === selectedClueId)
    : undefined;

  // Compute pin anchor in corkboard pixel coordinates (top-center red thumbtack of each card)
  const getPinPoint = (clueId: string) => {
    const pos = board.cardPositions[clueId] ?? { x: 50, y: 50 };
    const halfH = cardHalfHeights[clueId] ?? 52;
    const px = (pos.x / 100) * boardSize.w;
    // Match card padding (10px on sm+) + half pin height (5px) = 15px from card top
    const py = Math.max(12, Math.min(boardSize.h - 12, (pos.y / 100) * boardSize.h - halfH + 15));
    return { x: px, y: py };
  };

  const renderedLinks = board.links.map((link) => {
    const a = getPinPoint(link.a);
    const b = getPinPoint(link.b);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    // Gentle catenary sag on horizontal links; softer on steep diagonals so titles stay legible
    const horizRatio = dist > 1 ? Math.abs(dx) / dist : 1;
    const sag = Math.min(34, Math.max(12, dist * 0.11 * horizRatio));
    const cx = (a.x + b.x) * 0.5;
    const cy = Math.min(boardSize.h - 14, (a.y + b.y) * 0.5 + sag);
    // Quadratic bezier midpoint at t = 0.5
    const mx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
    const my = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
    const badgePadX = boardSize.w < 640 ? 78 : 96;
    const clampedMx = Math.max(badgePadX, Math.min(boardSize.w - badgePadX, mx));
    const clampedMy = Math.max(22, Math.min(boardSize.h - 22, my));
    const contra = isContradictionLink(caseDef, link.a, link.b);
    const req = isRequiredLink(caseDef, link.a, link.b);
    const labelKey = findMatchingLinkLabelKey(caseDef, link.a, link.b);
    const pathD = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
    return { link, a, b, pathD, clampedMx, clampedMy, contra, req, labelKey };
  });

  const connectedToneByCard: Record<string, 'contra' | 'req' | 'other'> = {};
  for (const r of renderedLinks) {
    const tone = r.contra ? 'contra' : r.req ? 'req' : 'other';
    for (const id of [r.link.a, r.link.b]) {
      const prev = connectedToneByCard[id];
      if (tone === 'contra' || (tone === 'req' && prev !== 'contra') || !prev) {
        connectedToneByCard[id] = tone;
      }
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-2 sm:p-5">
      <div
        role="dialog"
        aria-label={t('board.title')}
        className="paper-panel animate-panel flex h-[92dvh] max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-xl"
      >
        {/* Header (pinned at top so Close & Clear remain reachable) */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#6b4c30] bg-[#efe3c8] px-3 py-2 sm:gap-3 sm:px-5 sm:py-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#231811] sm:text-2xl">{t('board.title')}</h2>
            <p className="text-[11px] leading-snug text-[#5d4a3a] sm:text-xs">
              {selectedClue
                ? t('board.selectModeHint', { name: t(selectedClue.nameKey) })
                : t('board.instructions')}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="font-mono-num text-[11px] font-semibold text-[#5d4a3a] sm:text-xs">
              {t('board.linkedCount', { count: board.links.length })}
            </span>
            <button
              type="button"
              onClick={clearBoardLinks}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] px-2 py-1 text-[11px] font-semibold text-[#3b281a] hover:bg-[#f2e2c2] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('board.clearLinks')}
            </button>
            <button
              type="button"
              onClick={() => setModal('none')}
              aria-label={t('menu.close')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] text-[#3b281a] hover:bg-[#f2e2c2] sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable body on mobile/short viewports; fixed split on desktop (lg+) */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:overflow-hidden">
          {/* Corkboard Drag & Red-String Area */}
          <div
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
            className="corkboard-bg relative h-[320px] shrink-0 overflow-hidden border-b-2 border-[#6b4c30] sm:h-[380px] lg:h-auto lg:min-h-[280px] lg:flex-1 lg:shrink"
          >
          {collectedClues.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6">
              <div className="paper-panel max-w-md rounded-xl p-5 text-center text-sm font-medium text-[#3b281a]">
                {t('journal.noCluesYet')}
              </div>
            </div>
          ) : (
            collectedClues.map((clue) => {
              const pos = board.cardPositions[clue.id] ?? { x: clue.boardX, y: clue.boardY };
              const isSelected = selectedClueId === clue.id;
              const tone = connectedToneByCard[clue.id];
              return (
                <button
                  key={clue.id}
                  ref={(node) => {
                    cardRefs.current[clue.id] = node;
                  }}
                  type="button"
                  onPointerDown={() => {
                    dragMovedRef.current = false;
                    setDraggingId(clue.id);
                  }}
                  onClick={() => handleCardClick(clue.id)}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute w-[116px] touch-none cursor-grab select-none rounded-lg border-2 p-1.5 text-left shadow-lg transition active:cursor-grabbing sm:w-44 sm:p-2.5 ${
                    isSelected
                      ? 'z-[18] border-[#d92626] bg-[#fff3cf] ring-2 ring-[#f4cb66]'
                      : tone === 'contra'
                        ? 'z-10 border-[#c92a2a] bg-[#fff6ef] hover:bg-[#fffaf0]'
                        : tone === 'req'
                          ? 'z-10 border-[#9e332c] bg-[#fdf6e7] hover:bg-[#fffaf0]'
                          : 'z-10 border-[#735133] bg-[#fdf6e7] hover:bg-[#fffaf0]'
                  }`}
                >
                  {/* Pin head */}
                  <span
                    className={`mx-auto mb-1 block h-2.5 w-2.5 rounded-full shadow-sm ${
                      tone === 'contra'
                        ? 'bg-[#e03131] ring-2 ring-[#ffd43b]'
                        : 'bg-[#b52a24]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#7c5838] sm:text-[11px]">
                    {t(
                      clue.kind === 'physical'
                        ? 'journal.kindPhysical'
                        : clue.kind === 'document'
                          ? 'journal.kindDocument'
                          : 'journal.kindTestimony',
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold leading-snug text-[#231811] sm:text-xs">
                    {t(clue.nameKey)}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#5d4a3a] sm:mt-1 sm:text-[11px]">
                    {t(clue.descKey)}
                  </p>
                </button>
              );
            })
          )}

          {/* Pin-to-Pin Red Strings Overlay (above cards so links are never hidden underneath) */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            viewBox={`0 0 ${boardSize.w} ${boardSize.h}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <filter id="stringShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#1a0e08" floodOpacity="0.55" />
              </filter>
            </defs>
            {renderedLinks.map(({ link, a, b, pathD, contra, req }) => (
              <g key={`${link.a}-${link.b}`} filter="url(#stringShadow)">
                {/* Contrast outline so pale/red yarn stays crisp across cream cards */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={contra ? '#3b0909' : req ? '#2b120e' : '#3a2a1d'}
                  strokeOpacity="0.45"
                  strokeWidth={contra ? 7 : req ? 5.5 : 4.5}
                  strokeLinecap="round"
                  strokeDasharray={req ? undefined : '7 6'}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={contra ? '#ef233c' : req ? '#c92a2a' : '#f1dfb8'}
                  strokeOpacity="0.95"
                  strokeWidth={contra ? 3.8 : req ? 3.0 : 2.5}
                  strokeLinecap="round"
                  strokeDasharray={req ? undefined : '7 6'}
                />
                <circle
                  cx={a.x}
                  cy={a.y}
                  r={contra ? 5 : 4}
                  fill={contra ? '#ffd43b' : '#fff3e0'}
                  stroke={contra ? '#9b1c1c' : '#7f1d1d'}
                  strokeWidth="1.8"
                />
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={contra ? 5 : 4}
                  fill={contra ? '#ffd43b' : '#fff3e0'}
                  stroke={contra ? '#9b1c1c' : '#7f1d1d'}
                  strokeWidth="1.8"
                />
              </g>
            ))}
          </svg>

          {/* HTML Link Label Badges (above strings & cards, never clipped or misaligned) */}
          {renderedLinks.map(({ link, clampedMx, clampedMy, contra, labelKey }) =>
            labelKey ? (
              <div
                key={`lbl-${link.a}-${link.b}`}
                style={{
                  left: `${clampedMx}px`,
                  top: `${clampedMy}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`pointer-events-none absolute z-30 hidden max-w-[230px] rounded-md border px-2.5 py-1 text-center text-[11px] font-bold leading-tight text-[#fff8e8] shadow-md sm:block ${
                  contra
                    ? 'border-[#ffd43b] bg-[#8c1f1c]'
                    : 'border-[#f4cb66] bg-[#2b1c12]/95'
                }`}
              >
                {t(labelKey)}
              </div>
            ) : null,
          )}
        </div>

        {/* Compact link labels strip for narrow mobile screens so strings & cards stay unobstructed */}
        {renderedLinks.some((r) => r.labelKey) && (
          <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-[#6b4c30]/40 bg-[#e6d5b2] px-3 py-2 sm:hidden">
            {renderedLinks.map(({ link, contra, labelKey }) =>
              labelKey ? (
                <span
                  key={`m-lbl-${link.a}-${link.b}`}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold leading-snug text-[#fff8e8] ${
                    contra
                      ? 'border-[#ffd43b] bg-[#8c1f1c]'
                      : 'border-[#f4cb66] bg-[#2b1c12]/95'
                  }`}
                >
                  {t(labelKey)}
                </span>
              ) : null,
            )}
          </div>
        )}

        {/* Bottom Deduction Controls: Timeline Order + Prime Suspect + Submit */}
        <div className="grid shrink-0 gap-3 bg-[#efe3c8] p-3 pb-5 sm:gap-4 sm:p-4 lg:grid-cols-[1.5fr_1fr_auto] lg:items-end lg:pb-4">
          {/* Timeline ordering */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#3b281a]">
              <span>{t('board.timelineTitle')}</span>
              {board.contradictionFound && (
                <span className="flex items-center gap-1 text-[#9e2f2b]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('board.contradictionFound')}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {board.timelineOrder.map((cid, idx) => {
                const c = caseDef.clues.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <div
                    key={cid}
                    className="flex items-center gap-1 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] px-2 py-1 text-xs"
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveTimelineClue(idx, idx - 1)}
                      aria-label={t('board.moveLeft')}
                      className="cursor-pointer rounded p-0.5 text-[#5d4a3a] hover:bg-[#ead8b4] disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-num font-bold text-[#8a653f]">{idx + 1}.</span>
                    <span className="max-w-[120px] truncate font-semibold text-[#231811]">
                      {t(c.nameKey)}
                    </span>
                    <button
                      type="button"
                      disabled={idx === board.timelineOrder.length - 1}
                      onClick={() => moveTimelineClue(idx, idx + 1)}
                      aria-label={t('board.moveRight')}
                      className="cursor-pointer rounded p-0.5 text-[#5d4a3a] hover:bg-[#ead8b4] disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Culprit Selector */}
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#3b281a]">
              {t('board.culpritTitle')}
            </span>
            <select
              value={board.hypothesisCulpritId}
              onChange={(e) => setHypothesisCulprit(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-[#8a653f] bg-[#fff9ec] px-3 py-2 text-sm font-semibold text-[#231811] focus:outline-none focus:ring-2 focus:ring-[#c97f1d]"
            >
              <option value="">{t('board.selectCulprit')}</option>
              {caseDef.suspects.map((s) => {
                const npc = NPCS.find((n) => n.id === s.npcId);
                return (
                  <option key={s.npcId} value={s.npcId}>
                    {npc ? t(npc.nameKey) : s.npcId} — {t(s.roleKey)}
                  </option>
                );
              })}
            </select>
          </label>

          {/* Submit */}
          <button
            type="button"
            disabled={!board.hypothesisCulpritId}
            onClick={() => submitDeduction()}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#f4cb66] bg-[#2e5c44] px-5 py-2.5 text-sm font-bold text-amber-50 shadow-md transition hover:bg-[#386f53] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{t('board.submit')}</span>
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}

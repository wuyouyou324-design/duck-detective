import { useRef, useState } from 'react';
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
  const dragMovedRef = useRef(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const collectedClues = caseDef.clues.filter((c) => collectedIds.includes(c.id));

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

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-5">
      <div
        role="dialog"
        aria-label={t('board.title')}
        className="paper-panel animate-panel flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#6b4c30] bg-[#efe3c8] px-5 py-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#231811]">{t('board.title')}</h2>
            <p className="text-xs text-[#5d4a3a]">
              {selectedClue
                ? t('board.selectModeHint', { name: t(selectedClue.nameKey) })
                : t('board.instructions')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-num text-xs font-semibold text-[#5d4a3a]">
              {t('board.linkedCount', { count: board.links.length })}
            </span>
            <button
              type="button"
              onClick={clearBoardLinks}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] px-3 py-1.5 text-xs font-semibold text-[#3b281a] hover:bg-[#f2e2c2]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('board.clearLinks')}
            </button>
            <button
              type="button"
              onClick={() => setModal('none')}
              aria-label={t('menu.close')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] text-[#3b281a] hover:bg-[#f2e2c2]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Corkboard Drag & Red-String Area */}
        <div
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingId(null)}
          onPointerLeave={() => setDraggingId(null)}
          className="corkboard-bg relative min-h-[260px] flex-1 overflow-hidden border-b-2 border-[#6b4c30]"
        >
          {/* SVG Red Strings */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {board.links.map((link) => {
              const pA = board.cardPositions[link.a] ?? { x: 20, y: 20 };
              const pB = board.cardPositions[link.b] ?? { x: 80, y: 80 };
              const contra = isContradictionLink(caseDef, link.a, link.b);
              const req = isRequiredLink(caseDef, link.a, link.b);
              const mx = (pA.x + pB.x) * 0.5;
              const my = (pA.y + pB.y) * 0.5;
              const labelKey = findMatchingLinkLabelKey(caseDef, link.a, link.b);
              return (
                <g key={`${link.a}-${link.b}`}>
                  <line
                    x1={`${pA.x}%`}
                    y1={`${pA.y}%`}
                    x2={`${pB.x}%`}
                    y2={`${pB.y}%`}
                    stroke={contra ? '#d92626' : req ? '#b82a24' : '#e6d6b8'}
                    strokeWidth={contra ? 5 : req ? 3.5 : 2.5}
                    strokeDasharray={req ? undefined : '6 5'}
                  />
                  {labelKey && (
                    <g>
                      <rect
                        x={`${mx - 12}%`}
                        y={`${my - 3.5}%`}
                        width="24%"
                        height="26"
                        rx="5"
                        fill={contra ? '#8c1f1c' : '#2b1c12'}
                        stroke="#f4cb66"
                        strokeWidth="1.2"
                      />
                      <text
                        x={`${mx}%`}
                        y={`${my + 0.5}%`}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#fff8e8"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {t(labelKey).slice(0, 34)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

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
              return (
                <button
                  key={clue.id}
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
                  className={`absolute w-44 cursor-grab select-none rounded-lg border-2 p-2.5 text-left shadow-lg transition active:cursor-grabbing ${
                    isSelected
                      ? 'z-20 border-[#d92626] bg-[#fff3cf] ring-2 ring-[#f4cb66]'
                      : 'z-10 border-[#735133] bg-[#fdf6e7] hover:bg-[#fffaf0]'
                  }`}
                >
                  {/* Pin head */}
                  <span
                    className="mx-auto mb-1 block h-2.5 w-2.5 rounded-full bg-[#b52a24] shadow-sm"
                    aria-hidden="true"
                  />
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7c5838]">
                    {t(
                      clue.kind === 'physical'
                        ? 'journal.kindPhysical'
                        : clue.kind === 'document'
                          ? 'journal.kindDocument'
                          : 'journal.kindTestimony',
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-bold leading-snug text-[#231811]">
                    {t(clue.nameKey)}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#5d4a3a]">
                    {t(clue.descKey)}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Bottom Deduction Controls: Timeline Order + Prime Suspect + Submit */}
        <div className="grid gap-4 bg-[#efe3c8] p-4 lg:grid-cols-[1.5fr_1fr_auto] lg:items-end">
          {/* Timeline ordering */}
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-[#3b281a]">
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
  );
}

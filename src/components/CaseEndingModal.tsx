import { useTranslation } from 'react-i18next';
import { Award, RotateCcw, ArrowRight, Home } from 'lucide-react';
import { SEASON_1_CASES } from '../data/cases';
import { useGameStore } from '../store/gameStore';

export function CaseEndingModal() {
  const { t } = useTranslation();
  const outcome = useGameStore((s) => s.lastOutcome);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const setPhase = useGameStore((s) => s.setPhase);

  if (!outcome) return null;

  const caseIdx = SEASON_1_CASES.findIndex((c) => c.id === outcome.caseId);
  const caseDef = SEASON_1_CASES[caseIdx] ?? SEASON_1_CASES[0];
  const nextCase = SEASON_1_CASES[caseIdx + 1];

  const mins = Math.floor(outcome.elapsedSeconds / 60);
  const secs = outcome.elapsedSeconds % 60;
  const formattedTime = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
      <div
        role="dialog"
        aria-label={outcome.perfect ? t('ending.solvedTitle') : t('ending.partialTitle')}
        className="paper-panel animate-panel w-full max-w-2xl rounded-xl p-6 sm:p-7"
      >
        <div className="flex items-center gap-3 border-b border-[#6b4c30]/30 pb-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#3b281a] text-amber-50 ${
              outcome.perfect ? 'bg-[#2e5c44]' : 'bg-[#a0631d]'
            }`}
          >
            <Award className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="font-mono-num text-xs font-bold text-[#7c5838]">
              {t('hud.caseLabel', { num: caseDef.number })} · {t(caseDef.titleKey)}
            </div>
            <h2 className="font-display text-3xl font-bold text-[#231811]">
              {outcome.perfect ? t('ending.solvedTitle') : t('ending.partialTitle')}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#231811]">
          {outcome.perfect ? t(caseDef.endingTrueKey) : t(caseDef.endingPartialKey)}
        </p>

        {/* Metrics grid */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.accuracy')}
            </div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-[#231811]">
              {outcome.accuracy}%
            </div>
          </div>
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.cluesFound')}
            </div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-[#231811]">
              {outcome.cluesFound}/{outcome.totalClues}
            </div>
          </div>
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.linksMatched')}
            </div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-[#231811]">
              {outcome.linksCorrect}/{outcome.totalLinks}
            </div>
          </div>
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.contradiction')}
            </div>
            <div className={`mt-0.5 text-sm font-bold ${outcome.contradictionFound ? 'text-[#2e5c44]' : 'text-[#9e2f2b]'}`}>
              {outcome.contradictionFound ? t('ending.yes') : t('ending.no')}
            </div>
          </div>
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.culprit')}
            </div>
            <div className={`mt-0.5 text-sm font-bold ${outcome.culpritCorrect ? 'text-[#2e5c44]' : 'text-[#9e2f2b]'}`}>
              {outcome.culpritCorrect ? t('ending.correct') : t('ending.incorrect')}
            </div>
          </div>
          <div className="rounded-lg border border-[#8a653f]/35 bg-[#fff9ec] p-3">
            <div className="text-[11px] font-semibold uppercase text-[#7c5838]">
              {t('ending.timeElapsed')}
            </div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-[#231811]">
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Overarching Season Thread */}
        <div className="mt-4 rounded-lg border border-[#8a653f]/35 bg-[#efe3c8] p-3.5 text-xs leading-relaxed text-[#3b281a]">
          <strong className="uppercase tracking-wide text-[#7c5838]">{t('journal.overarching')}: </strong>
          {t(caseDef.overarchingNoteKey)}
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setPhase('title')}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] px-4 py-2 text-sm font-semibold text-[#231811] hover:bg-[#f2e2c2]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            {t('menu.backToTitle')}
          </button>
          <button
            type="button"
            onClick={() => startNewGame(caseDef.id)}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] px-4 py-2 text-sm font-semibold text-[#231811] hover:bg-[#f2e2c2]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {t('menu.replayCase')}
          </button>
          {nextCase && (
            <button
              type="button"
              data-start="true"
              onClick={() => startNewGame(nextCase.id)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#f4cb66] bg-[#d1871f] px-5 py-2 text-sm font-bold text-[#1f130a] hover:bg-[#e19729]"
            >
              <span>{t('menu.nextCase')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

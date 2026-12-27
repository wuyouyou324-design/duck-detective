import { useTranslation } from 'react-i18next';
import { X, CheckCircle2, Lock, Play } from 'lucide-react';
import { SEASON_1_CASES } from '../data/cases';
import { useGameStore } from '../store/gameStore';

interface CaseSelectModalProps {
  onClose: () => void;
}

export function CaseSelectModal({ onClose }: CaseSelectModalProps) {
  const { t } = useTranslation();
  const solvedCaseIds = useGameStore((s) => s.solvedCaseIds);
  const startNewGame = useGameStore((s) => s.startNewGame);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div
        role="dialog"
        aria-label={t('menu.caseSelect')}
        className="paper-panel animate-panel w-full max-w-2xl rounded-xl p-5 sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#6b4c30]/30 pb-3">
          <h2 className="font-display text-2xl font-bold text-[#231811]">{t('menu.caseSelect')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('menu.close')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] text-[#3b281a] hover:bg-[#f2e2c2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {SEASON_1_CASES.map((c, idx) => {
            const solved = solvedCaseIds.includes(c.id);
            const unlocked = idx === 0 || solvedCaseIds.includes(SEASON_1_CASES[idx - 1].id);
            return (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#8a653f]/45 bg-[#fff9ec] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#7c5838]">
                    <span className="font-mono-num font-bold">
                      {t('hud.caseLabel', { num: c.number })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t(c.subtitleKey)}</span>
                    {solved && (
                      <CheckCircle2 className="h-4 w-4 text-[#2e5c44]" aria-label={t('ending.solvedTitle')} />
                    )}
                  </div>
                  <h3 className="font-display mt-0.5 text-lg font-bold text-[#231811]">
                    {t(c.titleKey)}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#5d4a3a]">
                    {unlocked ? t(c.introKey) : t('menu.locked')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    onClose();
                    startNewGame(c.id);
                  }}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c97f1d] bg-[#d1871f] px-4 py-2 text-xs font-bold text-[#1f130a] transition hover:bg-[#e19729] disabled:cursor-not-allowed disabled:border-[#8a653f]/30 disabled:bg-[#dfd2b8] disabled:text-[#7c6650]"
                >
                  {unlocked ? <Play className="h-3.5 w-3.5 fill-current" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>{unlocked ? t('menu.playCase') : t('menu.locked')}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

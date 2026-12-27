import { useTranslation } from 'react-i18next';
import { BookOpen, Network, Pause, Volume2, VolumeX, MapPin, Search } from 'lucide-react';
import { SEASON_1_CASES } from '../data/cases';
import { TOWN_LOCATIONS } from '../data/locations';
import { useGameStore } from '../store/gameStore';

export function Hud() {
  const { t } = useTranslation();
  const currentCaseId = useGameStore((s) => s.currentCaseId);
  const collectedClues = useGameStore((s) => s.collectedClues[s.currentCaseId] ?? []);
  const locationId = useGameStore((s) => s.currentLocationId);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const muted = useGameStore((s) => s.settings.muted);
  const toast = useGameStore((s) => s.toast);
  const modal = useGameStore((s) => s.modal);
  const setModal = useGameStore((s) => s.setModal);
  const setPhase = useGameStore((s) => s.setPhase);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const caseDef = SEASON_1_CASES.find((c) => c.id === currentCaseId) ?? SEASON_1_CASES[0];
  const loc = TOWN_LOCATIONS.find((l) => l.id === locationId) ?? TOWN_LOCATIONS[0];
  const readyForBoard = collectedClues.length >= 3;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Row: Compact perimeter clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-left: Case & District plaque */}
        <div className="wood-panel max-w-xs rounded-lg px-4 py-2.5 sm:max-w-sm">
          <div className="flex items-center gap-2 text-xs text-amber-300">
            <span className="font-mono-num font-semibold">
              {t('hud.caseLabel', { num: caseDef.number })}
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1 truncate text-amber-100/90">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t(loc.nameKey)}
            </span>
          </div>
          <div className="font-display mt-0.5 truncate text-base font-bold text-amber-50">
            {t(caseDef.titleKey)}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-amber-200/90">
            <Search className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="font-mono-num">
              {t('hud.clues')}: {collectedClues.length}/{caseDef.clues.length}
            </span>
          </div>
        </div>

        {/* Top-right: Compact utility icon buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setModal(modal === 'journal' ? 'none' : 'journal');
            }}
            aria-label={t('hud.journal')}
            className="wood-panel flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-amber-50 transition hover:bg-[#463123]"
          >
            <BookOpen className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{t('hud.journal')}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setModal(modal === 'deduction' ? 'none' : 'deduction');
            }}
            aria-label={t('hud.board')}
            className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold shadow-lg transition ${
              readyForBoard
                ? 'border-[#f4cb66] bg-[#d1871f] text-[#1f130a] hover:bg-[#e19729]'
                : 'wood-panel text-amber-50 hover:bg-[#463123]'
            }`}
          >
            <Network className="h-4 w-4" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{t('hud.board')}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              void updateSettings({ muted: !muted });
            }}
            aria-label={muted ? t('hud.unmute') : t('hud.mute')}
            className="wood-panel flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-amber-100 transition hover:bg-[#463123]"
          >
            {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPhase('paused');
            }}
            aria-label={t('hud.pause')}
            className="wood-panel flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-amber-100 transition hover:bg-[#463123]"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom area: Contextual interact prompt + quiet objective line */}
      <div className="flex flex-col items-center gap-2">
        {toast && (
          <div
            role="status"
            className={`animate-toast fixed bottom-24 left-1/2 z-30 rounded-lg border px-4 py-2 text-sm font-semibold shadow-xl ${
              toast.tone === 'contradiction'
                ? 'border-red-300 bg-[#8d2623] text-amber-50'
                : toast.tone === 'clue'
                  ? 'border-[#f4cb66] bg-[#2a1d15] text-amber-200'
                  : 'border-emerald-300/60 bg-[#1f3c2d] text-emerald-50'
            }`}
          >
            {toast.text}
          </div>
        )}

        {nearbyPrompt && modal === 'none' && (
          <div className="wood-panel flex items-center gap-2.5 rounded-lg border-[#f4cb66] px-4 py-2 text-sm font-semibold text-amber-50">
            <kbd className="font-mono-num rounded bg-[#f4cb66] px-2 py-0.5 text-xs font-bold text-[#1f130a]">
              E
            </kbd>
            <span>
              {nearbyPrompt.kind === 'npc'
                ? t('hud.interactTalk', { name: nearbyPrompt.label })
                : t('hud.interactClue', { name: nearbyPrompt.label })}
            </span>
          </div>
        )}

        {modal === 'none' && (
          <p className="rounded bg-[#1e140e]/75 px-3 py-1 text-center text-xs font-medium text-amber-100/95">
            {readyForBoard ? t('hud.objectiveReady') : t('hud.objective')}
          </p>
        )}
      </div>
    </div>
  );
}

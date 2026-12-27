import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { SEASON_1_CASES } from '../data/cases';
import { NPCS } from '../data/npcs';
import { useGameStore } from '../store/gameStore';

export function JournalModal() {
  const { t } = useTranslation();
  const currentCaseId = useGameStore((s) => s.currentCaseId);
  const collectedIds = useGameStore((s) => s.collectedClues[s.currentCaseId] ?? []);
  const setModal = useGameStore((s) => s.setModal);
  const [tab, setTab] = useState<'evidence' | 'suspects' | 'overview'>('evidence');

  const caseDef = SEASON_1_CASES.find((c) => c.id === currentCaseId) ?? SEASON_1_CASES[0];
  const collectedClues = caseDef.clues.filter((c) => collectedIds.includes(c.id));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-label={t('journal.title')}
        className="paper-panel animate-panel flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-[#6b4c30]/35 bg-[#efe3c8] px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#231811]">{t('journal.title')}</h2>
            <p className="text-xs text-[#5d4a3a]">
              {t('hud.caseLabel', { num: caseDef.number })} · {t(caseDef.titleKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal('none')}
            aria-label={t('menu.close')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#8a653f]/50 bg-[#fff9ec] text-[#3b281a] hover:bg-[#f2e2c2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Tabs */}
        <div className="flex gap-1 border-b border-[#6b4c30]/25 bg-[#e6d7b9] px-5 py-2">
          {(['evidence', 'suspects', 'overview'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                tab === key
                  ? 'bg-[#2a1d15] text-amber-100 shadow-sm'
                  : 'text-[#4a3525] hover:bg-[#dac8a5]'
              }`}
            >
              {key === 'evidence'
                ? t('journal.tabEvidence')
                : key === 'suspects'
                  ? t('journal.tabSuspects')
                  : t('journal.tabOverview')}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'evidence' && (
            collectedClues.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#5d4a3a]">{t('journal.noCluesYet')}</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {collectedClues.map((clue) => (
                  <div
                    key={clue.id}
                    className="rounded-lg border border-[#8a653f]/40 bg-[#fff9ec] p-3.5"
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8a653f]">
                      {t(
                        clue.kind === 'physical'
                          ? 'journal.kindPhysical'
                          : clue.kind === 'document'
                            ? 'journal.kindDocument'
                            : 'journal.kindTestimony',
                      )}
                    </div>
                    <h3 className="font-display mt-0.5 text-base font-bold text-[#231811]">
                      {t(clue.nameKey)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4f3d2f]">{t(clue.descKey)}</p>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'suspects' && (
            <div className="space-y-3">
              {caseDef.suspects.map((s) => {
                const npc = NPCS.find((n) => n.id === s.npcId);
                return (
                  <div
                    key={s.npcId}
                    className="flex gap-3.5 rounded-lg border border-[#8a653f]/40 bg-[#fff9ec] p-4"
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#3b281a] text-base font-bold text-amber-50"
                      style={{ backgroundColor: npc?.accentColor ?? '#6b4c30' }}
                      aria-hidden="true"
                    >
                      {npc ? t(npc.nameKey).charAt(0) : '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="font-display text-base font-bold text-[#231811]">
                          {npc ? t(npc.nameKey) : s.npcId}
                        </h3>
                        <span className="text-xs text-[#6b4c30]">{t(s.roleKey)}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#3b281a]">
                        <strong>{t('journal.alibi')}:</strong> {t(s.alibiKey)}
                      </p>
                      <p className="mt-1 text-xs text-[#5d4a3a]">
                        <strong>{t('journal.motive')}:</strong> {t(s.motiveKey)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#8a653f]/40 bg-[#fff9ec] p-4">
                <h3 className="font-display text-lg font-bold text-[#231811]">
                  {t(caseDef.titleKey)} — {t(caseDef.subtitleKey)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3b281a]">{t(caseDef.introKey)}</p>
              </div>
              <div className="rounded-lg border border-[#8a653f]/35 bg-[#efe3c8] p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-[#7c5838]">
                  {t('journal.overarching')}
                </div>
                <p className="mt-1 text-sm text-[#2a1c12]">{t(caseDef.overarchingNoteKey)}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

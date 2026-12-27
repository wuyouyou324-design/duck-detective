import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { X, MessageSquare, Sparkles } from 'lucide-react';
import { NPCS } from '../data/npcs';
import { SEASON_1_CASES } from '../data/cases';
import { filterDialogueChoices } from '../game/rules';
import { audioManager } from '../audio/audioManager';
import { useGameStore } from '../store/gameStore';

export function DialoguePanel() {
  const { t } = useTranslation();
  const dialogue = useGameStore((s) => s.dialogue);
  const currentCaseId = useGameStore((s) => s.currentCaseId);
  const collectedClues = useGameStore((s) => s.collectedClues[s.currentCaseId] ?? []);
  const advanceDialogue = useGameStore((s) => s.advanceDialogue);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  const npc = useMemo(() => NPCS.find((n) => n.id === dialogue?.npcId) ?? null, [dialogue?.npcId]);
  const nodes = useMemo(() => {
    if (!npc) return [];
    return npc.dialoguesByCase[currentCaseId] ?? npc.defaultDialogue;
  }, [npc, currentCaseId]);

  const currentNode = useMemo(
    () => nodes.find((n) => n.id === dialogue?.nodeId) ?? nodes[0] ?? null,
    [nodes, dialogue?.nodeId],
  );

  const choices = useMemo(
    () => (currentNode ? filterDialogueChoices(currentNode.choices, collectedClues) : []),
    [currentNode, collectedClues],
  );

  useEffect(() => {
    if (npc && currentNode) {
      audioManager.playVoiceBlip(npc.voicePitch);
    }
  }, [npc, currentNode]);

  if (!dialogue || !npc || !currentNode) return null;

  const caseDef = SEASON_1_CASES.find((c) => c.id === currentCaseId);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-4 sm:p-6">
      <div
        role="dialog"
        aria-label={t(npc.nameKey)}
        className="paper-panel animate-panel w-full max-w-3xl rounded-xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#6b4c30]/25 pb-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#3b281a] text-lg font-bold text-amber-50 shadow-sm"
              style={{ backgroundColor: npc.accentColor }}
              aria-hidden="true"
            >
              {t(npc.nameKey).charAt(0)}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#231811]">{t(npc.nameKey)}</h2>
              <p className="text-xs font-medium text-[#6b4c30]">{t(npc.titleKey)}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDialogue}
            aria-label={t('menu.close')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#6b4c30]/35 text-[#3b281a] transition hover:bg-[#e5d5b6]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#231811]">{t(currentNode.textKey)}</p>

        <div className="mt-5 flex flex-col gap-2">
          {choices.map((ch) => {
            const grantedClue = ch.grantsClueId
              ? caseDef?.clues.find((c) => c.id === ch.grantsClueId)
              : undefined;
            const isClueLockedChoice = Boolean(ch.requiresClueId);
            const grantsNewClue = Boolean(
              ch.grantsClueId && !collectedClues.includes(ch.grantsClueId),
            );
            return (
              <button
                key={ch.labelKey}
                type="button"
                onClick={() =>
                  advanceDialogue(
                    ch.nextNodeId,
                    ch.grantsClueId,
                    ch.close,
                    grantedClue ? t('hud.clueCollected', { name: t(grantedClue.nameKey) }) : undefined,
                  )
                }
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-2.5 text-left text-sm font-semibold text-[#2a1c12] transition hover:border-[#b5721d] hover:bg-[#fceac2] focus-visible:outline-2 focus-visible:outline-[#c97f1d] ${
                  grantsNewClue
                    ? 'border-[#d1871f] bg-[#fff4d8]'
                    : 'border-[#8a653f]/50 bg-[#fff9ec]'
                }`}
              >
                {isClueLockedChoice || grantsNewClue ? (
                  <Sparkles className="h-4 w-4 shrink-0 text-[#b5721d]" aria-hidden="true" />
                ) : (
                  <MessageSquare className="h-4 w-4 shrink-0 text-[#6b4c30]" aria-hidden="true" />
                )}
                <span>{t(ch.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

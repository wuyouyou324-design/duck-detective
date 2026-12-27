import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DuckDetectiveEngine, getCaseById } from './game/engine';
import { useGameStore } from './store/gameStore';
import { TitleScreen } from './components/TitleScreen';
import { Hud } from './components/Hud';
import { DialoguePanel } from './components/DialoguePanel';
import { DeductionBoard } from './components/DeductionBoard';
import { JournalModal } from './components/JournalModal';
import { CaseSelectModal } from './components/CaseSelectModal';
import { PauseMenu } from './components/PauseMenu';
import { CaseEndingModal } from './components/CaseEndingModal';
import { MobileControls } from './components/MobileControls';

export default function App() {
  const { t } = useTranslation();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DuckDetectiveEngine | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [titleModal, setTitleModal] = useState<'none' | 'cases' | 'settings'>('none');

  const phase = useGameStore((s) => s.phase);
  const modal = useGameStore((s) => s.modal);
  const quality = useGameStore((s) => s.settings.quality);
  const teleportNonce = useGameStore((s) => s.teleportNonce);
  const saveSlots = useGameStore((s) => s.saveSlots);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const continueGame = useGameStore((s) => s.continueGame);

  // Hydrate IndexedDB settings & saves once
  useEffect(() => {
    void useGameStore.getState().hydrate();
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      useGameStore.getState().startNewGame();
    } else {
      document.body.dataset.state = 'title';
    }
  }, []);

  // Re-translate active interact prompt smoothly when language changes
  const lastPromptRef = useRef<{ kind: 'npc' | 'clue'; id: string; labelKey: string } | null>(null);
  const tRef = useRef(t);
  tRef.current = t;

  // Mount Three.js + Rapier3D engine ONCE
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new DuckDetectiveEngine(mountRef.current, {
      getPhase: () => useGameStore.getState().phase,
      getModal: () => useGameStore.getState().modal,
      getCurrentCase: () => getCaseById(useGameStore.getState().currentCaseId),
      getCollectedClues: () => {
        const s = useGameStore.getState();
        return s.collectedClues[s.currentCaseId] ?? [];
      },
      getQuality: () => useGameStore.getState().settings.quality,
      getSensitivity: () => useGameStore.getState().settings.mouseSensitivity,
      getInvertY: () => useGameStore.getState().settings.invertY,
      onLocationChange: (locId) => useGameStore.getState().setLocationId(locId),
      onNearbyPrompt: (p) => {
        lastPromptRef.current = p;
        useGameStore
          .getState()
          .setNearbyPrompt(p ? { kind: p.kind, id: p.id, label: tRef.current(p.labelKey) } : null);
      },
      onInteractClue: (clueId) => {
        const s = useGameStore.getState();
        const c = getCaseById(s.currentCaseId).clues.find((x) => x.id === clueId);
        const toastText = c ? tRef.current('hud.clueCollected', { name: tRef.current(c.nameKey) }) : undefined;
        s.collectClue(clueId, toastText);
      },
      onInteractNpc: (npcId) => {
        useGameStore.getState().openDialogue(npcId);
      },
      onPlayerTransform: (pos, yaw) => {
        useGameStore.getState().setPlayerTransform(pos, yaw);
      },
      onTickElapsed: (dt) => {
        useGameStore.getState().tickElapsed(dt);
      },
      onReady: () => setSceneReady(true),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync player teleport requests (New Game / Load Save / Switch Case)
  useEffect(() => {
    if (teleportNonce === 0) return;
    const s = useGameStore.getState();
    engineRef.current?.teleportPlayer(s.playerPos, s.playerYaw);
    engineRef.current?.syncCaseWorld(getCaseById(s.currentCaseId));
  }, [teleportNonce]);

  // Sync graphics quality changes live
  useEffect(() => {
    engineRef.current?.applyQuality(quality);
  }, [quality]);

  // Keep nearby prompt text synced when user switches language
  const locale = useGameStore((s) => s.settings.locale);
  useEffect(() => {
    const p = lastPromptRef.current;
    if (p) {
      useGameStore.getState().setNearbyPrompt({ kind: p.kind, id: p.id, label: t(p.labelKey) });
    }
  }, [locale, t]);

  // Global keyboard shortcuts (Enter/Space on Title, Tab Board, J Journal, Esc Pause)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (state.phase === 'title') {
        if (titleModal !== 'none' && e.code === 'Escape') {
          setTitleModal('none');
          return;
        }
        if ((e.code === 'Enter' || e.code === 'Space') && titleModal === 'none') {
          e.preventDefault();
          state.startNewGame();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (state.phase === 'playing') {
          if (state.modal !== 'none') {
            state.setModal('none');
            if (state.dialogue) state.closeDialogue();
          } else {
            state.setPhase('paused');
          }
        } else if (state.phase === 'paused') {
          state.setPhase('playing');
        }
      } else if (e.code === 'Tab' && state.phase === 'playing') {
        e.preventDefault();
        state.setModal(state.modal === 'deduction' ? 'none' : 'deduction');
      } else if (e.code === 'KeyJ' && state.phase === 'playing' && state.modal !== 'dialogue') {
        state.setModal(state.modal === 'journal' ? 'none' : 'journal');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [titleModal]);

  const hasSave = Boolean(saveSlots.auto || saveSlots.slot_1 || saveSlots.slot_2 || saveSlots.slot_3);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1e1610]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        data-testid="game-canvas"
        className="fixed inset-0 h-full w-full"
      />

      {/* Gentle initial scene boot fade */}
      {!sceneReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#231811] text-amber-100">
          <p className="font-display text-3xl font-bold tracking-tight">{t('app.title')}</p>
          <p className="mt-2 text-xs text-amber-200/80">{t('app.subtitle')}</p>
        </div>
      )}

      {phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          onStart={() => startNewGame()}
          onContinue={() => void continueGame()}
          onOpenCases={() => setTitleModal('cases')}
          onOpenSettings={() => setTitleModal('settings')}
        />
      )}

      {phase === 'title' && titleModal === 'cases' && (
        <CaseSelectModal onClose={() => setTitleModal('none')} />
      )}

      {phase === 'title' && titleModal === 'settings' && (
        <PauseMenu mode="settingsOnly" onCloseSettings={() => setTitleModal('none')} />
      )}

      {phase === 'playing' && <Hud />}
      {phase === 'playing' && modal === 'none' && <MobileControls engineRef={engineRef} />}
      {phase === 'playing' && modal === 'dialogue' && <DialoguePanel />}
      {phase === 'playing' && modal === 'deduction' && <DeductionBoard />}
      {phase === 'playing' && modal === 'journal' && <JournalModal />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'ending' && <CaseEndingModal />}
    </div>
  );
}

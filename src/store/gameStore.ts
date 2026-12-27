import { create } from 'zustand';
import { SEASON_1_CASES } from '../data/cases';
import { changeAppLanguage, detectBrowserLocale } from '../i18n';
import { audioManager } from '../audio/audioManager';
import {
  listAllSaveSlots,
  loadGameSlot,
  loadSettings,
  saveGameSlot,
  saveSettings,
} from '../persistence/db';
import {
  createInitialBoardState,
  evaluateDeduction,
  isContradictionLink,
  moveArrayItem,
  toggleLink,
} from '../game/rules';
import type {
  CaseDefinition,
  CaseOutcome,
  DeductionBoardState,
  GamePhase,
  GameSettings,
  LocaleCode,
  ModalType,
  SaveSlotData,
  Vec3,
} from '../types/game';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'clue' | 'contradiction' | 'success';
}

export interface DialogueSession {
  npcId: string;
  nodeId: string;
}

interface GameStoreState {
  phase: GamePhase;
  modal: ModalType;
  currentCaseId: string;
  solvedCaseIds: string[];
  collectedClues: Record<string, string[]>;
  talkedNpcs: Record<string, string[]>;
  boardStates: Record<string, DeductionBoardState>;
  currentLocationId: string;
  nearbyPrompt: { kind: 'npc' | 'clue'; id: string; label: string } | null;
  dialogue: DialogueSession | null;
  lastOutcome: CaseOutcome | null;
  elapsedSeconds: number;
  playerPos: Vec3;
  playerYaw: number;
  settings: GameSettings;
  saveSlots: Record<string, SaveSlotData>;
  toast: ToastMessage | null;
  teleportNonce: number;

  // Actions
  hydrate: () => Promise<void>;
  setPhase: (phase: GamePhase) => void;
  setModal: (modal: ModalType) => void;
  startNewGame: (caseId?: string) => void;
  selectCase: (caseId: string) => void;
  continueGame: () => Promise<boolean>;
  setLocationId: (locationId: string) => void;
  setNearbyPrompt: (prompt: { kind: 'npc' | 'clue'; id: string; label: string } | null) => void;
  collectClue: (clueId: string, toastLabel?: string) => void;
  openDialogue: (npcId: string) => void;
  advanceDialogue: (nodeId?: string, grantsClueId?: string, close?: boolean, clueToast?: string) => void;
  closeDialogue: () => void;
  updateBoardCardPos: (clueId: string, x: number, y: number) => void;
  toggleBoardLink: (a: string, b: string, contraToast?: string) => void;
  clearBoardLinks: () => void;
  moveTimelineClue: (fromIdx: number, toIdx: number) => void;
  setHypothesisCulprit: (npcId: string) => void;
  submitDeduction: () => CaseOutcome;
  setPlayerTransform: (pos: Vec3, yaw: number) => void;
  tickElapsed: (dt: number) => void;
  updateSettings: (patch: Partial<GameSettings>) => Promise<void>;
  setLocale: (locale: LocaleCode) => Promise<void>;
  saveToSlot: (slotId: string, toastText: string) => Promise<void>;
  loadFromSlot: (slotId: string, loadedText: string, missingText: string) => Promise<boolean>;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;
}

const DEFAULT_SETTINGS: GameSettings = {
  locale: 'en',
  quality: 'medium',
  masterVolume: 0.72,
  musicVolume: 0.42,
  sfxVolume: 0.85,
  mouseSensitivity: 1.0,
  invertY: false,
  muted: false,
};

let toastSeq = 1;
let toastTimer: number | null = null;

function getCaseDef(caseId: string): CaseDefinition {
  return SEASON_1_CASES.find((c) => c.id === caseId) ?? SEASON_1_CASES[0];
}

function makeDefaultBoards(): Record<string, DeductionBoardState> {
  const out: Record<string, DeductionBoardState> = {};
  for (const c of SEASON_1_CASES) {
    out[c.id] = createInitialBoardState(c);
  }
  return out;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'title',
  modal: 'none',
  currentCaseId: SEASON_1_CASES[0].id,
  solvedCaseIds: [],
  collectedClues: {},
  talkedNpcs: {},
  boardStates: makeDefaultBoards(),
  currentLocationId: 'square',
  nearbyPrompt: null,
  dialogue: null,
  lastOutcome: null,
  elapsedSeconds: 0,
  playerPos: { x: 0, y: 0, z: 6.2 },
  playerYaw: Math.PI,
  settings: DEFAULT_SETTINGS,
  saveSlots: {},
  toast: null,
  teleportNonce: 0,

  hydrate: async () => {
    const savedSettings = await loadSettings();
    const detected = detectBrowserLocale();
    const merged: GameSettings = {
      ...DEFAULT_SETTINGS,
      ...savedSettings,
      locale: savedSettings?.locale ?? detected,
    };
    await changeAppLanguage(merged.locale);
    audioManager.setVolumes(merged.masterVolume, merged.musicVolume, merged.sfxVolume, merged.muted);
    const saveSlots = await listAllSaveSlots();
    set({ settings: merged, saveSlots });
  },

  setPhase: (phase) => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = phase === 'ending' ? 'gameover' : phase;
    }
    set({ phase });
  },

  setModal: (modal) => set({ modal }),

  startNewGame: (caseId) => {
    const targetId = caseId ?? SEASON_1_CASES[0].id;
    const def = getCaseDef(targetId);
    audioManager.unlock();
    audioManager.setTimeOfDay(def.timeOfDay);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
    set((s) => ({
      phase: 'playing',
      modal: 'none',
      currentCaseId: targetId,
      collectedClues: { ...s.collectedClues, [targetId]: [] },
      boardStates: { ...s.boardStates, [targetId]: createInitialBoardState(def) },
      dialogue: null,
      lastOutcome: null,
      elapsedSeconds: 0,
      playerPos: { x: 0, y: 0, z: 6.2 },
      playerYaw: Math.PI,
      teleportNonce: s.teleportNonce + 1,
    }));
  },

  selectCase: (caseId) => {
    const def = getCaseDef(caseId);
    audioManager.unlock();
    audioManager.setTimeOfDay(def.timeOfDay);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
    set((s) => ({
      phase: 'playing',
      modal: 'none',
      currentCaseId: caseId,
      boardStates: s.boardStates[caseId]
        ? s.boardStates
        : { ...s.boardStates, [caseId]: createInitialBoardState(def) },
      dialogue: null,
      lastOutcome: null,
      elapsedSeconds: 0,
      playerPos: { x: 0, y: 0, z: 6.2 },
      playerYaw: Math.PI,
      teleportNonce: s.teleportNonce + 1,
    }));
  },

  continueGame: async () => {
    const auto = (await loadGameSlot('auto')) ?? (await loadGameSlot('slot_1'));
    if (!auto) {
      get().startNewGame();
      return false;
    }
    const def = getCaseDef(auto.currentCaseId);
    audioManager.unlock();
    audioManager.setTimeOfDay(def.timeOfDay);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
    set((s) => ({
      phase: 'playing',
      modal: 'none',
      currentCaseId: auto.currentCaseId,
      solvedCaseIds: auto.solvedCaseIds,
      collectedClues: auto.collectedClues,
      talkedNpcs: auto.talkedNpcs,
      boardStates: { ...makeDefaultBoards(), ...auto.boardStates },
      playerPos: auto.playerPos,
      playerYaw: auto.playerYaw,
      elapsedSeconds: auto.elapsedSeconds,
      teleportNonce: s.teleportNonce + 1,
    }));
    return true;
  },

  setLocationId: (currentLocationId) => set({ currentLocationId }),

  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),

  collectClue: (clueId, toastLabel) => {
    const { currentCaseId, collectedClues } = get();
    const list = collectedClues[currentCaseId] ?? [];
    if (list.includes(clueId)) return;
    audioManager.playClueFound();
    const nextCollected = { ...collectedClues, [currentCaseId]: [...list, clueId] };
    set({ collectedClues: nextCollected });
    if (toastLabel) get().showToast(toastLabel, 'clue');
    // Auto-save on clue discovery
    const state = get();
    void saveGameSlot({
      slotId: 'auto',
      savedAt: Date.now(),
      currentCaseId: state.currentCaseId,
      solvedCaseIds: state.solvedCaseIds,
      collectedClues: state.collectedClues,
      talkedNpcs: state.talkedNpcs,
      boardStates: state.boardStates,
      playerPos: state.playerPos,
      playerYaw: state.playerYaw,
      elapsedSeconds: state.elapsedSeconds,
      locale: state.settings.locale,
    }).then(async () => {
      const slots = await listAllSaveSlots();
      set({ saveSlots: slots });
    });
  },

  openDialogue: (npcId) => {
    audioManager.playClick();
    set((s) => {
      const talked = s.talkedNpcs[s.currentCaseId] ?? [];
      return {
        modal: 'dialogue',
        dialogue: { npcId, nodeId: 'start' },
        talkedNpcs: talked.includes(npcId)
          ? s.talkedNpcs
          : { ...s.talkedNpcs, [s.currentCaseId]: [...talked, npcId] },
      };
    });
  },

  advanceDialogue: (nodeId, grantsClueId, close, clueToast) => {
    if (grantsClueId) {
      get().collectClue(grantsClueId, clueToast);
    } else {
      audioManager.playClick();
    }
    if (close || !nodeId) {
      set({ modal: 'none', dialogue: null });
      return;
    }
    set((s) => (s.dialogue ? { dialogue: { ...s.dialogue, nodeId } } : {}));
  },

  closeDialogue: () => set({ modal: 'none', dialogue: null }),

  updateBoardCardPos: (clueId, x, y) => {
    set((s) => {
      const board = s.boardStates[s.currentCaseId] ?? createInitialBoardState(getCaseDef(s.currentCaseId));
      return {
        boardStates: {
          ...s.boardStates,
          [s.currentCaseId]: {
            ...board,
            cardPositions: {
              ...board.cardPositions,
              [clueId]: {
                x: Math.max(10, Math.min(90, x)),
                y: Math.max(14, Math.min(80, y)),
              },
            },
          },
        },
      };
    });
  },

  toggleBoardLink: (a, b, contraToast) => {
    const { currentCaseId, boardStates } = get();
    const caseDef = getCaseDef(currentCaseId);
    const board = boardStates[currentCaseId] ?? createInitialBoardState(caseDef);
    const nextLinks = toggleLink(board.links, a, b);
    const foundContra = nextLinks.some((l) => isContradictionLink(caseDef, l.a, l.b));
    const newlyFound = foundContra && !board.contradictionFound;
    if (newlyFound) {
      audioManager.playContradiction();
      if (contraToast) get().showToast(contraToast, 'contradiction');
    } else {
      audioManager.playClick();
    }
    set({
      boardStates: {
        ...boardStates,
        [currentCaseId]: {
          ...board,
          links: nextLinks,
          contradictionFound: foundContra,
        },
      },
    });
  },

  clearBoardLinks: () => {
    audioManager.playClick();
    set((s) => {
      const board = s.boardStates[s.currentCaseId] ?? createInitialBoardState(getCaseDef(s.currentCaseId));
      return {
        boardStates: {
          ...s.boardStates,
          [s.currentCaseId]: { ...board, links: [], contradictionFound: false },
        },
      };
    });
  },

  moveTimelineClue: (fromIdx, toIdx) => {
    audioManager.playClick();
    set((s) => {
      const board = s.boardStates[s.currentCaseId] ?? createInitialBoardState(getCaseDef(s.currentCaseId));
      return {
        boardStates: {
          ...s.boardStates,
          [s.currentCaseId]: {
            ...board,
            timelineOrder: moveArrayItem(board.timelineOrder, fromIdx, toIdx),
          },
        },
      };
    });
  },

  setHypothesisCulprit: (npcId) => {
    audioManager.playClick();
    set((s) => {
      const board = s.boardStates[s.currentCaseId] ?? createInitialBoardState(getCaseDef(s.currentCaseId));
      return {
        boardStates: {
          ...s.boardStates,
          [s.currentCaseId]: { ...board, hypothesisCulpritId: npcId },
        },
      };
    });
  },

  submitDeduction: () => {
    const { currentCaseId, collectedClues, boardStates, elapsedSeconds, solvedCaseIds } = get();
    const caseDef = getCaseDef(currentCaseId);
    const board = boardStates[currentCaseId] ?? createInitialBoardState(caseDef);
    const outcome = evaluateDeduction(caseDef, collectedClues[currentCaseId] ?? [], board, elapsedSeconds);
    audioManager.playCaseSolved();
    const nextSolved = solvedCaseIds.includes(currentCaseId)
      ? solvedCaseIds
      : [...solvedCaseIds, currentCaseId];
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'gameover';
    }
    set({
      solvedCaseIds: nextSolved,
      lastOutcome: outcome,
      phase: 'ending',
      modal: 'none',
    });
    // Persist progress
    const state = get();
    void saveGameSlot({
      slotId: 'auto',
      savedAt: Date.now(),
      currentCaseId: state.currentCaseId,
      solvedCaseIds: state.solvedCaseIds,
      collectedClues: state.collectedClues,
      talkedNpcs: state.talkedNpcs,
      boardStates: state.boardStates,
      playerPos: state.playerPos,
      playerYaw: state.playerYaw,
      elapsedSeconds: state.elapsedSeconds,
      locale: state.settings.locale,
    }).then(async () => {
      const slots = await listAllSaveSlots();
      set({ saveSlots: slots });
    });
    return outcome;
  },

  setPlayerTransform: (playerPos, playerYaw) => {
    set({ playerPos, playerYaw });
  },

  tickElapsed: (dt) => {
    set((s) => ({ elapsedSeconds: s.elapsedSeconds + dt }));
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    audioManager.setVolumes(next.masterVolume, next.musicVolume, next.sfxVolume, next.muted);
    set({ settings: next });
    await saveSettings(next);
  },

  setLocale: async (locale) => {
    await changeAppLanguage(locale);
    const next = { ...get().settings, locale };
    set({ settings: next });
    await saveSettings(next);
  },

  saveToSlot: async (slotId, toastText) => {
    const s = get();
    const data: SaveSlotData = {
      slotId,
      savedAt: Date.now(),
      currentCaseId: s.currentCaseId,
      solvedCaseIds: s.solvedCaseIds,
      collectedClues: s.collectedClues,
      talkedNpcs: s.talkedNpcs,
      boardStates: s.boardStates,
      playerPos: s.playerPos,
      playerYaw: s.playerYaw,
      elapsedSeconds: s.elapsedSeconds,
      locale: s.settings.locale,
    };
    await saveGameSlot(data);
    const saveSlots = await listAllSaveSlots();
    set({ saveSlots });
    get().showToast(toastText, 'success');
  },

  loadFromSlot: async (slotId, loadedText, missingText) => {
    const data = await loadGameSlot(slotId);
    if (!data) {
      get().showToast(missingText, 'info');
      return false;
    }
    const def = getCaseDef(data.currentCaseId);
    audioManager.unlock();
    audioManager.setTimeOfDay(def.timeOfDay);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }
    set((s) => ({
      phase: 'playing',
      modal: 'none',
      currentCaseId: data.currentCaseId,
      solvedCaseIds: data.solvedCaseIds,
      collectedClues: data.collectedClues,
      talkedNpcs: data.talkedNpcs,
      boardStates: { ...makeDefaultBoards(), ...data.boardStates },
      playerPos: data.playerPos,
      playerYaw: data.playerYaw,
      elapsedSeconds: data.elapsedSeconds,
      teleportNonce: s.teleportNonce + 1,
    }));
    get().showToast(loadedText, 'success');
    return true;
  },

  showToast: (text, tone = 'info') => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    set({ toast: { id: toastSeq++, text, tone } });
    toastTimer = window.setTimeout(() => {
      set({ toast: null });
      toastTimer = null;
    }, 3200);
  },

  clearToast: () => set({ toast: null }),
}));

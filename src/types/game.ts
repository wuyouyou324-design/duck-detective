export type LocaleCode =
  | 'zh-TW'
  | 'zh-CN'
  | 'en'
  | 'ja'
  | 'ko'
  | 'vi'
  | 'th'
  | 'es'
  | 'fr'
  | 'de';

export const SUPPORTED_LOCALES: { code: LocaleCode; nativeLabel: string }[] = [
  { code: 'zh-TW', nativeLabel: '繁體中文' },
  { code: 'zh-CN', nativeLabel: '简体中文' },
  { code: 'en', nativeLabel: 'English' },
  { code: 'ja', nativeLabel: '日本語' },
  { code: 'ko', nativeLabel: '한국어' },
  { code: 'vi', nativeLabel: 'Tiếng Việt' },
  { code: 'th', nativeLabel: 'ไทย' },
  { code: 'es', nativeLabel: 'Español' },
  { code: 'fr', nativeLabel: 'Français' },
  { code: 'de', nativeLabel: 'Deutsch' },
];

export type GamePhase = 'title' | 'playing' | 'paused' | 'ending';
export type ModalType = 'none' | 'dialogue' | 'deduction' | 'journal' | 'cases' | 'settings';
export type QualityPreset = 'low' | 'medium' | 'high';
export type TimeOfDay = 'morning' | 'dusk' | 'midnight';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WorldLocation {
  id: string;
  nameKey: string;
  descKey: string;
  center: Vec3;
  radius: number;
  model?: string;
  buildingPos?: Vec3;
  buildingRotY?: number;
  colliderSize?: Vec3;
  accentColor: string;
}

export interface ClueItem {
  id: string;
  caseId: string;
  nameKey: string;
  descKey: string;
  locationId: string;
  position: Vec3;
  kind: 'physical' | 'testimony' | 'document';
  icon: 'croissant' | 'paw' | 'watch' | 'glove' | 'key' | 'ledger' | 'lantern' | 'cup' | 'plaque' | 'note' | 'feather' | 'blueprint';
  /** Auto-collected via dialogue instead of world pickup when true */
  fromNpcId?: string;
  /** Default normalized card position on Deduction Board (0..100%) */
  boardX: number;
  boardY: number;
  /** If part of timeline ordering, expected 0-based order index */
  timelineOrder?: number;
}

export interface DeductionLink {
  a: string;
  b: string;
  isContradiction?: boolean;
  labelKey: string;
}

export interface SuspectProfile {
  npcId: string;
  roleKey: string;
  alibiKey: string;
  motiveKey: string;
}

export interface CaseDefinition {
  id: string;
  number: string;
  titleKey: string;
  subtitleKey: string;
  introKey: string;
  endingTrueKey: string;
  endingPartialKey: string;
  timeOfDay: TimeOfDay;
  culpritNpcId: string;
  clues: ClueItem[];
  requiredLinks: DeductionLink[];
  contradictionPair: [string, string];
  contradictionNoteKey: string;
  timelineClueIds: string[];
  suspects: SuspectProfile[];
  /** NPC overrides (positions / visibility) for this case */
  npcPositions?: Record<string, Vec3>;
  hiddenNpcs?: string[];
  overarchingNoteKey: string;
}

export interface DialogueChoice {
  labelKey: string;
  nextNodeId?: string;
  requiresClueId?: string;
  grantsClueId?: string;
  close?: boolean;
}

export interface DialogueNode {
  id: string;
  textKey: string;
  choices: DialogueChoice[];
}

export interface NpcDefinition {
  id: string;
  model: string;
  nameKey: string;
  titleKey: string;
  species: string;
  accentColor: string;
  homeLocationId: string;
  patrolPoints: Vec3[];
  voicePitch: number;
  speed: number;
  dialoguesByCase: Record<string, DialogueNode[]>;
  defaultDialogue: DialogueNode[];
}

export interface DeductionBoardState {
  cardPositions: Record<string, { x: number; y: number }>;
  links: Array<{ a: string; b: string }>;
  timelineOrder: string[];
  hypothesisCulpritId: string;
  contradictionFound: boolean;
}

export interface GameSettings {
  locale: LocaleCode;
  quality: QualityPreset;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  mouseSensitivity: number;
  invertY: boolean;
  muted: boolean;
}

export interface CaseOutcome {
  caseId: string;
  perfect: boolean;
  accuracy: number;
  cluesFound: number;
  totalClues: number;
  linksCorrect: number;
  totalLinks: number;
  contradictionFound: boolean;
  culpritCorrect: boolean;
  timelineCorrect: boolean;
  elapsedSeconds: number;
}

export interface SaveSlotData {
  slotId: string;
  savedAt: number;
  currentCaseId: string;
  solvedCaseIds: string[];
  collectedClues: Record<string, string[]>;
  talkedNpcs: Record<string, string[]>;
  boardStates: Record<string, DeductionBoardState>;
  playerPos: Vec3;
  playerYaw: number;
  elapsedSeconds: number;
  locale: LocaleCode;
}

import { openDB, type IDBPDatabase } from 'idb';
import type { GameSettings, SaveSlotData } from '../types/game';

const DB_NAME = 'duck_detective_db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_SETTINGS = 'settings';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS);
        }
      },
    });
  }
  return dbPromise;
}

export async function saveGameSlot(data: SaveSlotData): Promise<void> {
  try {
    const db = getDb();
    if (!db) return;
    await (await db).put(STORE_SAVES, data);
  } catch (err) {
    console.warn('IndexedDB save failed:', err);
  }
}

export async function loadGameSlot(slotId: string): Promise<SaveSlotData | null> {
  try {
    const db = getDb();
    if (!db) return null;
    const res = await (await db).get(STORE_SAVES, slotId);
    return (res as SaveSlotData) ?? null;
  } catch (err) {
    console.warn('IndexedDB load failed:', err);
    return null;
  }
}

export async function listAllSaveSlots(): Promise<Record<string, SaveSlotData>> {
  const result: Record<string, SaveSlotData> = {};
  try {
    const db = getDb();
    if (!db) return result;
    const all = (await (await db).getAll(STORE_SAVES)) as SaveSlotData[];
    for (const item of all) {
      result[item.slotId] = item;
    }
  } catch (err) {
    console.warn('IndexedDB list failed:', err);
  }
  return result;
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  try {
    const db = getDb();
    if (!db) return;
    await (await db).put(STORE_SETTINGS, settings, 'user_settings');
  } catch (err) {
    console.warn('IndexedDB settings save failed:', err);
  }
}

export async function loadSettings(): Promise<Partial<GameSettings> | null> {
  try {
    const db = getDb();
    if (!db) return null;
    const res = await (await db).get(STORE_SETTINGS, 'user_settings');
    return (res as Partial<GameSettings>) ?? null;
  } catch (err) {
    console.warn('IndexedDB settings load failed:', err);
    return null;
  }
}

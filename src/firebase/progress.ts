import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./config";

/**
 * CRUD helpers for a user's per-level progress, stored at:
 *
 *     users/{userId}/progress/{levelId}
 *
 * When Firebase isn't configured these transparently read/write an in-memory
 * map so the rest of the app behaves identically offline.
 */

export interface ProgressRecord {
  code: string;
  completed: boolean;
  /** ISO string when loaded from the local fallback; Firestore timestamp otherwise. */
  updatedAt?: unknown;
}

/** Offline fallback store, keyed by `${userId}/${levelId}`. */
const localStore = new Map<string, ProgressRecord>();

function progressRef(userId: string, levelId: string) {
  if (!db) throw new Error("Firestore is not initialized.");
  return doc(db, "users", userId, "progress", levelId);
}

/** Create or overwrite the progress doc for a level. */
export async function saveProgress(
  userId: string,
  levelId: string,
  data: { code: string; completed: boolean },
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    localStore.set(`${userId}/${levelId}`, {
      ...data,
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  await setDoc(
    progressRef(userId, levelId),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/** Read a level's progress, or `null` if it has never been saved. */
export async function loadProgress(
  userId: string,
  levelId: string,
): Promise<ProgressRecord | null> {
  if (!isFirebaseConfigured || !db) {
    return localStore.get(`${userId}/${levelId}`) ?? null;
  }

  const snap = await getDoc(progressRef(userId, levelId));
  return snap.exists() ? (snap.data() as ProgressRecord) : null;
}

/** Convenience: persist just the editor's code without touching completion. */
export async function saveCode(
  userId: string,
  levelId: string,
  code: string,
): Promise<void> {
  const existing = await loadProgress(userId, levelId);
  await saveProgress(userId, levelId, {
    code,
    completed: existing?.completed ?? false,
  });
}

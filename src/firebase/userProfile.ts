import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./config";

/**
 * Read/write helpers for the user document at `users/{userId}`.
 *
 * Schema:
 * ```
 * users/{userId} {
 *   email:        string | null
 *   displayName:  string | null
 *   xp:           number          // total experience points
 *   currentLevel: number          // highest unlocked level order (1-based)
 *   code:         { [levelId]: string }   // last saved editor code per level
 *   updatedAt:    Timestamp
 * }
 * ```
 *
 * With no Firebase config the helpers transparently use an in-memory store so
 * the whole app (login → map → level → progress) works offline.
 */
export interface UserProfile {
  email: string | null;
  displayName: string | null;
  xp: number;
  currentLevel: number;
  code: Record<string, string>;
}

export const DEFAULT_PROFILE: Omit<UserProfile, "email" | "displayName"> = {
  xp: 0,
  currentLevel: 1,
  code: {},
};

/** Offline fallback, keyed by userId. */
const localProfiles = new Map<string, UserProfile>();

function profileRef(userId: string) {
  if (!db) throw new Error("Firestore is not initialized.");
  return doc(db, "users", userId);
}

/**
 * Fetch the profile, creating it with defaults on first sign-in.
 */
export async function ensureUserProfile(
  userId: string,
  identity: { email: string | null; displayName: string | null },
): Promise<UserProfile> {
  if (!isFirebaseConfigured || !db) {
    const existing = localProfiles.get(userId);
    if (existing) return existing;
    const created: UserProfile = { ...identity, ...DEFAULT_PROFILE };
    localProfiles.set(userId, created);
    return created;
  }

  const ref = profileRef(userId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const created: UserProfile = { ...identity, ...DEFAULT_PROFILE };
  await setDoc(ref, { ...created, updatedAt: serverTimestamp() });
  return created;
}

/** Persist just the editor code for one level (last-write-wins). */
export async function saveLevelCode(
  userId: string,
  levelId: string,
  code: string,
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const p = localProfiles.get(userId);
    if (p) p.code[levelId] = code;
    return;
  }
  await updateDoc(profileRef(userId), {
    [`code.${levelId}`]: code,
    updatedAt: serverTimestamp(),
  });
}

export interface CompletionResult {
  xpGained: number;
  newCurrentLevel: number;
}

/**
 * Mark a level complete: save its code, award XP (only the first time the
 * level is cleared), and advance `currentLevel` past it. Returns what changed
 * so the UI can show "+150 XP".
 */
export async function completeLevel(
  userId: string,
  args: {
    levelId: string;
    order: number;
    xpReward: number;
    code: string;
    currentLevel: number;
  },
): Promise<CompletionResult> {
  const isFrontier = args.order === args.currentLevel;
  const xpGained = isFrontier ? args.xpReward : 0;
  const newCurrentLevel = isFrontier ? args.order + 1 : args.currentLevel;

  if (!isFirebaseConfigured || !db) {
    const p = localProfiles.get(userId);
    if (p) {
      p.code[args.levelId] = args.code;
      p.xp += xpGained;
      p.currentLevel = newCurrentLevel;
    }
    return { xpGained, newCurrentLevel };
  }

  await updateDoc(profileRef(userId), {
    [`code.${args.levelId}`]: args.code,
    xp: increment(xpGained),
    currentLevel: newCurrentLevel,
    updatedAt: serverTimestamp(),
  });
  return { xpGained, newCurrentLevel };
}

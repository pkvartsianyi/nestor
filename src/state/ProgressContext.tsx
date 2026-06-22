import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  completeLevel as completeLevelDoc,
  ensureUserProfile,
  saveLevelCode,
  type CompletionResult,
  type UserProfile,
} from "../firebase/userProfile";
import type { LevelData } from "../game/levels";
import { useAuth } from "./AuthContext";

interface ProgressContextValue {
  profile: UserProfile | null;
  loading: boolean;
  /** The user's last saved code for a level, if any. */
  getCode: (levelId: string) => string | undefined;
  saveCode: (levelId: string, code: string) => Promise<void>;
  completeLevel: (
    level: LevelData,
    code: string,
  ) => Promise<CompletionResult>;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Load (or create) the profile whenever the signed-in user changes.
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    ensureUserProfile(user.uid, {
      email: user.email,
      displayName: user.displayName,
    })
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch((err) => console.error("[progress] load failed:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const getCode = useCallback(
    (levelId: string) => profile?.code[levelId],
    [profile],
  );

  const saveCode = useCallback(
    async (levelId: string, code: string) => {
      if (!user) return;
      await saveLevelCode(user.uid, levelId, code);
      setProfile((prev) =>
        prev ? { ...prev, code: { ...prev.code, [levelId]: code } } : prev,
      );
    },
    [user],
  );

  const completeLevel = useCallback(
    async (level: LevelData, code: string): Promise<CompletionResult> => {
      if (!user || !profile) return { xpGained: 0, newCurrentLevel: 1 };
      const result = await completeLevelDoc(user.uid, {
        levelId: level.id,
        order: level.order,
        xpReward: level.xpReward,
        code,
        currentLevel: profile.currentLevel,
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              xp: prev.xp + result.xpGained,
              currentLevel: result.newCurrentLevel,
              code: { ...prev.code, [level.id]: code },
            }
          : prev,
      );
      return result;
    },
    [user, profile],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({ profile, loading, getCode, saveCode, completeLevel }),
    [profile, loading, getCode, saveCode, completeLevel],
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within <ProgressProvider>");
  return ctx;
}

import { useEffect, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../firebase/config";

export interface AuthState {
  userId: string | null;
  /** True once we know who the user is (real or local fallback). */
  ready: boolean;
  /** True when signed in via the offline fallback rather than Firebase. */
  isLocal: boolean;
}

/**
 * Signs the visitor in anonymously so every learner gets a stable `userId`
 * to scope their saved progress. With no Firebase config it yields a fixed
 * local id so the app is usable offline.
 */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    userId: null,
    ready: false,
    isLocal: !isFirebaseConfigured,
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setState({ userId: "local-user", ready: true, isLocal: true });
      return;
    }

    const authInstance = auth;
    const unsubscribe = onAuthStateChanged(authInstance, (user) => {
      if (user) {
        setState({ userId: user.uid, ready: true, isLocal: false });
      } else {
        // Not signed in yet — kick off anonymous auth.
        signInAnonymously(authInstance).catch((err) => {
          // eslint-disable-next-line no-console
          console.error("[auth] anonymous sign-in failed:", err);
          setState({ userId: "local-user", ready: true, isLocal: true });
        });
      }
    });

    return unsubscribe;
  }, []);

  return state;
}

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../firebase/config";

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  /** True when using the offline/no-Firebase fallback identity. */
  isGuest: boolean;
}

interface AuthContextValue {
  user: AppUser | null;
  /** True until the initial auth state resolves. */
  initializing: boolean;
  firebaseEnabled: boolean;
  loginEmail: (email: string, password: string) => Promise<void>;
  signupEmail: (email: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  loginGuest: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const OFFLINE_ONLY =
  "Firebase isn't configured. Use “Continue as guest” to explore in offline mode.";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setInitializing(false);
      return;
    }
    return onAuthStateChanged(auth, (fbUser) => {
      setUser(
        fbUser
          ? {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              isGuest: false,
            }
          : null,
      );
      setInitializing(false);
    });
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const requireFirebase = () => {
      if (!isFirebaseConfigured || !auth) throw new Error(OFFLINE_ONLY);
      return auth;
    };

    return {
      user,
      initializing,
      firebaseEnabled: isFirebaseConfigured,
      loginEmail: async (email, password) => {
        await signInWithEmailAndPassword(requireFirebase(), email, password);
      },
      signupEmail: async (email, password) => {
        await createUserWithEmailAndPassword(requireFirebase(), email, password);
      },
      loginGoogle: async () => {
        await signInWithPopup(requireFirebase(), googleProvider);
      },
      loginGuest: () => {
        setUser({
          uid: "guest-user",
          email: null,
          displayName: "Guest",
          isGuest: true,
        });
      },
      logout: async () => {
        if (isFirebaseConfigured && auth) await signOut(auth);
        setUser(null);
      },
    };
  }, [user, initializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

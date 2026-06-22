import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Minimal in-app router.
 *
 * The app only has two authenticated views (the map and an active level), so a
 * full router would be overkill. This context tracks the current view plus the
 * active level id. The login view is handled separately by auth gating in
 * <App>, so it isn't part of this enum.
 */
export type View =
  | { name: "map" }
  | { name: "level"; levelId: string };

interface NavContextValue {
  view: View;
  goToMap: () => void;
  goToLevel: (levelId: string) => void;
}

const NavContext = createContext<NavContextValue | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>({ name: "map" });

  const value = useMemo<NavContextValue>(
    () => ({
      view,
      goToMap: () => setView({ name: "map" }),
      goToLevel: (levelId: string) => setView({ name: "level", levelId }),
    }),
    [view],
  );

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNavigation(): NavContextValue {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNavigation must be used within <NavProvider>");
  return ctx;
}

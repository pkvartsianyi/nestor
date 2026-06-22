import { AuthProvider, useAuth } from "./state/AuthContext";
import { ProgressProvider } from "./state/ProgressContext";
import { NavProvider, useNavigation } from "./state/navigation";
import { LoginView } from "./views/LoginView";
import { MapView } from "./views/MapView";
import { LevelView } from "./views/LevelView";

/**
 * Provider composition + the three top-level application states:
 *
 *   not authenticated        -> <LoginView>
 *   authenticated + map view -> <MapView>     (level select)
 *   authenticated + level    -> <LevelView>   (split-screen gameplay)
 */
export default function App() {
  return (
    <AuthProvider>
      <ProgressProvider>
        <NavProvider>
          <Root />
        </NavProvider>
      </ProgressProvider>
    </AuthProvider>
  );
}

function Root() {
  const { user, initializing } = useAuth();
  const { view } = useNavigation();

  if (initializing) return <Splash />;
  if (!user) return <LoginView />;
  if (view.name === "level") return <LevelView levelId={view.levelId} />;
  return <MapView />;
}

function Splash() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 text-ink">
      <div className="animate-float text-6xl">🤖</div>
      <div className="flex items-center gap-2 font-display text-lg font-bold">
        <span className="h-3 w-3 animate-pulse-glow rounded-full bg-brand-500" />
        Starting Nestor…
      </div>
    </div>
  );
}

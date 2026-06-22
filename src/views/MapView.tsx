import { useEffect, useState } from "react";
import { useAuth } from "../state/AuthContext";
import { useProgress } from "../state/ProgressContext";
import { useNavigation } from "../state/navigation";
import { fetchAllLevels } from "../game/levelLoader";
import { isCompleted, isUnlocked, type LevelData } from "../game/levels";

/** Accent color per level position, cycled for a candy-shop feel. */
const ACCENTS = ["brand", "sunny", "coral", "grape", "sky"] as const;

/**
 * Level-select screen — a friendly adventure trail. Shows total XP and a
 * progression path; levels beyond the user's `currentLevel` are locked.
 */
export function MapView() {
  const { logout } = useAuth();
  const { profile, loading: profileLoading } = useProgress();
  const { goToLevel } = useNavigation();

  const [levels, setLevels] = useState<LevelData[]>([]);
  const [levelsError, setLevelsError] = useState<string | null>(null);
  const [levelsLoading, setLevelsLoading] = useState(true);

  useEffect(() => {
    fetchAllLevels()
      .then(setLevels)
      .catch((err) => setLevelsError(err.message ?? "Failed to load levels."))
      .finally(() => setLevelsLoading(false));
  }, []);

  const loading = profileLoading || levelsLoading;
  const currentLevel = profile?.currentLevel ?? 1;
  const xp = profile?.xp ?? 0;

  return (
    <div className="min-h-screen text-ink">
      {/* Header */}
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-white bg-gradient-to-br from-brand-300 to-sky-400 text-2xl shadow-toy-sm">
            🤖
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Nestor</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full border-2 border-white bg-sunny-300/60 px-4 py-2 shadow-toy-sm">
            <span className="text-lg">⚡</span>
            <span className="font-display font-extrabold text-sunny-600">
              {xp.toLocaleString()} XP
            </span>
          </div>
          <button
            onClick={() => void logout()}
            className="rounded-full border-2 border-ink/10 bg-white px-4 py-2 font-display font-bold text-ink/60 transition hover:text-ink active:translate-y-0.5"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Progression trail */}
      <main className="mx-auto max-w-2xl px-6 pb-16 pt-4">
        <div className="mb-8 text-center">
          <h2 className="font-display text-4xl font-extrabold tracking-tight">
            Your Adventure 🗺️
          </h2>
          <p className="mt-1 text-lg font-semibold text-ink/50">
            Clear a level to unlock the next and earn XP!
          </p>
        </div>

        {levelsError ? (
          <p className="rounded-3xl bg-coral-300/30 p-4 text-center font-bold text-coral-600">
            {levelsError}
          </p>
        ) : loading ? (
          <p className="animate-pulse text-center text-lg font-bold text-ink/40">
            Loading your journey…
          </p>
        ) : (
          <ol className="space-y-5">
            {levels.map((level, i) => (
              <LevelNode
                key={level.id}
                level={level}
                accent={ACCENTS[i % ACCENTS.length]}
                currentLevel={currentLevel}
                onPlay={() => goToLevel(level.id)}
              />
            ))}
          </ol>
        )}
      </main>
    </div>
  );
}

const ACCENT_BG: Record<string, string> = {
  brand: "bg-brand-500",
  sunny: "bg-sunny-500",
  coral: "bg-coral-500",
  grape: "bg-grape-500",
  sky: "bg-sky-500",
};

function LevelNode({
  level,
  accent,
  currentLevel,
  onPlay,
}: {
  level: LevelData;
  accent: string;
  currentLevel: number;
  onPlay: () => void;
}) {
  const unlocked = isUnlocked(level, currentLevel);
  const completed = isCompleted(level, currentLevel);
  const current = unlocked && !completed;

  return (
    <li>
      <button
        disabled={!unlocked}
        onClick={onPlay}
        className={`group flex w-full items-center gap-4 rounded-4xl border-4 border-white p-4 text-left shadow-card transition-all ${
          unlocked
            ? "bg-white/85 hover:-translate-y-1 active:translate-y-0"
            : "cursor-not-allowed bg-white/40 opacity-70 grayscale"
        }`}
      >
        {/* Badge */}
        <div
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl border-2 border-white font-display text-2xl font-extrabold text-white shadow-toy-sm ${
            completed ? "bg-brand-500" : current ? ACCENT_BG[accent] : "bg-ink/20"
          } ${current ? "animate-wiggle" : ""}`}
        >
          {completed ? "✓" : unlocked ? level.order : "🔒"}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-ink/40">
            Level {level.order} · {level.topic}
          </div>
          <h3 className="truncate font-display text-xl font-extrabold">{level.title}</h3>
          <p className="truncate text-sm font-semibold text-ink/50">
            {level.description}
          </p>
        </div>

        {/* Right side */}
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="rounded-full bg-sunny-300/60 px-3 py-1 text-sm font-extrabold text-sunny-600">
            ⚡ {level.xpReward}
          </span>
          {completed ? (
            <span className="text-sm font-bold text-brand-600">Replay ↺</span>
          ) : current ? (
            <span className="font-display text-base font-extrabold text-ink/70 transition group-hover:translate-x-0.5">
              Play ▶
            </span>
          ) : (
            <span className="text-sm font-bold text-ink/30">Locked</span>
          )}
        </div>
      </button>
    </li>
  );
}

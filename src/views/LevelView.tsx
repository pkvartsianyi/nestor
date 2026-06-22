import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CodeEditor } from "../components/CodeEditor";
import { Console } from "../components/Console";
import { GamePanel } from "../components/GamePanel";
import { Toolbar } from "../components/Toolbar";
import { EventBus } from "../game/EventBus";
import { fetchLevel } from "../game/levelLoader";
import type { LevelData } from "../game/levels";
import { usePyodideWorker } from "../hooks/usePyodideWorker";
import { useProgress } from "../state/ProgressContext";
import { useNavigation } from "../state/navigation";
import type { CompletionResult } from "../firebase/userProfile";

interface LevelViewProps {
  levelId: string;
}

/**
 * The core gameplay loop: Monaco editor + console on the left, the Phaser canvas
 * on the right.
 *
 * Level data is fetched from static JSON on entry; the user's last saved code is
 * loaded into the editor. When the scene emits `LEVEL_COMPLETE` (the sprite
 * reached the target coordinates), we record completion, award XP, and show a
 * modal that returns the user to the map.
 */
export function LevelView({ levelId }: LevelViewProps) {
  const { goToMap } = useNavigation();
  const { getCode, saveCode, completeLevel } = useProgress();
  const { status, lines, run, stop, appendLine, clear } = usePyodideWorker();

  const [level, setLevel] = useState<LevelData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CompletionResult | null>(null);

  // Keep a ref so async EventBus handlers read the latest code, not a stale one.
  const codeRef = useRef(code);
  codeRef.current = code;

  // Fetch the level JSON + seed the editor with saved-or-starter code.
  useEffect(() => {
    let cancelled = false;
    setLevel(null);
    setLoadError(null);
    fetchLevel(levelId)
      .then((data) => {
        if (cancelled) return;
        setLevel(data);
        setCode(getCode(levelId) ?? data.starterCode);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message ?? "Failed to load level.");
      });
    return () => {
      cancelled = true;
    };
  }, [levelId, getCode]);

  // Bridge in-game log lines into the console.
  useEffect(() => {
    const onLog = (line: string) => appendLine("action", line);
    EventBus.on("console-log", onLog);
    return () => {
      EventBus.off("console-log", onLog);
    };
  }, [appendLine]);

  // Persist progress + award XP when the goal is reached.
  useEffect(() => {
    if (!level) return;
    const onComplete = () => {
      completeLevel(level, codeRef.current)
        .then(setResult)
        .catch((err) => console.error("[progress] complete failed:", err));
    };
    EventBus.on("LEVEL_COMPLETE", onComplete);
    return () => {
      EventBus.off("LEVEL_COMPLETE", onComplete);
    };
  }, [level, completeLevel]);

  const handleRun = useCallback(() => {
    setResult(null);
    run(code);
  }, [run, code]);

  const handleReset = useCallback(() => {
    EventBus.emit("reset-level");
    appendLine("system", "↺ Level reset.");
  }, [appendLine]);

  const handleExit = useCallback(() => {
    if (level) void saveCode(level.id, codeRef.current);
    goToMap();
  }, [level, saveCode, goToMap]);

  if (loadError) {
    return (
      <CenteredMessage>
        <p className="font-display text-lg font-bold text-coral-600">{loadError}</p>
        <button onClick={goToMap} className="btn-toy mt-4 bg-brand-500">
          ← Back to Map
        </button>
      </CenteredMessage>
    );
  }

  if (!level) {
    return (
      <CenteredMessage>
        <div className="animate-float text-5xl">🤖</div>
        <p className="mt-3 font-display text-lg font-bold text-ink/50">
          Loading level…
        </p>
      </CenteredMessage>
    );
  }

  return (
    <div className="flex h-screen flex-col p-3 text-ink lg:p-4">
      <main className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        {/* Left: IDE */}
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-4xl border-4 border-white bg-white/85 shadow-card">
          <Toolbar
            status={status}
            saving={false}
            completed={result !== null}
            onRun={handleRun}
            onStop={stop}
            onReset={handleReset}
            onExit={handleExit}
          />
          <div className="min-h-0 flex-1">
            <CodeEditor value={code} onChange={setCode} onRun={handleRun} />
          </div>
          <div className="h-2/5 min-h-[160px]">
            <Console lines={lines} onClear={clear} />
          </div>
        </section>

        {/* Right: Game */}
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-4xl border-4 border-white bg-sky-300/20 shadow-card">
          <GamePanel key={level.id} level={level} />
        </section>
      </main>

      {result && (
        <CompletionModal
          xpGained={result.xpGained}
          onContinue={() => {
            setResult(null);
            goToMap();
          }}
        />
      )}
    </div>
  );
}

function CenteredMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center text-ink">
      {children}
    </div>
  );
}

function CompletionModal({
  xpGained,
  onContinue,
}: {
  xpGained: number;
  onContinue: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm animate-pop rounded-4xl border-4 border-white bg-paper p-8 text-center shadow-card">
        <div className="animate-float text-6xl">🎉</div>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Level Complete!
        </h2>
        {xpGained > 0 ? (
          <p className="mt-2 inline-block rounded-full bg-sunny-300/60 px-4 py-1.5 font-display text-lg font-extrabold text-sunny-600">
            ⚡ +{xpGained} XP!
          </p>
        ) : (
          <p className="mt-2 font-semibold text-ink/50">
            Already cleared — no new XP this time.
          </p>
        )}
        <button onClick={onContinue} className="btn-toy mt-6 w-full bg-brand-500 text-lg">
          Back to Map 🗺️
        </button>
      </div>
    </div>
  );
}

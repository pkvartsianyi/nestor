import { useCallback, useEffect, useState } from "react";
import { CodeEditor } from "./components/CodeEditor";
import { Console } from "./components/Console";
import { GamePanel } from "./components/GamePanel";
import { Toolbar } from "./components/Toolbar";
import { EventBus } from "./game/EventBus";
import { useAuth } from "./hooks/useAuth";
import { usePyodideWorker } from "./hooks/usePyodideWorker";
import { loadProgress, saveProgress } from "./firebase/progress";

const LEVEL_ID = "level-1";

const STARTER_CODE = `# Welcome to Nestor! 🦸
# Guide the hero across the grid to the glowing ⭐ goal.
#
# Available commands:
#   hero.move_forward()   hero.turn_left()
#   hero.turn_right()     hero.turn_around()
#   hero.say("hello")     print(...)
#
# The hero starts top-left, facing right. The goal is bottom-right.

hero.say("Let's go!")

for _ in range(7):
    hero.move_forward()

hero.turn_right()

for _ in range(5):
    hero.move_forward()
`;

export default function App() {
  const { userId, ready: authReady, isLocal } = useAuth();
  const { status, lines, run, stop, appendLine, clear } = usePyodideWorker();

  const [code, setCode] = useState(STARTER_CODE);
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  /* -- Load saved progress once we know the user ------------------------- */
  useEffect(() => {
    if (!authReady || !userId || loadedFor === userId) return;
    setLoadedFor(userId);
    loadProgress(userId, LEVEL_ID)
      .then((record) => {
        if (record?.code) setCode(record.code);
        if (record?.completed) setCompleted(true);
      })
      .catch((err) => console.error("[progress] load failed:", err));
  }, [authReady, userId, loadedFor]);

  /* -- Forward in-game messages to the console --------------------------- */
  useEffect(() => {
    const onLog = (line: string) => appendLine("action", line);
    EventBus.on("console-log", onLog);
    return () => {
      EventBus.off("console-log", onLog);
    };
  }, [appendLine]);

  /* -- Persist progress when the hero reaches the goal ------------------- */
  useEffect(() => {
    const onComplete = () => {
      setCompleted(true);
      if (!userId) return;
      setSaving(true);
      saveProgress(userId, LEVEL_ID, { code, completed: true })
        .catch((err) => console.error("[progress] save failed:", err))
        .finally(() => setSaving(false));
    };
    EventBus.on("level-complete", onComplete);
    return () => {
      EventBus.off("level-complete", onComplete);
    };
  }, [userId, code]);

  const handleRun = useCallback(() => {
    setCompleted(false);
    run(code);
  }, [run, code]);

  const handleReset = useCallback(() => {
    setCompleted(false);
    EventBus.emit("reset-level");
    appendLine("system", "↺ Level reset.");
  }, [appendLine]);

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-brand-400">{"</>"}</span>
          <h1 className="text-base font-semibold tracking-tight">
            Nestor
            <span className="ml-2 text-sm font-normal text-slate-500">
              Learn Python by Playing
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="rounded-full bg-slate-800 px-2.5 py-1">
            Level 1 · The First Steps
          </span>
          <span title={userId ?? ""}>
            {authReady
              ? isLocal
                ? "offline mode"
                : `signed in · ${userId?.slice(0, 6)}…`
              : "connecting…"}
          </span>
        </div>
      </header>

      {/* Split screen */}
      <main className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left: IDE */}
        <section className="flex min-h-0 flex-1 flex-col border-b border-slate-800 lg:border-b-0 lg:border-r">
          <Toolbar
            status={status}
            saving={saving}
            completed={completed}
            onRun={handleRun}
            onStop={stop}
            onReset={handleReset}
          />
          <div className="min-h-0 flex-1">
            <CodeEditor value={code} onChange={setCode} onRun={handleRun} />
          </div>
          <div className="h-2/5 min-h-[160px]">
            <Console lines={lines} onClear={clear} />
          </div>
        </section>

        {/* Right: Game */}
        <section className="flex min-h-0 flex-1 flex-col">
          <GamePanel />
        </section>
      </main>
    </div>
  );
}

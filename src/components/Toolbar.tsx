import type { EngineStatus } from "../hooks/usePyodideWorker";

interface ToolbarProps {
  status: EngineStatus;
  saving: boolean;
  completed: boolean;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
  onExit: () => void;
}

const STATUS_LABEL: Record<EngineStatus, string> = {
  loading: "Waking up Python…",
  ready: "Ready to play!",
  running: "Running…",
};

const STATUS_DOT: Record<EngineStatus, string> = {
  loading: "bg-sunny-500 animate-pulse-glow",
  ready: "bg-brand-500",
  running: "bg-sky-500 animate-pulse-glow",
};

/** Top action bar for the editor panel: back / Run / Stop / Reset + status. */
export function Toolbar({
  status,
  saving,
  completed,
  onRun,
  onStop,
  onReset,
  onExit,
}: ToolbarProps) {
  const running = status === "running";
  const loading = status === "loading";

  return (
    <div className="flex items-center justify-between gap-2 border-b-2 border-ink/5 bg-white/70 px-4 py-3">
      <div className="flex items-center gap-2.5">
        <button
          onClick={onExit}
          className="rounded-full border-2 border-ink/10 bg-white px-3 py-1.5 font-display font-bold text-ink/60 transition hover:text-ink active:translate-y-0.5"
        >
          ← Map
        </button>
        <span className={`h-3 w-3 rounded-full ${STATUS_DOT[status]}`} />
        <span className="hidden text-sm font-bold text-ink/50 sm:inline">
          {STATUS_LABEL[status]}
        </span>
        {saving && <span className="text-sm font-semibold text-ink/40">· saving…</span>}
        {completed && (
          <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-extrabold text-brand-600">
            ✓ Done!
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onReset}
          className="rounded-full px-3 py-2 font-display font-bold text-ink/50 transition hover:bg-ink/5 hover:text-ink active:translate-y-0.5"
        >
          ↺ Reset
        </button>
        {running ? (
          <button onClick={onStop} className="btn-toy bg-coral-500">
            ■ Stop
          </button>
        ) : (
          <button onClick={onRun} disabled={loading} className="btn-toy bg-brand-500 text-base">
            ▶ Run Code
          </button>
        )}
      </div>
    </div>
  );
}

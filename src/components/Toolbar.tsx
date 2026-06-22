import type { EngineStatus } from "../hooks/usePyodideWorker";

interface ToolbarProps {
  status: EngineStatus;
  saving: boolean;
  completed: boolean;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
}

const STATUS_LABEL: Record<EngineStatus, string> = {
  loading: "Booting Python…",
  ready: "Ready",
  running: "Running…",
};

const STATUS_DOT: Record<EngineStatus, string> = {
  loading: "bg-amber-400 animate-pulse-glow",
  ready: "bg-emerald-400",
  running: "bg-sky-400 animate-pulse-glow",
};

/** Top action bar for the editor panel: Run / Stop / Reset + engine status. */
export function Toolbar({
  status,
  saving,
  completed,
  onRun,
  onStop,
  onReset,
}: ToolbarProps) {
  const running = status === "running";
  const loading = status === "loading";

  return (
    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[status]}`} />
        <span className="text-xs font-medium text-slate-400">
          {STATUS_LABEL[status]}
        </span>
        {saving && (
          <span className="ml-1 text-xs text-slate-500">· saving…</span>
        )}
        {completed && (
          <span className="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400">
            ✓ Completed
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onReset}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
        >
          Reset
        </button>
        {running ? (
          <button
            onClick={onStop}
            className="rounded-md bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white shadow transition hover:bg-rose-500"
          >
            ■ Stop
          </button>
        ) : (
          <button
            onClick={onRun}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white shadow transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ▶ Run Code
          </button>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import type { ConsoleLine } from "../hooks/usePyodideWorker";

interface ConsoleProps {
  lines: ConsoleLine[];
  onClear: () => void;
}

const KIND_STYLES: Record<ConsoleLine["kind"], string> = {
  out: "text-slate-200",
  err: "text-rose-400",
  system: "text-slate-500 italic",
  action: "text-brand-400",
};

/**
 * The output console beneath the editor. Renders `print()` output, system
 * notes, and Python tracebacks (in red). Auto-scrolls to the newest line.
 */
export function Console({ lines, onClear }: ConsoleProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines]);

  return (
    <div className="flex h-full flex-col bg-slate-950">
      <div className="flex items-center justify-between border-y border-slate-800 px-4 py-1.5">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Output
        </span>
        <button
          onClick={onClear}
          className="rounded px-2 py-0.5 text-xs text-slate-500 transition hover:bg-slate-800 hover:text-slate-300"
        >
          Clear
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-relaxed">
        {lines.length === 0 ? (
          <p className="text-slate-600">
            Output will appear here. Try{" "}
            <code className="text-slate-400">print("hello")</code>.
          </p>
        ) : (
          lines.map((line) => (
            <pre
              key={line.id}
              className={`whitespace-pre-wrap break-words ${KIND_STYLES[line.kind]}`}
            >
              {line.text}
            </pre>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

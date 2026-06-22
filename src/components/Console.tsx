import { useEffect, useRef } from "react";
import type { ConsoleLine } from "../hooks/usePyodideWorker";

interface ConsoleProps {
  lines: ConsoleLine[];
  onClear: () => void;
}

const KIND_STYLES: Record<ConsoleLine["kind"], string> = {
  out: "text-ink",
  err: "text-coral-600 font-semibold",
  system: "text-ink/40 italic",
  action: "text-brand-600 font-semibold",
};

/**
 * The output console beneath the editor. Renders `print()` output, system
 * notes, and Python errors (in coral). Auto-scrolls to the newest line.
 */
export function Console({ lines, onClear }: ConsoleProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines]);

  return (
    <div className="flex h-full flex-col border-t-2 border-ink/5 bg-paper/80">
      <div className="flex items-center justify-between px-4 py-2">
        <span className="flex items-center gap-2 font-display text-sm font-extrabold text-ink/60">
          <span className="text-base">🖥️</span> Output
        </span>
        <button
          onClick={onClear}
          className="rounded-full px-3 py-1 text-sm font-bold text-ink/40 transition hover:bg-ink/5 hover:text-ink"
        >
          Clear
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-3 font-mono text-[13px] leading-relaxed">
        {lines.length === 0 ? (
          <p className="text-ink/35">
            Your results show up here. Try{" "}
            <code className="rounded bg-ink/5 px-1 text-ink/60">print("hi!")</code>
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

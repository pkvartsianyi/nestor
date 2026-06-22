import { useCallback, useEffect, useRef, useState } from "react";
import { EventBus } from "../game/EventBus";
import type { WorkerRequest, WorkerResponse } from "../types/messages";

export type EngineStatus = "loading" | "ready" | "running";

export type ConsoleKind = "out" | "err" | "system" | "action";

export interface ConsoleLine {
  id: number;
  kind: ConsoleKind;
  text: string;
}

export interface PyodideWorkerApi {
  status: EngineStatus;
  lines: ConsoleLine[];
  /** Send the editor's code to the worker for execution. */
  run: (code: string) => void;
  /** Kill a runaway program by terminating + rebooting the worker. */
  stop: () => void;
  /** Append a line to the console (used by the game bridge). */
  appendLine: (kind: ConsoleKind, text: string) => void;
  clear: () => void;
}

/**
 * Owns the Pyodide Web Worker.
 *
 * - Boots the worker once and warms Pyodide up.
 * - Relays intercepted `hero` actions onto the {@link EventBus} for Phaser.
 * - Streams stdout / stderr / errors into a console buffer for the UI.
 * - "Stop" terminates the worker (the only reliable way to halt an infinite
 *   loop in WASM) and immediately spins up a fresh one.
 */
export function usePyodideWorker(): PyodideWorkerApi {
  const [status, setStatus] = useState<EngineStatus>("loading");
  const [lines, setLines] = useState<ConsoleLine[]>([]);

  const workerRef = useRef<Worker | null>(null);
  const lineId = useRef(0);
  const runId = useRef(0);

  const appendLine = useCallback((kind: ConsoleKind, text: string) => {
    setLines((prev) => [...prev, { id: lineId.current++, kind, text }]);
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const handleMessage = useCallback(
    (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      switch (msg.type) {
        case "READY":
          setStatus("ready");
          break;
        case "STATUS":
          appendLine("system", msg.payload);
          break;
        case "STDOUT":
          appendLine("out", msg.payload);
          break;
        case "STDERR":
          appendLine("err", msg.payload);
          break;
        case "ACTION":
          // Hand the command to the Phaser scene.
          EventBus.emit("hero-action", msg.action);
          break;
        case "ERROR":
          appendLine("err", msg.payload);
          break;
        case "DONE":
          setStatus("ready");
          break;
      }
    },
    [appendLine],
  );

  const spawnWorker = useCallback(() => {
    const worker = new Worker(
      new URL("../workers/pyodide.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = handleMessage;
    worker.onerror = (e) => appendLine("err", `Worker crashed: ${e.message}`);
    const init: WorkerRequest = { type: "INIT" };
    worker.postMessage(init);
    workerRef.current = worker;
  }, [handleMessage, appendLine]);

  // Boot once on mount.
  useEffect(() => {
    spawnWorker();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [spawnWorker]);

  const run = useCallback(
    (code: string) => {
      if (!workerRef.current || status === "loading") return;
      setStatus("running");
      EventBus.emit("reset-level");
      const id = ++runId.current;
      const request: WorkerRequest = { type: "RUN", id, code };
      workerRef.current.postMessage(request);
    },
    [status],
  );

  const stop = useCallback(() => {
    appendLine("system", "⏹ Execution stopped. Rebooting Python…");
    workerRef.current?.terminate();
    setStatus("loading");
    EventBus.emit("reset-level");
    spawnWorker();
  }, [appendLine, spawnWorker]);

  return { status, lines, run, stop, appendLine, clear };
}

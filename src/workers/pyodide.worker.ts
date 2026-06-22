/// <reference lib="webworker" />
/**
 * Sandboxed Python engine.
 *
 * Runs entirely off the main thread so that a `while True:` in a beginner's
 * code freezes only this worker — never the browser UI. The main thread can
 * `terminate()` this worker at any time to "stop" a runaway program.
 *
 * Pyodide (the CPython -> WASM runtime) is loaded from a CDN at runtime rather
 * than bundled, so the wasm payload is cached by the browser and never bloats
 * our build. We import the matching `pyodide` npm package only for its types.
 */
import type { PyodideInterface } from "pyodide";
import type {
  HeroAction,
  WorkerRequest,
  WorkerResponse,
} from "../types/messages";

// Pin a version so the JS glue (loaded below) and the wasm assets match.
const PYODIDE_VERSION = "0.26.4";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const ctx = self as unknown as DedicatedWorkerGlobalScope;

/** Strongly-typed wrapper around `postMessage`. */
function post(message: WorkerResponse): void {
  ctx.postMessage(message);
}

/* -------------------------------------------------------------------------- */
/*  Engine boot                                                               */
/* -------------------------------------------------------------------------- */

let pyodideReady: Promise<PyodideInterface> | null = null;

/** The id of the run currently in flight, so async output is tagged correctly. */
let activeRunId = 0;

async function bootPyodide(): Promise<PyodideInterface> {
  post({ type: "STATUS", payload: "Downloading Python runtime…" });

  // `pyodide.mjs` is an ES module; a module worker can dynamic-import it.
  // The `@vite-ignore` keeps Vite from trying to resolve the absolute URL.
  const { loadPyodide } = await import(
    /* @vite-ignore */ `${PYODIDE_CDN}pyodide.mjs`
  );

  const pyodide: PyodideInterface = await loadPyodide({
    indexURL: PYODIDE_CDN,
  });

  // Route Python's stdout / stderr back to the UI console.
  pyodide.setStdout({
    batched: (line: string) => post({ type: "STDOUT", payload: line }),
  });
  pyodide.setStderr({
    batched: (line: string) => post({ type: "STDERR", payload: line }),
  });

  post({ type: "STATUS", payload: "Python ready." });
  return pyodide;
}

function ensurePyodide(): Promise<PyodideInterface> {
  if (!pyodideReady) {
    pyodideReady = bootPyodide();
    pyodideReady.then(() => post({ type: "READY" }));
  }
  return pyodideReady;
}

/* -------------------------------------------------------------------------- */
/*  The `hero` API exposed to Python                                          */
/* -------------------------------------------------------------------------- */

/**
 * Builds the JavaScript object injected into Python as `hero`. Each method
 * emits a structured action message; the Phaser scene replays them in order.
 *
 * `runId` is captured per-run so that actions are attributed to the program
 * that produced them (important if the user spams "Run").
 */
function makeHeroApi(runId: number) {
  const emit = (action: HeroAction) => post({ type: "ACTION", id: runId, action });

  return {
    move_forward: () => emit({ type: "MOVE_FORWARD" }),
    turn_left: () => emit({ type: "TURN_LEFT" }),
    turn_right: () => emit({ type: "TURN_RIGHT" }),
    turn_around: () => emit({ type: "TURN_AROUND" }),
    say: (message: unknown) =>
      emit({ type: "SAY", payload: String(message ?? "") }),
  };
}

/* -------------------------------------------------------------------------- */
/*  Run user code                                                             */
/* -------------------------------------------------------------------------- */

async function runCode(id: number, code: string): Promise<void> {
  activeRunId = id;
  const pyodide = await ensurePyodide();

  // Fresh namespace per run so state never leaks between executions.
  const namespace = pyodide.toPy({ hero: makeHeroApi(id) });

  try {
    await pyodide.runPythonAsync(code, { globals: namespace });
  } catch (err) {
    // Pyodide's PythonError carries a ready-to-display traceback in `.message`.
    const message = err instanceof Error ? err.message : String(err);
    post({ type: "ERROR", id, payload: message });
  } finally {
    namespace.destroy();
    post({ type: "DONE", id });
  }
}

/* -------------------------------------------------------------------------- */
/*  Message pump                                                              */
/* -------------------------------------------------------------------------- */

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  switch (msg.type) {
    case "INIT":
      // Warm the engine up front so the first "Run" is snappy.
      void ensurePyodide();
      break;
    case "RUN":
      void runCode(msg.id, msg.code);
      break;
  }
};

// Surface unexpected worker-level failures (e.g. a CDN download error) instead
// of letting them vanish silently.
ctx.onerror = (e) => {
  post({
    type: "ERROR",
    id: activeRunId,
    payload: `Worker error: ${e instanceof ErrorEvent ? e.message : String(e)}`,
  });
};

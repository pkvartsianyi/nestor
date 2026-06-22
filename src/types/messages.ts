/**
 * The message contract shared between the Pyodide Web Worker and the main thread.
 *
 * Keeping every message shape in one place means the worker and the React layer
 * can never drift apart — both sides import the same discriminated unions.
 */

/* -------------------------------------------------------------------------- */
/*  Hero actions                                                              */
/* -------------------------------------------------------------------------- */

/**
 * A single command the Python `hero` API emits. The Phaser scene consumes these
 * one at a time and animates the character accordingly.
 */
export type HeroAction =
  | { type: "MOVE_FORWARD" }
  | { type: "TURN_LEFT" }
  | { type: "TURN_RIGHT" }
  | { type: "TURN_AROUND" }
  | { type: "SAY"; payload: string };

export type HeroActionType = HeroAction["type"];

/* -------------------------------------------------------------------------- */
/*  Main thread  ->  Worker                                                   */
/* -------------------------------------------------------------------------- */

export type WorkerRequest =
  | { type: "INIT" }
  | { type: "RUN"; id: number; code: string };

/* -------------------------------------------------------------------------- */
/*  Worker  ->  Main thread                                                   */
/* -------------------------------------------------------------------------- */

export type WorkerResponse =
  /** Pyodide finished downloading + booting; the engine is ready to run code. */
  | { type: "READY" }
  /** A loading progress note while Pyodide downloads (shown in the console). */
  | { type: "STATUS"; payload: string }
  /** A `print()` line from user code. */
  | { type: "STDOUT"; payload: string }
  /** Output written to stderr. */
  | { type: "STDERR"; payload: string }
  /** A structured hero command intercepted from user code. */
  | { type: "ACTION"; id: number; action: HeroAction }
  /** A syntax or runtime error (already formatted as a traceback string). */
  | { type: "ERROR"; id: number; payload: string }
  /** The run identified by `id` finished (successfully or with an error). */
  | { type: "DONE"; id: number };

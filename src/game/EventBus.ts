import Phaser from "phaser";
import type { HeroAction } from "../types/messages";

/**
 * The bridge between React and Phaser.
 *
 * React (which owns the worker connection) emits `hero-action` / `reset-level`
 * onto this bus; the active Phaser scene listens and animates. The scene emits
 * `level-complete`, `console-log`, and `hero-moved` back out, which React
 * listens to in order to drive the console and persist progress.
 *
 * A single shared emitter keeps the two worlds decoupled — neither holds a
 * direct reference to the other.
 */
export interface EventBusEvents {
  /** React -> Scene: enqueue a hero command for animation. */
  "hero-action": (action: HeroAction) => void;
  /** React -> Scene: return the hero to the level start and clear the queue. */
  "reset-level": () => void;
  /** Scene -> React: the hero reached the goal tile. */
  "level-complete": () => void;
  /** Scene -> React: a line to append to the output console. */
  "console-log": (line: string) => void;
}

export const EventBus = new Phaser.Events.EventEmitter();

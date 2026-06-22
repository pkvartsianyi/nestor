/**
 * Level types + progression helpers.
 *
 * The level *data* lives in static JSON under `public/levels/` and is loaded at
 * runtime via {@link ./levelLoader}. This module only owns the shape of that
 * data and the lock/complete logic derived from a user's `currentLevel`.
 *
 * A level's `order` (1-based) is the unit of progression: the profile's
 * `currentLevel` is the highest `order` the user has unlocked, so a level is
 * - **completed** when `order < currentLevel`
 * - **unlocked**  when `order <= currentLevel`
 * - **locked**    when `order > currentLevel`
 */

/** The gameplay payload consumed by the Phaser scene. */
export interface GameData {
  /** Pixel size of one grid tile. */
  tile: number;
  cols: number;
  rows: number;
  /** Hero spawn tile + initial facing (0=right, 90=down, 180=left, 270=up). */
  start: { col: number; row: number; facing: number };
  /** Goal position in **pixels** — compared against the sprite's coordinates. */
  targetX: number;
  targetY: number;
}

/** A full level as stored in `public/levels/level_N.json`. */
export interface LevelData {
  id: string;
  order: number;
  title: string;
  topic: string;
  description: string;
  xpReward: number;
  starterCode: string;
  gameData: GameData;
}

export const isUnlocked = (level: { order: number }, currentLevel: number) =>
  level.order <= currentLevel;

export const isCompleted = (level: { order: number }, currentLevel: number) =>
  level.order < currentLevel;

import Phaser from "phaser";
import type { Types } from "phaser";

/** Grid + visual constants shared across the game layer. */
export const GRID = {
  cols: 8,
  rows: 6,
  tile: 72,
} as const;

/** Tile (col,row) where the hero spawns, and which way it faces. */
export const START = { col: 0, row: 0, facing: 0 } as const; // 0deg = facing right

/** Tile (col,row) the hero must reach to complete the level. */
export const GOAL = { col: 7, row: 5 } as const;

export const COLORS = {
  background: 0x0b1120,
  gridLine: 0x1e293b,
  goal: 0xfacc15,
  goalRing: 0xfde68a,
  heroBody: 0x2dd4bf,
  heroFace: 0x0f172a,
  heroTrail: 0x134e4a,
} as const;

export const CANVAS = {
  width: GRID.cols * GRID.tile,
  height: GRID.rows * GRID.tile,
} as const;

/** Milliseconds per single tile move / turn animation. */
export const STEP_DURATION = 380;

export function buildPhaserConfig(
  parent: HTMLElement,
  scene: new () => Phaser.Scene,
): Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.background,
    width: CANVAS.width,
    height: CANVAS.height,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: { debug: false },
    },
    scene: [scene],
  };
}

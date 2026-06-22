import Phaser from "phaser";
import type { Types } from "phaser";
import type { LevelData } from "./levels";

export const COLORS = {
  background: 0xe8f4ff, // soft sky
  gridLine: 0xc3e0f5,
  goal: 0xffc83d, // sunny
  goalRing: 0xffe6a3,
} as const;

/** Milliseconds per single tile move / turn animation. */
export const STEP_DURATION = 380;

/** Registry key under which the active level is stashed for the scene to read. */
export const LEVEL_REGISTRY_KEY = "level";

export function buildPhaserConfig(
  parent: HTMLElement,
  level: LevelData,
  scene: new () => Phaser.Scene,
): Types.Core.GameConfig {
  const { tile, cols, rows } = level.gameData;
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.background,
    width: cols * tile,
    height: rows * tile,
    // Keep the pixel-art sprite crisp when scaled up.
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: { debug: false },
    },
    // Stash the level before any scene boots so `create()` can read it.
    callbacks: {
      preBoot: (game) => game.registry.set(LEVEL_REGISTRY_KEY, level),
    },
    scene: [scene],
  };
}

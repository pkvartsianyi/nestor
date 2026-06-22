import Phaser from "phaser";
import type { HeroAction } from "../types/messages";
import { EventBus } from "./EventBus";
import { COLORS, LEVEL_REGISTRY_KEY, STEP_DURATION } from "./gameConfig";
import type { LevelData } from "./levels";

/** How close (in px) the sprite must be to the target to count as "reached". */
const GOAL_TOLERANCE = 2;

/** Pixel-art hero ("Nestor") directional sprites, served from `public/`. */
const SPRITE_BASE = `${import.meta.env.BASE_URL}2D_pixel_art_game_sprite/2D_pixel_art_game_sprite/rotations/`;
// Each 88x88 rotation PNG is a 2x2 grid of four 44x44 animation frames.
const FRAME = 44;

/** Maps a normalized facing (deg) to its spritesheet/animation key + source file. */
const FACING_SPRITES: Record<number, { key: string; file: string }> = {
  0: { key: "hero-east", file: "east.png" },
  90: { key: "hero-south", file: "south.png" },
  180: { key: "hero-west", file: "west.png" },
  270: { key: "hero-north", file: "north.png" },
};

const animKey = (textureKey: string) => `${textureKey}-walk`;

/**
 * A grid-based level driven entirely by {@link LevelData} (read from the Phaser
 * registry at `create()` time, having been fetched from static JSON).
 *
 * Actions arriving from the Pyodide worker — relayed via {@link EventBus} as
 * `lev-action` — are queued and replayed one tween at a time. Goal detection is
 * done in the Phaser `update()` loop: every frame we compare the sprite's
 * coordinates against `gameData.targetX/targetY`, and emit `LEVEL_COMPLETE` the
 * moment they match.
 */
export class LevelScene extends Phaser.Scene {
  private level!: LevelData;
  private tile = 72;
  private hero!: Phaser.GameObjects.Sprite;
  private goalMarker!: Phaser.GameObjects.Container;
  /** The hero's fitted scale. */
  private baseScale = 1;

  /** Hero position in grid coordinates. */
  private col = 0;
  private row = 0;
  /** Facing in degrees: 0=right, 90=down, 180=left, 270=up. */
  private facing = 0;

  private readonly queue: HeroAction[] = [];
  private animating = false;
  private completed = false;

  constructor() {
    super("LevelScene");
  }

  preload(): void {
    for (const { key, file } of Object.values(FACING_SPRITES)) {
      this.load.spritesheet(key, `${SPRITE_BASE}${file}`, {
        frameWidth: FRAME,
        frameHeight: FRAME,
      });
    }
  }

  create(): void {
    this.level = this.registry.get(LEVEL_REGISTRY_KEY) as LevelData;
    this.tile = this.level.gameData.tile;

    this.createAnimations();
    this.drawGrid();
    this.goalMarker = this.createGoalMarker();
    this.hero = this.createHero();
    this.placeHeroAtStart();

    EventBus.on("lev-action", this.enqueue, this);
    EventBus.on("reset-level", this.reset, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
  }

  /**
   * Game-state validation, run every frame.
   *
   * The moment the sprite's coordinates match the level's target coordinates
   * (within a small pixel tolerance), the level is complete.
   */
  update(): void {
    if (!this.hero || this.completed) return;
    const { targetX, targetY } = this.level.gameData;
    const reached =
      Phaser.Math.Distance.Between(this.hero.x, this.hero.y, targetX, targetY) <=
      GOAL_TOLERANCE;
    if (reached) {
      this.completed = true;
      this.onGoalReached();
    }
  }

  /* ----------------------------------------------------------------------- */
  /*  Drawing                                                                */
  /* ----------------------------------------------------------------------- */

  private tileCenter(col: number, row: number): { x: number; y: number } {
    return { x: col * this.tile + this.tile / 2, y: row * this.tile + this.tile / 2 };
  }

  private drawGrid(): void {
    const { cols, rows } = this.level.gameData;
    const g = this.add.graphics();
    g.lineStyle(1, COLORS.gridLine, 1);
    for (let c = 0; c <= cols; c++) {
      g.lineBetween(c * this.tile, 0, c * this.tile, rows * this.tile);
    }
    for (let r = 0; r <= rows; r++) {
      g.lineBetween(0, r * this.tile, cols * this.tile, r * this.tile);
    }
  }

  private createGoalMarker(): Phaser.GameObjects.Container {
    const { targetX, targetY } = this.level.gameData;
    const ring = this.add.circle(0, 0, this.tile * 0.36, COLORS.goalRing, 0.18);
    const star = this.add.star(0, 0, 5, this.tile * 0.16, this.tile * 0.32, COLORS.goal);
    const container = this.add.container(targetX, targetY, [ring, star]);

    this.tweens.add({ targets: star, angle: 360, duration: 6000, repeat: -1 });
    this.tweens.add({
      targets: ring,
      scale: { from: 0.8, to: 1.15 },
      alpha: { from: 0.35, to: 0.08 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut",
    });
    return container;
  }

  /** One looping 4-frame walk/idle animation per direction. */
  private createAnimations(): void {
    for (const { key } of Object.values(FACING_SPRITES)) {
      if (this.anims.exists(animKey(key))) continue;
      this.anims.create({
        key: animKey(key),
        frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }
  }

  private createHero(): Phaser.GameObjects.Sprite {
    const sprite = this.add.sprite(0, 0, FACING_SPRITES[0].key);
    // Fit the 44px frame to ~92% of a tile.
    this.baseScale = (this.tile * 0.92) / FRAME;
    sprite.setScale(this.baseScale);
    return sprite;
  }

  private facingKey(): string {
    const normalized = (((this.facing % 360) + 360) % 360) as 0 | 90 | 180 | 270;
    return FACING_SPRITES[normalized].key;
  }

  /** Start the walk cycle for the current facing (used while moving). */
  private playWalk(): void {
    this.hero.play(animKey(this.facingKey()), true);
  }

  /** Stand still: stop the walk cycle and show the first (idle) frame. */
  private showIdleFrame(): void {
    this.hero.anims.stop();
    this.hero.setTexture(this.facingKey(), 0);
  }

  private placeHeroAtStart(): void {
    const { start } = this.level.gameData;
    this.col = start.col;
    this.row = start.row;
    this.facing = start.facing;
    const { x, y } = this.tileCenter(this.col, this.row);
    this.hero.setPosition(x, y);
    this.hero.setScale(this.baseScale);
    this.showIdleFrame();
  }

  /* ----------------------------------------------------------------------- */
  /*  Action queue                                                           */
  /* ----------------------------------------------------------------------- */

  private enqueue(action: HeroAction): void {
    this.queue.push(action);
    if (!this.animating) this.processNext();
  }

  private processNext(): void {
    const action = this.queue.shift();
    if (!action) {
      this.animating = false;
      return;
    }
    this.animating = true;
    switch (action.type) {
      case "MOVE_FORWARD":
        return this.moveForward();
      case "TURN_LEFT":
        return this.turn(-90);
      case "TURN_RIGHT":
        return this.turn(90);
      case "TURN_AROUND":
        return this.turn(180);
      case "SAY":
        return this.say(action.payload);
    }
  }

  private facingDelta(): { dc: number; dr: number } {
    switch (((this.facing % 360) + 360) % 360) {
      case 0:
        return { dc: 1, dr: 0 };
      case 90:
        return { dc: 0, dr: 1 };
      case 180:
        return { dc: -1, dr: 0 };
      default:
        return { dc: 0, dr: -1 };
    }
  }

  private moveForward(): void {
    const { dc, dr } = this.facingDelta();
    const nextCol = this.col + dc;
    const nextRow = this.row + dr;
    const { cols, rows } = this.level.gameData;
    const inBounds =
      nextCol >= 0 && nextCol < cols && nextRow >= 0 && nextRow < rows;

    if (!inBounds) {
      EventBus.emit("console-log", "🚧 The hero bumped into the wall and stayed put.");
      const { x, y } = this.tileCenter(this.col, this.row);
      this.tweens.add({
        targets: this.hero,
        x: x + dc * 8,
        y: y + dr * 8,
        duration: STEP_DURATION / 3,
        yoyo: true,
        onComplete: () => this.processNext(),
      });
      return;
    }

    this.col = nextCol;
    this.row = nextRow;
    const { x, y } = this.tileCenter(this.col, this.row);
    // Walk cycle plays only while actually travelling between tiles.
    this.playWalk();
    this.tweens.add({
      targets: this.hero,
      x,
      y,
      duration: STEP_DURATION,
      ease: "Cubic.inOut",
      // Goal detection happens in update(); we just keep the queue moving.
      onComplete: () => {
        this.showIdleFrame();
        this.processNext();
      },
    });
  }

  private turn(deltaDeg: number): void {
    this.facing = (((this.facing + deltaDeg) % 360) + 360) % 360;
    // Directional sprite: show the new facing's idle frame (no walk in place).
    this.showIdleFrame();
    // Brief pause so turns read clearly and keep the queue's pacing.
    this.time.delayedCall(STEP_DURATION * 0.6, () => this.processNext());
  }

  private say(message: string): void {
    EventBus.emit("console-log", `🦸 ${message}`);
    const bubble = this.add
      .text(this.hero.x, this.hero.y - this.tile * 0.55, message, {
        fontFamily: '"Baloo 2", ui-rounded, sans-serif',
        fontSize: "15px",
        color: "#3b2f5c",
        backgroundColor: "#ffffff",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5, 1);
    this.tweens.add({
      targets: bubble,
      y: bubble.y - 16,
      alpha: { from: 1, to: 0 },
      delay: 700,
      duration: 600,
      onComplete: () => {
        bubble.destroy();
        this.processNext();
      },
    });
  }

  private onGoalReached(): void {
    EventBus.emit("console-log", "🎉 Goal reached! Level complete.");
    this.tweens.add({
      targets: this.goalMarker,
      scale: { from: 1, to: 1.6 },
      alpha: { from: 1, to: 0 },
      duration: 700,
      ease: "Quad.out",
    });
    this.cameras.main.flash(400, 255, 200, 61); // sunny celebration
    EventBus.emit("LEVEL_COMPLETE");
  }

  /* ----------------------------------------------------------------------- */
  /*  Lifecycle                                                              */
  /* ----------------------------------------------------------------------- */

  private reset(): void {
    this.tweens.killTweensOf(this.hero);
    this.queue.length = 0;
    this.animating = false;
    this.completed = false;
    this.placeHeroAtStart();
  }

  private teardown(): void {
    EventBus.off("lev-action", this.enqueue, this);
    EventBus.off("reset-level", this.reset, this);
  }
}

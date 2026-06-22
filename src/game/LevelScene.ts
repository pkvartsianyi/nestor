import Phaser from "phaser";
import type { HeroAction } from "../types/messages";
import { EventBus } from "./EventBus";
import { COLORS, GOAL, GRID, START, STEP_DURATION } from "./gameConfig";

/**
 * A simple grid-based level.
 *
 * The hero spawns at {@link START} and must reach {@link GOAL}. Actions arriving
 * from the Pyodide worker (relayed via {@link EventBus}) are queued and replayed
 * one at a time so the character animates smoothly regardless of how fast the
 * Python program emitted them.
 */
export class LevelScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Container;
  private goalMarker!: Phaser.GameObjects.Container;

  /** Hero position in grid coordinates. */
  private col: number = START.col;
  private row: number = START.row;
  /** Facing in degrees: 0=right, 90=down, 180=left, 270=up. */
  private facing: number = START.facing;

  private readonly queue: HeroAction[] = [];
  private animating = false;
  private completed = false;

  constructor() {
    super("LevelScene");
  }

  create(): void {
    this.drawGrid();
    this.goalMarker = this.createGoalMarker();
    this.hero = this.createHero();
    this.placeHeroAtStart();

    // React -> Scene wiring. Bound and cleaned up on shutdown.
    EventBus.on("hero-action", this.enqueue, this);
    EventBus.on("reset-level", this.reset, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);

    // Gentle idle "breathing" so the hero feels alive while waiting.
    this.tweens.add({
      targets: this.hero,
      scale: { from: 1, to: 1.06 },
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut",
    });
  }

  /* ----------------------------------------------------------------------- */
  /*  Drawing                                                                */
  /* ----------------------------------------------------------------------- */

  private static tileCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: col * GRID.tile + GRID.tile / 2,
      y: row * GRID.tile + GRID.tile / 2,
    };
  }

  private drawGrid(): void {
    const g = this.add.graphics();
    g.lineStyle(1, COLORS.gridLine, 1);
    for (let c = 0; c <= GRID.cols; c++) {
      g.lineBetween(c * GRID.tile, 0, c * GRID.tile, GRID.rows * GRID.tile);
    }
    for (let r = 0; r <= GRID.rows; r++) {
      g.lineBetween(0, r * GRID.tile, GRID.cols * GRID.tile, r * GRID.tile);
    }
  }

  private createGoalMarker(): Phaser.GameObjects.Container {
    const { x, y } = LevelScene.tileCenter(GOAL.col, GOAL.row);
    const ring = this.add.circle(0, 0, GRID.tile * 0.36, COLORS.goalRing, 0.18);
    const star = this.add.star(0, 0, 5, GRID.tile * 0.16, GRID.tile * 0.32, COLORS.goal);
    const container = this.add.container(x, y, [ring, star]);

    this.tweens.add({
      targets: star,
      angle: 360,
      duration: 6000,
      repeat: -1,
    });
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

  private createHero(): Phaser.GameObjects.Container {
    const r = GRID.tile * 0.32;
    // Rounded body.
    const body = this.add.graphics();
    body.fillStyle(COLORS.heroBody, 1);
    body.fillRoundedRect(-r, -r, r * 2, r * 2, 10);
    // A triangular "nose" on the right edge marks the facing direction.
    const nose = this.add.triangle(
      0,
      0,
      r * 0.6,
      -r * 0.5,
      r * 0.6,
      r * 0.5,
      r * 1.15,
      0,
      COLORS.heroBody,
    );
    // Two eyes, also on the leading edge.
    const eyeTop = this.add.circle(r * 0.35, -r * 0.32, r * 0.13, COLORS.heroFace);
    const eyeBottom = this.add.circle(r * 0.35, r * 0.32, r * 0.13, COLORS.heroFace);

    return this.add.container(0, 0, [body, nose, eyeTop, eyeBottom]);
  }

  private placeHeroAtStart(): void {
    this.col = START.col;
    this.row = START.row;
    this.facing = START.facing;
    const { x, y } = LevelScene.tileCenter(this.col, this.row);
    this.hero.setPosition(x, y);
    this.hero.setRotation(Phaser.Math.DegToRad(this.facing));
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

    const inBounds =
      nextCol >= 0 && nextCol < GRID.cols && nextRow >= 0 && nextRow < GRID.rows;

    if (!inBounds) {
      EventBus.emit("console-log", "🚧 Hero bumped into the wall and stayed put.");
      // Small nudge for feedback, then continue with the next action.
      const { x, y } = LevelScene.tileCenter(this.col, this.row);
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
    const { x, y } = LevelScene.tileCenter(this.col, this.row);

    this.tweens.add({
      targets: this.hero,
      x,
      y,
      duration: STEP_DURATION,
      ease: "Cubic.inOut",
      onComplete: () => {
        this.checkGoal();
        this.processNext();
      },
    });
  }

  private turn(deltaDeg: number): void {
    this.facing = (((this.facing + deltaDeg) % 360) + 360) % 360;
    this.tweens.add({
      targets: this.hero,
      rotation: this.hero.rotation + Phaser.Math.DegToRad(deltaDeg),
      duration: STEP_DURATION * 0.8,
      ease: "Cubic.inOut",
      onComplete: () => this.processNext(),
    });
  }

  private say(message: string): void {
    EventBus.emit("console-log", `🦸 ${message}`);
    const bubble = this.add
      .text(this.hero.x, this.hero.y - GRID.tile * 0.55, message, {
        fontFamily: "ui-monospace, monospace",
        fontSize: "14px",
        color: "#e2e8f0",
        backgroundColor: "#1e293b",
        padding: { x: 8, y: 4 },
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

  private checkGoal(): void {
    if (this.completed) return;
    if (this.col === GOAL.col && this.row === GOAL.row) {
      this.completed = true;
      EventBus.emit("console-log", "🎉 Goal reached! Level complete.");
      this.celebrate();
      EventBus.emit("level-complete");
    }
  }

  private celebrate(): void {
    this.tweens.add({
      targets: this.goalMarker,
      scale: { from: 1, to: 1.6 },
      alpha: { from: 1, to: 0 },
      duration: 700,
      ease: "Quad.out",
    });
    this.cameras.main.flash(400, 45, 212, 191);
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
    // Restore the idle breathing tween (killed above).
    this.tweens.add({
      targets: this.hero,
      scale: { from: 1, to: 1.06 },
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut",
    });
  }

  private teardown(): void {
    EventBus.off("hero-action", this.enqueue, this);
    EventBus.off("reset-level", this.reset, this);
  }
}

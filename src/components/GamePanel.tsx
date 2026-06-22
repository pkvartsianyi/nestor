import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { LevelScene } from "../game/LevelScene";
import { buildPhaserConfig } from "../game/gameConfig";
import type { LevelData } from "../game/levels";

interface GamePanelProps {
  level: LevelData;
}

/**
 * Hosts the Phaser game canvas inside React.
 *
 * Phaser owns its own render loop and canvas; React just provides a mount point
 * and the active {@link LevelData} (passed into the scene via the game
 * registry). All gameplay communication flows through the EventBus, so this
 * component never re-renders the running game.
 *
 * It is mounted with `key={level.id}` by the parent, so switching levels tears
 * down and rebuilds the game cleanly.
 */
export function GamePanel({ level }: GamePanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    const game = new Phaser.Game(
      buildPhaserConfig(containerRef.current, level, LevelScene),
    );
    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [level]);

  const aspect = level.gameData.cols / level.gameData.rows;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between px-5 py-3">
        <span className="font-display text-lg font-extrabold text-ink">
          {level.title}
        </span>
        <span className="rounded-full bg-white/70 px-3 py-1 text-sm font-bold text-ink/50">
          Reach the ⭐ goal!
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-hidden p-5">
        <div
          ref={containerRef}
          style={{ aspectRatio: String(aspect) }}
          className="w-full max-w-3xl overflow-hidden rounded-4xl border-4 border-white shadow-card"
        />
      </div>
    </div>
  );
}

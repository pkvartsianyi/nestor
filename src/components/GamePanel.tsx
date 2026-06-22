import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { LevelScene } from "../game/LevelScene";
import { buildPhaserConfig } from "../game/gameConfig";

/**
 * Hosts the Phaser game canvas inside React.
 *
 * Phaser owns its own render loop and canvas; React just gives it a mount
 * point and tears it down on unmount. All gameplay communication flows
 * through the shared EventBus, not props, so this component never re-renders
 * the game.
 */
export function GamePanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const game = new Phaser.Game(
      buildPhaserConfig(containerRef.current, LevelScene),
    );
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
        <span className="text-sm font-semibold text-slate-300">Game World</span>
        <span className="text-xs text-slate-500">
          Guide the hero to the ⭐ goal
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-hidden bg-[#0b1120] p-4">
        <div
          ref={containerRef}
          className="aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-lg shadow-2xl ring-1 ring-slate-800"
        />
      </div>
    </div>
  );
}

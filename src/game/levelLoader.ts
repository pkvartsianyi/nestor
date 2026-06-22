import type { LevelData } from "./levels";

/**
 * Loads level data from static JSON in `public/levels/`.
 *
 * `manifest.json` lists the level files in order; each `level_N.json` is the
 * single source of truth for that level (display metadata + starter code +
 * `gameData`). Results are cached so navigating between the map and levels
 * doesn't re-fetch.
 */
interface Manifest {
  levels: string[];
}

// Honour Vite's base path so deploys under a sub-path still resolve.
const BASE = `${import.meta.env.BASE_URL}levels/`;

let allLevelsCache: LevelData[] | null = null;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to load ${path} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

/** Fetch every level, sorted by `order`. Cached after the first call. */
export async function fetchAllLevels(): Promise<LevelData[]> {
  if (allLevelsCache) return allLevelsCache;

  const manifest = await fetchJson<Manifest>(`${BASE}manifest.json`);
  const levels = await Promise.all(
    manifest.levels.map((file) => fetchJson<LevelData>(`${BASE}${file}`)),
  );
  levels.sort((a, b) => a.order - b.order);

  allLevelsCache = levels;
  return levels;
}

/** Fetch a single level by id. */
export async function fetchLevel(id: string): Promise<LevelData> {
  const all = await fetchAllLevels();
  const level = all.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown level: ${id}`);
  return level;
}

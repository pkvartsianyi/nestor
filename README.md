# Nestor — Learn Python by Playing

A split-screen, gamified Python learning SPA. Learners write Python in a Monaco
editor (left) and watch a hero animate across a Phaser game canvas (right) in
real time. Python runs in a sandboxed Pyodide Web Worker, so an infinite loop
never freezes the browser.

```
┌───────────────────────────┬───────────────────────────┐
│  Monaco editor  (Python)  │                           │
│  ┌─────────────────────┐  │     Phaser game canvas    │
│  │ hero.move_forward() │  │        🦸  →  →  ⭐        │
│  └─────────────────────┘  │                           │
│  Output console           │                           │
└───────────────────────────┴───────────────────────────┘
```

## The architecture loop

```
 Monaco editor ──code──▶ usePyodideWorker ──postMessage──▶ Pyodide Worker
                                                            │ runs Python
                                                            │ hero.move_forward()
                              ┌──ACTION / STDOUT / ERROR────┘
                              ▼
            EventBus.emit("hero-action")        Console (stdout / errors)
                              │
                              ▼
                Phaser LevelScene  ── animates hero, detects goal ──┐
                              │                                     │
        EventBus.emit("level-complete") ◀───────────────────────────┘
                              │
                              ▼
              saveProgress(userId, "level-1", { code, completed })
                     → Firestore users/{userId}/progress/{levelId}
```

1. **Sandboxed engine** — `src/workers/pyodide.worker.ts` boots Pyodide (CPython
   → WASM) off the main thread. A `hero` object is injected into the Python
   namespace; calling `hero.move_forward()` posts a structured
   `{ type: "MOVE_FORWARD" }` message back. `print()` and tracebacks are
   streamed as `STDOUT` / `ERROR`. "Stop" `terminate()`s the worker — the only
   reliable way to kill a runaway `while True:`.
2. **Game canvas** — `src/game/LevelScene.ts` is a grid level. Actions arriving
   via the `EventBus` are queued and replayed one tween at a time, so the hero
   animates smoothly no matter how fast Python emitted them. Reaching the goal
   tile emits `level-complete`.
3. **UI** — dark, developer-centric Tailwind layout: `Toolbar` (Run/Stop/Reset +
   engine status), `CodeEditor` (Monaco, Ctrl/Cmd+Enter to run), `Console`
   (stdout + red tracebacks), `GamePanel` (hosts Phaser).
4. **Storage** — `src/firebase/config.ts` + `progress.ts` provide anonymous auth
   and CRUD against `users/{userId}/progress/{levelId}`, triggered on level
   completion. **Works offline**: with no `VITE_FIREBASE_*` env vars it falls
   back to a local in-memory user + store.

## The `hero` Python API

| Python                  | Action            |
| ----------------------- | ----------------- |
| `hero.move_forward()`   | `MOVE_FORWARD`    |
| `hero.turn_left()`      | `TURN_LEFT`       |
| `hero.turn_right()`     | `TURN_RIGHT`      |
| `hero.turn_around()`    | `TURN_AROUND`     |
| `hero.say("hi")`        | `SAY`             |
| `print(...)`            | streamed to console |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 — playable immediately (offline mode)
```

Pyodide downloads from a CDN on first run (cached afterwards), so the first
boot needs a network connection.

### Enable real Firebase storage (optional)

```bash
cp .env.example .env   # fill with your Firebase web app config
```

Then in the Firebase console enable **Anonymous** sign-in (Authentication →
Sign-in method) and create a **Firestore** database.

```bash
npm run build      # type-check + production build
npm run preview    # serve the build
```

## Project layout

```
src/
├── App.tsx                  orchestrates the loop
├── types/messages.ts        worker ⇄ main message contract
├── workers/pyodide.worker.ts  sandboxed Python engine
├── game/
│   ├── EventBus.ts          React ⇄ Phaser bridge
│   ├── gameConfig.ts        grid / colors / Phaser config
│   └── LevelScene.ts        hero, grid, action queue, goal detection
├── components/              CodeEditor · Console · Toolbar · GamePanel
├── hooks/                   usePyodideWorker · useAuth
└── firebase/                config · progress (CRUD)
```

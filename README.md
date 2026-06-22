# Nestor — Learn Python by Playing

A gamified Python learning SPA. Learners log in, pick a level from a progression
map, then write Python in a Monaco editor (left) and watch a hero animate across
a Phaser canvas (right). Python runs in a sandboxed Pyodide Web Worker, so an
infinite loop never freezes the browser.

## Three application states

```
              ┌──────────────┐   sign in   ┌──────────────┐   pick level   ┌──────────────┐
   visitor ──▶│  LoginView   │────────────▶│   MapView    │───────────────▶│  LevelView   │
              │  email/Google│             │  XP + tree   │◀───────────────│ split-screen │
              └──────────────┘             └──────────────┘  complete level └──────────────┘
                                            (locked levels        (award XP, advance
                                             greyed out)           currentLevel, redirect)
```

- **LoginView** — dark landing page. Firebase email/password sign-up + login, a
  Google popup, and an offline **guest** mode when Firebase isn't configured.
- **MapView** — total XP + a progression tree. A level is locked (greyed out)
  when its `order > currentLevel`, current when `order === currentLevel`, and
  completed when `order < currentLevel`.
- **LevelView** — the gameplay loop: Monaco + Run/Stop/Reset + console on the
  left, the Phaser canvas on the right.

Routing is a tiny `useState`-based context (`src/state/navigation.tsx`) — no
router dependency. Auth gating in `App.tsx` decides Login vs. the routed views.

## The execution loop

```
 Monaco ──code──▶ usePyodideWorker ──postMessage──▶ Pyodide Worker (off main thread)
                                                     │ runs Python; lev.move_forward()
                       ┌──ACTION / STDOUT / ERROR────┘
                       ▼
       EventBus.emit("lev-action")            Console (stdout / red tracebacks)
                       │
                       ▼
          Phaser LevelScene ── animates hero; update() checks ──┐
                       │        sprite.x/y vs gameData.targetX/Y │
       EventBus.emit("LEVEL_COMPLETE") ◀───────────────────────────┘
                       │
                       ▼
   ProgressContext.completeLevel() → users/{userId}: code, xp += reward, currentLevel++
                       │
                       ▼
            CompletionModal → redirect to MapView
```

- **Sandboxed engine** (`src/workers/pyodide.worker.ts`): boots Pyodide
  (CPython→WASM) off the main thread; injects a `lev` object into a fresh Python
  namespace per run. `lev.move_forward()` posts `{ type: "MOVE_FORWARD" }`.
  `print()` and tracebacks stream back as `STDOUT` / `ERROR`. "Stop" terminates
  the worker — the only reliable way to kill `while True:`.
- **Level data** (`public/levels/*.json`): each level is a static JSON file
  (`manifest.json` lists them) holding display metadata, `starterCode`, and a
  `gameData` block with the grid, hero start, and **`targetX`/`targetY`** (the
  goal in pixels). `src/game/levelLoader.ts` fetches + caches them.
- **Phaser bridge** (`src/game/LevelScene.ts`): the active level is passed into
  the scene via the Phaser registry. Actions are queued and replayed one tween
  at a time. **Goal validation runs in the `update()` loop**: every frame it
  compares the sprite's coordinates against `gameData.targetX/targetY` and emits
  `LEVEL_COMPLETE` the instant they match.
- **Firestore** (`src/firebase/userProfile.ts`): one doc per user at
  `users/{userId}` holding `xp`, `currentLevel`, and a `code` map. Last saved
  code is loaded on level entry; completion increments `xp` and advances
  `currentLevel` (XP awarded only the first clear). **Works offline** via an
  in-memory fallback when `VITE_FIREBASE_*` env vars are absent.

## The `lev` Python API

| Python                | Action         |
| --------------------- | -------------- |
| `lev.move_forward()`  | `MOVE_FORWARD` |
| `lev.turn_left()`     | `TURN_LEFT`    |
| `lev.turn_right()`    | `TURN_RIGHT`   |
| `lev.turn_around()`   | `TURN_AROUND`  |
| `lev.say("hi")`       | `SAY`          |
| `print(...)`          | streamed to console |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 — "Continue as guest" works offline
```

Pyodide downloads from a CDN on first run (then cached), so the first boot needs
a network connection.

### Enable real auth + storage (optional)

```bash
cp .env.example .env   # fill with your Firebase web app config
```

In the Firebase console: enable **Email/Password** and **Google** sign-in
(Authentication → Sign-in method) and create a **Firestore** database. Suggested
security rule — a user may only touch their own doc:

```
match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

```bash
npm run build && npm run preview
```

## Project layout

```
public/levels/                  static level data
├── manifest.json               ordered list of level files
└── level_1.json … level_3.json each level's metadata + starterCode + gameData

src/
├── App.tsx                     providers + auth-gated routing
├── types/messages.ts           worker ⇄ main message contract
├── workers/pyodide.worker.ts   sandboxed Python engine (injects `lev`)
├── state/
│   ├── AuthContext.tsx         Firebase auth + guest fallback
│   ├── ProgressContext.tsx     profile (xp / currentLevel / code) + persistence
│   └── navigation.tsx          minimal view router
├── firebase/
│   ├── config.ts               app/auth/firestore init + Google provider
│   └── userProfile.ts          users/{userId} CRUD (offline fallback)
├── game/
│   ├── levels.ts               LevelData / GameData types + lock/complete logic
│   ├── levelLoader.ts          fetches + caches the static level JSON
│   ├── gameConfig.ts           colors + level-driven Phaser config
│   ├── EventBus.ts             React ⇄ Phaser bridge
│   └── LevelScene.ts           hero, grid, action queue, update()-loop validation
├── views/                      LoginView · MapView · LevelView
├── components/                 CodeEditor · Console · Toolbar · GamePanel
└── hooks/usePyodideWorker.ts   worker lifecycle + action relay
```

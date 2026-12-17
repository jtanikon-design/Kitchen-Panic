# Kitchen Panic

**Kitchen Panic** is a standalone, real-time **3-player** multiplayer cooking party game built with React, TypeScript, Tailwind CSS, Express, and WebSockets. Three chefs enter an adorable pastel kitchen, race a 30-second server-authoritative clock across five chaotic rounds, dodge synchronized kitchen disasters, and battle for the top spot on the winner podium.

---

## Features

- **Genuine 3-Player Real-Time Multiplayer**: Dedicated WebSocket server (`ws`) with strict 3-player rooms, unique 6-character room codes, invite links (`/?room=CODE`), room isolation, and 60-second reconnection grace tokens.
- **Server-Authoritative Match Loop**: Timers, round transitions, disaster triggers, ingredient validation, and scoring all execute on the server.
- **24 Unique Recipes & 32 Ingredients**: Categorized pantry shelf (Produce, Dairy & Eggs, Bakery & Grains, Proteins, Sweet & Chaos), required ingredient checklists, secret bonus garnishes (`+45 pts`), and decoy traps (`-35 pts`).
- **8 Interactive Synchronized Kitchen Disasters**:
  - *Stove Flare-Up!* (tap to extinguish flames)
  - *Melted Butter Floor!* (wobbling pantry tiles)
  - *Spicy Chili Cloud!* (pepper haze over labels)
  - *Blender Volcano!* (knocks 1 unsubmitted ingredient from bowls on the server)
  - *Anti-Gravity Kitchen!* (upside-down floating ingredients)
  - *Breaker Tripped!* (candlelit spotlight following your cursor)
  - *Hungry Pigeon Squad!* (shoo pigeons before round end)
  - *Strawberry Jam Splat!* (wipe jam off your recipe ticket)
- **5 Selectable 3D Cartoon Chefs**: Chef Mochi, Chef Yuzu, Chef Taro, Chef Peach, and Chef Matcha.
- **Synthesized Web Audio FX**: Bubbly pops, sizzling service bells, disaster sirens, countdown ticks, and podium fanfare with a persistent mute toggle.

---

## Project Structure

```text
├── shared/
│   ├── types.ts          # Shared WebSocket protocol, room state, recipe & scoring types
│   └── catalog.ts        # 5 chefs, 32 ingredients, 24 recipes, 8 kitchen disasters
├── server/
│   ├── gameEngine.ts     # Authoritative RoomManager, 5-round state machine, scoring & awards
│   └── wsServer.ts       # Express API + WebSocket server + heartbeat & room cleanup
├── server.ts             # Standalone server entrypoint (Vite dev middleware / static dist/)
├── src/
│   ├── assets/images/    # Generated 3D cartoon chefs & kitchen diorama
│   ├── components/       # ChefAvatar & custom pastel SVG ingredient/disaster art
│   ├── hooks/            # useKitchenSocket (WebSocket client, clock sync & reconnect)
│   ├── pages/            # LandingPage, LobbyPage, GameplayPage, ResultsPage
│   ├── utils/            # Web Audio API soundEngine
│   └── App.tsx
└── tests/
    └── gameEngine.test.ts # Unit & 3-client real WebSocket integration tests
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` if needed:

```bash
cp .env.example .env
```

Available variables:
- `PORT` — HTTP & WebSocket server port (defaults to `3000`)
- `NODE_ENV` — `development` or `production`
- `APP_URL` — Public URL of your deployed app
- `CORS_ORIGIN` — Optional comma-separated allowed origins in production
- `VITE_WS_URL` — Optional explicit WebSocket URL override if hosting frontend and backend separately

### 3. Run Locally (Development)

```bash
npm run dev
```

Open `http://localhost:3000` in **three separate browser tabs or windows** (session tokens are isolated per tab via `sessionStorage` so you can test 3 simultaneous players locally!).

---

## Testing

Run the automated unit + 3-client live WebSocket integration tests:

```bash
npm test
```

Run TypeScript typechecking:

```bash
npm run lint
```

---

## Production Build & Deployment

Kitchen Panic runs on a single unified Node.js server (`server.ts`) that serves both the built React frontend (`dist/`) and the `/ws` WebSocket endpoint on the same port (`PORT`, default `3000`).

### Build & Start

```bash
npm run build
npm start
```

### Health Check

Verify server readiness anytime via:

```text
GET /api/health
```

### Deploying to Cloud Platforms (Cloud Run, Railway, Render, Fly.io)

1. Set environment variable `NODE_ENV=production` and `PORT=3000` (or platform-injected `PORT`).
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Ensure WebSocket upgrades (`wss://`) are enabled on your host/load balancer. No external database is required; active rooms live cleanly in server memory with automatic idle cleanup.

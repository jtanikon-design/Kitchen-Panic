# Kitchen Panic

**Kitchen Panic** is a standalone, real-time **3-player** multiplayer cooking party game built with React 19, TypeScript, Tailwind CSS, Express, and WebSockets (`ws`). Three chefs enter a pastel kitchen, race the server-authoritative clock across playful recipes, survive synchronized kitchen disasters, unlock cosmetics, and compete or cooperate across multiple game modes and 6 languages.

---

## Key Features

- **3-Player Real-Time Multiplayer & Spectator Mode**: Strict 3-player active kitchens with 60-second reconnect recovery tokens, plus separate spectator seats (`bowlPrivate: true` masking) with live preset reactions and server-generated match highlights.
- **24 Core Recipes + 15 Seasonal Recipes & 6 Synchronized Kitchen Disasters**:
  - *Stove Fire* (`extinguish_tap`), *Hungry Pigeon* (`catch_pigeon`), *Tomato Attack* (`dodge_tomato`), *Melted Butter Slip* (`balance_butter`), *Blender Explosion* (`stop_blender`), and *Power Outage* (`identify_silhouette`).
- **Chef Wardrobe, Progression & Challenges**: Hats, outfits, aprons, accessories, faces, emotes, UTC-aligned daily/weekly challenges, streak milestones with 1-day grace protection, XP chef tiers, and Daily/Weekly/All-Time + Friends leaderboards.
- **Special Modes & Custom Rules Creator**: Classic Panic, Rush Hour, Teamwork Kitchen, Maximum Chaos, Mystery Recipe, Relaxed Cooking, plus shareable custom rule presets and Community Hub challenges/competitions.
- **Kitchen Buddy Interactive Tutorial & Practice Mode**: 7-step guided onboarding + risk-free solo practice kitchen (excluded from ranked stats).
- **Internationalization & Accessibility**: Full UI & in-game localization in English (`en`), Hindi (`hi`), Telugu (`te`), Spanish (`es`), Japanese (`ja`), and French (`fr`), plus text scaling, high contrast, color-blind badges, motion controls, and synthesized audio captions.
- **Admin Console, Encrypted Backups & Automated QA Lab**: Backend-authenticated admin dashboard (`/admin` or `?admin=1`), SHA-256 + optional AES-256-GCM backups, integrity check/repair, recovery passkeys (`KP-XXXX-XXXX`), and isolated QA simulation suite.

---

## Architecture Overview

```text
├── shared/
│   ├── types.ts             # WebSocket protocol, room state, profile, community & admin types
│   └── catalog.ts           # Chefs, ingredients, 24+15 recipes, 6 disasters, cosmetics & seasons
├── server/
│   ├── gameEngine.ts        # Authoritative RoomManager, modes, disasters, spectator privacy & scoring
│   ├── profileStore.ts      # Profiles, UTC missions, streaks, leaderboards, friends, safety & portability
│   ├── communityStore.ts    # Custom rule presets, reports, announcements, audit logs & community goals
│   ├── backupManager.ts     # SHA-256 + optional AES-256-GCM snapshots, validation & pre-restore safety
│   ├── qaLab.ts             # Isolated in-memory 3-player, spectator, anti-cheat & load QA runner
│   └── wsServer.ts          # Express API + WebSocket server, rate limiting, auth & admin endpoints
├── server.ts                # Unified HTTP + WebSocket entrypoint with static caching & graceful shutdown
├── src/
│   ├── i18n/                # Localization context & dictionaries (en, hi, te, es, ja, fr)
│   ├── hooks/               # useKitchenSocket & useSoundSettings
│   ├── components/          # Chefs, mini-games, modals, sound controls, tutorial, admin console
│   ├── pages/               # Landing, Lobby, Gameplay, Spectator & Results views
│   └── utils/               # Synthesized Web Audio soundEngine & preferences
└── tests/
    └── gameEngine.test.ts   # Unit + real 3-player & spectator WebSocket integration tests
```

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000` in separate browser tabs/windows to test 3 active players + spectators locally (`sessionStorage` isolates per-tab room tokens).

### Verification Scripts

```bash
npm run lint   # TypeScript type-check (tsc --noEmit)
npm test       # Automated unit & live WebSocket suite
npm run build  # Production Vite client bundle -> dist/
npm start      # Start production Express + WebSocket server
```

---

## Environment Variables

| Variable | Purpose | Production Notes |
| --- | --- | --- |
| `PORT` | HTTP & WebSocket port (`3000`) | Automatically set by most PaaS hosts |
| `NODE_ENV` | `development` or `production` | Must be `production` when serving `dist/` |
| `APP_URL` | Public deployment URL | Update before submitting `public/sitemap.xml` |
| `CORS_ORIGIN` | Allowed origins (comma-separated) | Set if hosting client & WS server separately |
| `VITE_WS_URL` | Explicit WS URL override | Leave blank for single-server deploys |
| `ADMIN_SECRET` | Admin Console secret passphrase | **Required** in production to enable `/api/admin/*` |
| `BACKUP_ENCRYPTION_KEY` | Optional AES-256-GCM key | Encrypts `.kitchen-panic-backups/` files at rest |
| `BACKUP_INTERVAL_MS` | Backup cadence (`21600000` = 6h) | Set `0` to disable periodic disk backups |
| `ALLOW_ADMIN_QA_IN_PROD` | Enable QA load runner in prod | Keep `false` in production |

---

## Hosting Cost & Architecture Comparison

Kitchen Panic runs on **one Node.js process** with built-in WebSockets and JSON persistence—no mandatory paid external database or third-party auth fees at small scale:

| Scale / Platform | Estimated Stack | Cost Notes | When to Choose |
| --- | --- | --- | --- |
| **Hobby / Small Launch** (1–15 active rooms) | Single Node instance on **Render**, **Railway**, or **Fly.io** + persistent disk volume | Lowest cost (~free tier to ~$5–$7/mo). Persistent disk keeps `.kitchen-panic-data/` & `.kitchen-panic-backups/`. | Best default for immediate launch with WebSockets (`wss://`). |
| **Containerized / Auto-Scale** | **Google Cloud Run** (`--session-affinity`, min-instances=1 if avoiding cold starts) + external object storage/DB | Pay-per-request CPU/memory; requires moving JSON stores to Firestore/Postgres before multi-instance scaling. | Good for zero-ops container pipelines. |
| **Static Frontend + Dedicated WS Backend** | **Vercel / Netlify** for `dist/` + **Fly.io / Railway** for `server.ts` (`VITE_WS_URL` + `CORS_ORIGIN`) | Vercel Hobby/Pro cannot host stateful WebSocket rooms; offload `server.ts` cleanly. | Useful if CDN edge caching for static assets is prioritized. |

---

## Scaling Capacity & Persistence Roadmap

- **1–10 Concurrent Rooms (30 chefs + spectators)**: Comfortably handled by a single Node.js instance (`~60–120 MB` RAM) with local JSON persistence and scheduled backups.
- **10–50 Concurrent Rooms (150 chefs)**: Keep 1–2 dedicated vCPUs, ensure `NODE_ENV=production` so static assets are immutable-cached (`Cache-Control`), and keep `BACKUP_INTERVAL_MS` reasonable (`6h`).
- **50–100+ Concurrent Rooms / Multi-Instance**: Move `ProfileStore` & `CommunityStore` to a shared transactional database (PostgreSQL / Firestore) and add a Redis Pub/Sub adapter so rooms can distribute across multiple Node workers cleanly.

---

## Troubleshooting

- **WebSocket connection fails behind reverse proxy**: Ensure proxy forwards `Upgrade` and `Connection: upgrade` headers for `/ws` over `wss://`.
- **Admin Console shows 503 (`ADMIN_DISABLED`) in production**: Set `ADMIN_SECRET` in your host environment and restart the server.
- **Custom challenge matches missing from Ranked Leaderboards**: Working as designed—custom presets and special party modes are marked `isRanked: false` so Classic Panic leaderboards remain fair.
- **Before going live**: Update `<loc>` entries in `public/sitemap.xml` with your real `APP_URL`, update `[Owner Input Required]` notices in Privacy/Terms/Support modals, and verify `GET /api/health` returns `ok: true`.

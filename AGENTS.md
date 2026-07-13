# ima2-gen — AI Context

## What This Project Does
Local image generation studio (v2.0.1) — CLI + 웹 UI
- GPT OAuth, API Key, Grok, Gemini API, Antigravity CLI 다중 provider 지원
- 텍스트→이미지, 이미지→이미지(편집), 비디오 생성
- SSE 멀티플렉싱: 단일 `GET /api/events` SSE 채널 + async POST (202) 아키텍처
- 병렬 생성 (최대 12건, 브라우저 연결 포화 없음)

## Tech Stack
- Runtime: Node.js >=20 (ES Module)
- Server: Express 5
- API Client: OpenAI SDK v5
- OAuth: openai-oauth (ChatGPT 세션 프록시)
- Grok: bundled progrok (xAI Images API)
- Gemini: Google Generative Language API / Vertex AI
- Frontend: React + Vite (`ui/src`, built to `ui/dist`)
- SSE: lib/eventBus.ts (ring buffer pub/sub) + routes/events.ts

## Project Structure
```
ima2-gen/
├── bin/                  # CLI entry + subcommands
├── server.ts             # Express bootstrap / static UI serving
├── config.ts             # Runtime config
├── routes/               # API route modules (*.ts source)
│   ├── events.ts         # GET /api/events SSE multiplexing
│   ├── multimode.ts      # Multimode batch (async POST + dual-emit)
│   ├── nodes.ts          # Node mode (async POST + dual-emit)
│   ├── video.ts          # Video generation (async POST + dual-emit)
│   └── ...               # generate, edit, sessions, history, etc.
├── lib/                  # Server helpers (*.ts source)
│   ├── eventBus.ts       # Global pub/sub ring buffer (2000 events)
│   ├── ssePublish.ts     # Cancel-done race guard
│   ├── inflight.ts       # Job lifecycle tracking
│   └── ...               # OAuth, storage, sessions, etc.
├── ui/src/               # React/Vite app source
│   ├── lib/eventChannel.ts  # Singleton EventSource for /api/events
│   ├── lib/sseStreamError.ts # SSE error parser
│   └── store/store*Impl.ts  # Modular Zustand slices
├── ui/dist/              # Built frontend served by server.js
├── site/                 # Astro marketing/docs site (GitHub Pages)
├── integrations/comfyui/ # ComfyUI bridge/custom node
├── structure/            # Current architecture reference docs (00-07)
├── devlog/               # _plan (active), _fin (archived)
├── tests/                # node:test contracts/regressions (968 cases)
└── package.json
```

## Devlog Phase Roadmap
- Current active plans live under `devlog/_plan/`.
- Completed plans live under `devlog/_fin/`.
- Legacy phase docs live under `devlog/_plan/_legacy/`.
- Use `structure/07-devlog-map.md` and `devlog/_plan/README.md` as the current roadmap references.

## Conventions
- ES Module only (import/export)
- File length < 500 lines (split if exceeded)
- Function length < 50 lines
- try/catch mandatory for all async operations
- Config values in config.js or .env, never hardcode

## Test Command
```bash
npm run typecheck          # tsc --noEmit (server + lib)
npm run typecheck:tests    # tsc --noEmit (test files)
npm test                   # node:test (968 cases)
npm run test:inventory     # verify test file registry
cd ui && npm run build     # Vite production build
```

## Heartbeat
- 20분마다 devlog/_plan 점검 및 다음 작업 제안
- 완료된 phase는 _fin/으로 이동 (YYMMDD_ prefix)

## Cursor Cloud specific instructions
Environment is provisioned by an update script that only installs dependencies
(`npm ci` at root + `npm --prefix ui install`). Everything below is durable
run/test guidance that the update script intentionally does NOT do.

- **Build artifacts are gitignored and absent on a fresh checkout.** `ui/dist/`,
  `server.js`, `config.js`, `lib/**/*.js`, `routes/**/*.js`, and `bin/*.js` are all
  emitted by build steps (see `.gitignore`). `npm run dev` builds `ui/dist` for you;
  `npm test` auto-builds server/cli emit when missing. Only `npm start` / `ima2 serve`
  require a manual `npm run build:server` (+ `build:cli`).
- **Run the app (dev):** `npm run dev` builds the UI (with dev flags) then runs `tsx watch server.ts`
  — no server compile needed. Alternatively: `npm run ui:build` → `npm run dev:server`.
  Listens on `http://127.0.0.1:3333`; resolved URL in `~/.ima2/server.json`. UI is served from
  `ui/dist/`, so the UI build step is required.
- **`npm start` / `ima2 serve` run the COMPILED `server.js`** and need
  `npm run build:server` (+ `npm run build:cli` for the CLI).
- **No secrets are needed to boot.** With zero credentials the server starts,
  initializes SQLite under `~/.ima2/`, serves the UI, and session/graph CRUD works.
  The GPT OAuth proxy self-skips (no Codex auth file) and the Grok proxy warns but
  does not block. Actual image/video generation needs a provider credential
  (Codex/ChatGPT OAuth, `ima2 grok login`, or `OPENAI_API_KEY` / `XAI_API_KEY` /
  `GEMINI_API_KEY`); without one, `POST /api/generate` returns a provider-auth error
  (e.g. `503 OAUTH_UNAVAILABLE`) — the pipeline is fine, it just lacks a key.
- **The session picker (create/switch/rename sessions) only renders in "Node" mode**
  (`ui/src/components/Sidebar.tsx`); it is not shown in Classic/Agent modes.
- **`npm test` auto-builds emitted JS when missing:** `scripts/run-tests.mjs` runs
  `build:server` / `build:cli` if `server.js` or `bin/ima2.js` are absent (gitignored
  emit). CI still builds explicitly before tests.
- `~/.ima2/` (config, `sessions.db`, generated images) is the app's data dir and is
  gitignored; delete it to reset local state.

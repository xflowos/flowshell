# DEVSTACK.md — FlowRunner

The what, the why, and — most importantly — the **operating environments** FlowRunner is designed to run inside. Read this before adding a dependency or a build target.

---

## 1. Stack Snapshot

| Layer          | Choice                       | Version  | Why                                                   |
| -------------- | ---------------------------- | -------- | ----------------------------------------------------- |
| Language       | TypeScript                   | 5.x      | Type safety across parser + surfaces + specs          |
| UI framework   | React                        | 18       | Concurrent rendering, `useLayoutEffect` for morphs    |
| Bundler / dev  | Vite                         | 5        | Instant HMR, ESBuild pipeline, no webpack tax         |
| Styling        | Tailwind CSS                 | 3        | Semantic tokens in `index.css`, no CSS-in-JS runtime  |
| Component base | shadcn/ui + Radix primitives | current  | Accessible, unstyled, we own the CSS                  |
| Animation      | Framer Motion                | 11       | `layout` prop is the morph engine                     |
| Icons          | Lucide React                 | current  | Consistent stroke, tree-shakeable                     |
| State          | React `useState` + refs      | —        | No Redux/Zustand — stack is tiny, local               |
| Data fetching  | TanStack Query               | 5        | For future AI Gateway / hosted metadata               |
| Routing        | React Router                 | 6        | Single route today, future `/thread/:id` etc.         |
| Tests          | Vitest + jsdom               | current  | Colocated `*.test.ts`, matches Vite pipeline          |
| Lint           | ESLint (flat config)         | 9        | `eslint.config.js`                                    |
| Package mgr    | bun (dev) / npm (compat)     | latest   | `bun install` locally, `npm i` for CI portability     |

**Not used, on purpose:** Next.js, Redux, Emotion/styled-components, Material UI, Chakra, Zustand, Recoil, Jotai, tRPC, Prisma. Every one of them was considered and rejected as chrome we don't need.

## 2. Design-System Tokens

All colors, radii, shadows are declared as HSL CSS variables in `src/index.css` and mirrored into `tailwind.config.ts` under `theme.extend.colors`. Components consume them via `bg-background`, `text-foreground`, `border-border`, etc.

**Never write hardcoded colors** (`text-white`, `bg-[#111]`) in component code. This is enforced by review, not tooling — yet.

## 3. Operating Environments

FlowRunner is architected to run in **four** environments. Feature availability degrades gracefully.

### 3.1 Web (browser SPA) — *shipped today*

- Deployed as a static Vite build (`npm run build` → `dist/`).
- 100% client-side. No server, no cookies, no auth.
- `ShellSurface` and `FilesSurface` are **simulated** — commands are matched by a small dispatcher; the FS is an in-memory object.
- `EditorSurface` persists to `localStorage` under key `flow.editor:<filename>`.
- `HostedSurface` is a plain `<iframe>` scoped to whitelisted hosts (`duckduckgo`, `wikipedia`).
- Runs on any modern evergreen browser. No IE, no Safari <15.

### 3.2 Desktop (Tauri) — *planned*

- Same React bundle wrapped in **Tauri v2** (Rust host).
- `ShellSurface` gains a real PTY via `tauri-plugin-shell` — bounded by an allowlist in `tauri.conf.json`.
- `FilesSurface` reads the real filesystem via `@tauri-apps/plugin-fs`.
- `EditorSurface` writes to `~/.flow/buffers/`.
- Global hotkey (`Cmd+Space` or configurable) toggles the window via `tauri-plugin-global-shortcut`.
- Ships per-OS: `.dmg` (macOS), `.msi` (Windows), `.AppImage` / `.deb` (Linux).

### 3.3 Local dev sandbox — *shipped today*

- `install.sh` in the repo root bootstraps a local dev deployment.
- Detects `bun` → `npm` → fails.
- Installs deps, runs `vite dev` on port 8080.
- Useful for hacking on parser / surfaces without touching the desktop shell.

### 3.4 Server-side (SSR / Node) — *not supported*

- Explicitly out of scope. The window model assumes a live DOM and keyboard focus.
- If SSR is ever needed (SEO for a landing page), it'll be a **separate app** in a `www/` directory. FlowRunner core stays CSR.

## 4. Environment Capability Matrix

| Capability            | Web    | Desktop | Notes                                    |
| --------------------- | ------ | ------- | ---------------------------------------- |
| Morph window          | ✅     | ✅      | Identical UI code                        |
| AskSurface (AI)       | ✅     | ✅      | Via Lovable AI Gateway (edge fn)         |
| ShellSurface — fake   | ✅     | ✅      | Fallback                                 |
| ShellSurface — real   | ❌     | ✅      | Tauri PTY, allowlisted binaries          |
| FilesSurface — mock   | ✅     | ✅      | Fallback                                 |
| FilesSurface — real   | ❌     | ✅      | Tauri FS plugin                          |
| EditorSurface         | ✅ (LS) | ✅ (FS) | Same UI, different persistence adapter  |
| HostedSurface         | ✅     | ✅      | Iframe / webview                         |
| Global hotkey         | ❌     | ✅      | Tauri global shortcut plugin             |
| Raycast script import | ❌     | ✅      | Requires real `exec()`                   |

## 5. Build Pipeline

```
bun install                  # deps
bun run dev                  # vite on :8080, HMR
bun run build                # dist/ (static, ~180kb gz)
bun run test                 # vitest run
bun run lint                 # eslint
```

`predev` / `prebuild` regenerate `public/sitemap.xml` via `scripts/generate-sitemap.ts`.

## 6. Directory Convention

- `src/lib/` — pure functions. No React, no DOM.
- `src/components/prompt/` — chrome (window, input, hint, breadcrumb).
- `src/components/surfaces/` — one file per surface kind.
- `src/specs/` — authored `Cmd` specs (typed data, no logic).
- `src/pages/` — route roots. Thin — mount a component and paint the background.

Anything with side effects (fetch, localStorage, timers) lives inside a component or a dedicated adapter — **never** in `src/lib/`.

## 7. Methodology

- **Pure parser, thin UI.** `parse()` is the only source of truth for intent. UI never re-derives it.
- **Surfaces are dumb.** They receive `{ intent }` and render. No global state, no cross-surface bus.
- **The chrome owns the keyboard.** `MorphWindow` is the sole `keydown` handler for global keys (`Esc`, `Cmd+[`, `Cmd+Shift+K`). Surfaces handle only surface-local keys.
- **No premature abstraction.** We have 6 surfaces; a plugin loader would be premature. When there are 15, revisit.
- **Ship small.** Every dep is questioned. `date-fns` was in; `moment` never was.

## 8. Testing Strategy

- Parser: exhaustive unit tests on `parse()` outputs — this is the contract.
- Surfaces: smoke render, keyboard flow via `@testing-library/react`.
- Morph: visual — Playwright screenshot at each surface. (Wired in dev sandbox, not CI yet.)

## 9. Security Posture

- Web build: no secrets in the bundle. `HostedSurface` uses `sandbox="allow-scripts allow-same-origin"` and a hardcoded host allowlist.
- Desktop build: Tauri capability manifest limits FS scope to `~/.flow/**` and shell to a small binary allowlist.
- Script commands (future): run under user's shell — user's responsibility, same as Raycast. FlowRunner surfaces the source path in the statusbar before first execution.

## 10. Known Constraints

- No true PTY in the browser. `ShellSurface` in web mode is a puppet.
- `localStorage` cap is ~5MB per origin — the editor surface warns above 4MB.
- Framer Motion `layout` on a 2-level nested tree costs one paint per frame during morph; keep surface roots to a single element.

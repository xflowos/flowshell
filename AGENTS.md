# AGENTS.md — FlowRunner

> Working name: **FlowRunner**.
> Codename in-tree: `flow`.
> One-liner: *A morphing command window that stacks surfaces instead of opening apps.*

This document is the architectural bible. It supersedes the earlier `Agents.md` walkthrough (kept for historical reference) and covers **vision → parser → surface contract → execution model → extension surface**.

---

## 1. Vision

Traditional launchers (Spotlight, Alfred, Raycast) show a **list of results** and delegate to another app. FlowRunner instead **becomes the result**:

- You type `$ls src` — the window *becomes* a terminal running `ls src`.
- You type `edit notes.md` — the window *becomes* a text editor.
- You type `@host/wiki react` — the window *becomes* an embedded Wikipedia frame, wrapped in our chrome.
- You press `Cmd+[` or `Esc` — the window *pops* back to the previous surface.

Every surface shares the same 28+48+N+22px chrome, so a hosted external URL, a fake tty, a text editor and an AI chat stream all *feel like one app*.

## 2. Core Loop

```
┌──────────────┐   keystroke    ┌─────────────────┐
│   <input>    │ ─────────────► │  parse(query)   │
└──────────────┘                └────────┬────────┘
        ▲                                │  Intent { kind, args, hint }
        │ Esc/Cmd+[                      │
        │ (pop)                          │  while typing → InlineHint
        │                                │  on Enter    → push to stack
┌───────┴────────────┐   render top of   │
│   Surface Stack    │ ◄─────────────────┘
│   [ask, files,     │
│    host, editor…]  │
└────────────────────┘
```

## 3. Parser (`src/lib/intent.ts`)

Pure function `parse(raw: string) → Intent`. No I/O, no state.

| Prefix / verb                 | `IntentKind` | Notes                                                |
| ----------------------------- | ------------ | ---------------------------------------------------- |
| `?<q>`                        | `ask`        | Streamed AI reply                                    |
| `$<cmd>`                      | `shell`      | Open terminal, pre-run `<cmd>`                       |
| `=<expr>`                     | `tool:calc`  | Inline calculator                                    |
| `@host/<id> <q>`              | `host`       | Whitelisted iframe (`duckduckgo`, `wiki`)            |
| `files` / `ls` / `fs`         | `files`      | Mock file browser                                    |
| `term` / `sh` / `terminal`    | `shell`      | Bare terminal                                        |
| `browse` / `web`              | `host`       | Defaults to duckduckgo                               |
| `edit` / `vim` / `nano` / `note` / `editor` | `editor` | Text editor (localStorage-backed)          |
| `calc` / `clock` / `color`    | `tool`       | Tool card                                            |
| bare math (`2+2*3`)           | `tool:calc`  | Auto-detected                                        |
| anything else                 | `ask`        | Default to AI                                        |

Every `Intent` also carries a **1-row `hint`** rendered under the input before commit (`InlineHint`). No layout shift larger than 24px before Enter.

## 4. Surface Contract

Every surface is a React component:

```ts
interface SurfaceProps { intent: Intent }
```

Registered in `src/lib/surfaceRegistry.ts` with a **preferred body height**. The `MorphWindow` clamps and animates that height via Framer Motion `layout`.

Current surfaces:

| Kind     | Component          | Height | State                        |
| -------- | ------------------ | ------ | ---------------------------- |
| `ask`    | `AskSurface`       | 360    | Mocked stream (Gateway TODO) |
| `shell`  | `ShellSurface`     | 340    | Fake exec, real history      |
| `tool`   | `ToolSurface`      | 220    | Calc / clock / color         |
| `host`   | `HostedSurface`    | 480    | Whitelisted iframe           |
| `files`  | `FilesSurface`     | 360    | Mock FS, keyboard nav        |
| `editor` | `EditorSurface`    | 380    | localStorage-persisted       |

## 5. Window Model — Back-Stack

`MorphWindow` owns `stack: Intent[]`.

| Event                      | Action                                         |
| -------------------------- | ---------------------------------------------- |
| `Enter` (non-empty query)  | `parse` → push onto stack, clear input         |
| `Esc` (stack non-empty)    | pop top                                        |
| `Cmd+[` / `Ctrl+[`         | pop top                                        |
| `Cmd+Shift+K`              | clear entire stack                             |
| `Esc` (empty query, empty) | blur input                                     |
| `✕` in titlebar            | pop top                                        |

The titlebar renders a **breadcrumb** (`~/flow › shell › files › edit notes.md`) via `shortLabel(intent)`.

Windows *accumulate* — this was a deliberate design decision (see plan session). New commands don't destroy prior surfaces.

## 6. Execution Model (proposal — not yet built)

FlowRunner currently *simulates* command execution. The next milestone introduces **FlowSpec** — a typed command runtime inspired by the earlier `src/lib/spec.ts` proto shape.

```
                          ┌───────────────────────┐
   parse()  ─►  Intent ─► │   FlowRunner (core)   │ ─► Surface renderer
                          │                       │
                          │  - resolves Cmd spec  │
                          │  - validates Val/Opt  │
                          │  - dispatches to      │
                          │    executor by kind:  │
                          │       js  (in-page)   │
                          │       wasm (sandbox)  │
                          │       ext (host RPC)  │
                          │       host (iframe)   │
                          └───────────────────────┘
```

Three execution tiers:

1. **JS-in-page** — pure functions (`calc`, `clock`, `color`). Zero permissions.
2. **WASM sandbox** — user scripts compiled to WASI-preview2. Read-only FS shim, no net unless granted.
3. **Host RPC** — desktop build only. A local companion binary (`flowd`) exposes real `exec()`, real FS. Web build stubs this to the mock surfaces.

## 7. Scripting & Raycast Compatibility

### Research summary

Raycast has **two** extension surfaces:

1. **Script Commands** — a single script file with a metadata comment header:
   ```bash
   #!/usr/bin/env bash
   # @raycast.schemaVersion 1
   # @raycast.title My Command
   # @raycast.mode compact
   # @raycast.packageName Utils
   ```
   Supported runtimes: `bash`, `zsh`, `applescript`, `swift`, `python3`, `node`, `php`, `ruby`, `perl`. It's essentially a shebang + comment-metadata convention. No SDK required.

2. **Extensions** — full TypeScript/React apps built against `@raycast/api`. Ship via Raycast Store. Requires their runtime, their List/Detail/Form components, their preferences system, macOS-only.

### Recommendation for FlowRunner

**Adopt a compatible subset of Script Commands. Do *not* adopt Extensions.**

Reasons:
- Script Commands are just conventions — trivial to parse and dispatch.
- Extensions are locked to Raycast's React runtime, their component library, macOS, and their signing pipeline. Adopting them would inherit ~120k LOC of API surface for zero user benefit outside Raycast's ecosystem.
- AppleScript (`osascript`) is macOS-only and largely legacy. Support it *only* on the macOS host build, behind capability detection. Pkl (Apple's config language) is not a scripting language, ignore it.

Concrete plan:
- Parse `# @raycast.*` metadata headers as **first-class FlowSpec input** — a Raycast Script Command becomes a FlowRunner `Cmd` with zero rewriting.
- Map `@raycast.mode` (`compact` / `fullOutput` / `inline` / `silent`) onto FlowRunner surfaces (`tool` / `shell` / `tool` / `idle`).
- Ship a `flow import <path>` verb that scans a Raycast script directory and registers each script.
- Do **not** ship `@raycast/api` shims. If a user needs List/Detail, they write a FlowRunner surface — 30 lines of React.

## 8. Extension Surface (FlowRunner-native)

Two ways to extend, in order of complexity:

1. **Script command** — drop a shebang'd script in `~/.flow/scripts/`, with optional `# @flow.title` / `# @flow.mode` headers (Raycast headers also accepted). Web build ignores this dir; desktop build watches it.
2. **Surface plugin** — a React component matching `SurfaceProps`, registered in `surfaceRegistry.ts`. Full access to the chrome, full styling freedom.

A future third tier — WASM plugins — is under consideration but out of scope for v1.

## 9. Directory Map

```
src/
├── lib/
│   ├── intent.ts            # parse() — single source of truth
│   ├── surfaceRegistry.ts   # kind → component + height
│   ├── spec.ts              # FlowSpec / Cmd proto mirror (future runtime)
│   ├── specRegistry.ts      # in-memory Cmd catalog
│   └── commands.ts          # legacy fuzzy matcher (kept for suggestions)
├── components/
│   ├── prompt/
│   │   ├── MorphWindow.tsx  # chrome + stack + keyboard
│   │   └── InlineHint.tsx   # 1-row pre-commit hint
│   └── surfaces/
│       ├── AskSurface.tsx
│       ├── ShellSurface.tsx
│       ├── ToolSurface.tsx
│       ├── HostedSurface.tsx
│       ├── FilesSurface.tsx
│       └── EditorSurface.tsx
├── specs/                   # authored Cmd specs (calc, clock, clipboard)
└── pages/Index.tsx          # mounts MorphWindow, paints the glow
```

## 10. Roadmap (short)

- [ ] AI Gateway wiring for `AskSurface` (replace mock stream).
- [ ] `flow import` for Raycast Script Commands.
- [ ] Desktop shell (Tauri) with real `exec()` and real FS for `ShellSurface` / `FilesSurface`.
- [ ] Persist editor buffers to disk (desktop) / IndexedDB (web) instead of `localStorage`.
- [ ] Surface plugin loader with capability manifests.

## 11. Non-Goals

- No plugin marketplace.
- No account system.
- No cloud sync in v1 (buffers are local).
- No mobile layout — this is a keyboard-first surface.

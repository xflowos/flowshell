# FlowRunner

> **The window *is* the prompt.**
> A morphing command surface that stacks tools instead of opening apps.

<p align="center">
  <em>Type <code>?</code> to ask · <code>$</code> to shell · <code>=</code> to calc · <code>@host/</code> to browse · bare verbs to spawn windows</em>
</p>

---

<img src="https://raw.githubusercontent.com/xflowos/flowshell/main/flowrunner.png" width="600">

---

## What it is

FlowRunner is a keyboard-first, Spotlight/Raycast-adjacent command window with one twist: **every command morphs the window into the tool you asked for**, and those morphs stack. `Enter` pushes a surface. `Esc` or `Cmd+[` pops one. There's no separate app — the window *becomes* the terminal, the file browser, the text editor, the embedded browser, the AI chat.

Six surfaces ship today:

| Surface  | Trigger examples                        |
| -------- | --------------------------------------- |
| Ask      | `?why is the sky blue`                  |
| Shell    | `$ls src`, `term`, `sh`                 |
| Tool     | `=2+2*3`, `calc`, `clock`, `color #f80` |
| Files    | `files src`, `ls`, `fs`                 |
| Editor   | `edit notes.md`, `vim`, `nano`, `note`  |
| Host     | `@host/wiki react`, `browse`, `web`     |

## Screenshots

Deep-navy canvas, amber glow, mono type. See `DESIGN.md` for the full system.

## Quick start

```sh
git clone <this repo>
cd flowrunner
./install.sh          # bootstraps deps, starts dev server on :8080
```

`install.sh` prefers `bun`, falls back to `npm`.

## Architecture at a glance

```mermaid
flowchart TD
    User([Keystroke]) --> Input[MorphWindow input]
    Input --> Parse["parse(query) — src/lib/intent.ts"]
    Parse --> Intent{{"Intent { kind, args, hint }"}}
    Intent -->|"typing"| Hint[InlineHint preview]
    Intent -->|"Enter"| Push[Push onto stack]
    Push --> Stack[["Surface Stack (LIFO)"]]
    Stack --> Registry[surfaceRegistry.ts]
    Registry --> Ask[AskSurface]
    Registry --> Shell[ShellSurface]
    Registry --> Tool[ToolSurface]
    Registry --> Files[FilesSurface]
    Registry --> Editor[EditorSurface]
    Registry --> Host[HostedSurface]
    Ask --> Chrome[Shared chrome — titlebar breadcrumb + statusbar]
    Shell --> Chrome
    Tool --> Chrome
    Files --> Chrome
    Editor --> Chrome
    Host --> Chrome
    Chrome --> Screen([Rendered window])
    Screen -.->|"Esc / Cmd+[ pops"| Stack
```

## Code path: a single command

```mermaid
sequenceDiagram
    participant U as User
    participant MW as MorphWindow
    participant P as parse()
    participant SR as surfaceRegistry
    participant S as Surface
    U->>MW: types "$ls src"
    MW->>P: parse("$ls src")
    P-->>MW: Intent{kind:"shell", args:"ls src", hint:"↵ open terminal · run: ls src"}
    MW->>MW: render InlineHint
    U->>MW: presses Enter
    MW->>MW: stack.push(intent), clear input
    MW->>SR: SURFACES["shell"]
    SR-->>MW: {Component: ShellSurface, height: 340}
    MW->>S: <ShellSurface intent={intent} />
    S-->>U: fake tty output, cursor blinks
    U->>MW: presses Cmd+[
    MW->>MW: stack.pop()
    MW-->>U: previous surface (or idle prompt)
```

## Directory map

```
src/
├── lib/
│   ├── intent.ts            # parse() — pure, single source of truth
│   ├── surfaceRegistry.ts   # kind → component + preferred height
│   ├── spec.ts              # FlowSpec / Cmd proto mirror
│   ├── specRegistry.ts      # in-memory Cmd catalog
│   └── commands.ts          # legacy fuzzy matcher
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
└── pages/Index.tsx          # mounts MorphWindow
```

## Keyboard

| Keys                | Action                                  |
| ------------------- | --------------------------------------- |
| any                 | type into prompt                        |
| `Enter`             | commit → push surface onto stack        |
| `Esc`               | pop top surface (or blur if empty)      |
| `Cmd+[` / `Ctrl+[`  | pop top surface                         |
| `Cmd+Shift+K`       | clear entire stack                      |
| `Cmd/Ctrl+S`        | save (inside Editor surface)            |
| `↑` / `↓`           | history (inside Shell surface)          |

## Stack

React 18 · TypeScript 5 · Vite 5 · Tailwind 3 · shadcn/ui · Framer Motion 11 · Lucide.
See `DEVSTACK.md` for the complete rationale and the operating-environment matrix.

## Docs

- **[DESIGN.md](./DESIGN.md)** — colors, type, motion, feeling & energy.
- **[AGENTS.md](./AGENTS.md)** — architecture bible, parser, surfaces, roadmap.
- **[DEVSTACK.md](./DEVSTACK.md)** — stack choices + operating environments (Web / Desktop / Local / SSR).

## Status

Experimental. Web build is shipped; desktop (Tauri) shell is planned. See `AGENTS.md` §10.

## License

MIT.

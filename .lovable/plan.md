
# Morphing Prompt — architecture

The window is not a launcher with panels. The window **is** the prompt, and its geometry is a pure function of the parsed intent. One input bar at rest; on commit, it morphs into the surface that fits the intent — chat stream, tty pane, tool widget, or a hosted external surface wrapped in our chrome.

## Mental model

```text
keystroke ──► parse(query) ──► Intent { kind, payload, hint }
                                   │
                          ┌────────┴────────┐
                          │ while typing    │  → 1-row inline hint, window stays 1 line
                          │ on commit (↵)   │  → window animates to Surface[kind]
                          └─────────────────┘

Surface registry:
  ask     → StreamSurface       (chat-style, AI Elements later)
  shell   → TtySurface          (mono output pane, fake exec for now)
  tool    → ToolSurface         (calc/clock/color inline card)
  host    → HostedSurface       (iframe/proxy wrapped in our titlebar+statusbar)
  idle    → none                (just the prompt line)
```

The morph itself is the product. Same chrome (titlebar + prompt + statusbar) wraps every surface so a hosted external page *feels* like part of the app.

## Parser

Single pure function: `parse(query) → Intent`.

Prefixes determine kind:
- `?` → `ask`
- `$` → `shell`
- `>` or bare verb matching a registered tool → `tool`
- `@host/<id>` → `host`  (e.g. `@host/duckduckgo cats` opens DDG inside our chrome)
- empty → `idle`

Returns `{ kind, raw, args, hint }` where `hint` is the 1-row preview shown while typing (the only thing that renders before commit).

## Surface contract

Every surface is a React component with the same props:

```ts
interface SurfaceProps {
  intent: Intent;
  onExit: () => void;     // ESC contracts the window back to idle
}
```

Surfaces decide their own height (clamped). The window animates `height` via Framer Motion `layout` so the morph is one fluid transition.

## File plan

New:
- `src/lib/intent.ts` — `parse()`, `Intent` type, prefix table.
- `src/lib/surfaceRegistry.ts` — maps `kind → component + default height`.
- `src/components/prompt/MorphWindow.tsx` — chrome + input + animated surface slot. Replaces the current `RaycastWindow` as the active component.
- `src/components/prompt/InlineHint.tsx` — 1-row hint shown under the input while typing.
- `src/components/surfaces/AskSurface.tsx` — streaming-style text pane (mocked stream for now, AI Gateway later).
- `src/components/surfaces/ShellSurface.tsx` — tty-styled output (fake `ls`, `pwd`, `echo`, `date` for the prototype).
- `src/components/surfaces/ToolSurface.tsx` — wraps the existing calc/clock spec output.
- `src/components/surfaces/HostedSurface.tsx` — iframe of a whitelisted URL in our chrome, with a "↗ open externally" affordance.

Edited:
- `src/pages/Index.tsx` — render `MorphWindow` instead of `RaycastWindow`.

Keep (untouched this round):
- `src/lib/commands.ts`, `src/lib/spec.ts`, `src/lib/specRegistry.ts`, `src/specs/*` — tool surface reuses these.
- `src/components/raycast/*` — left in place; we are not deleting the launcher list yet. A later step can fold launcher-mode in as just another surface (`kind: "launch"`).

## Interaction rules

- Idle: window is 48px tall, prompt only.
- Typing: window stays 48px; a single hint row (max 22px) slides in below the input only when `intent.hint` is set. No layout shift larger than that until commit.
- Commit (Enter): window animates `height` to the surface's preferred size (clamped 200–560px). Surface mounts with `fade-in`.
- ESC: if a surface is open, exit back to idle (single line). If empty input and idle, blur. Two-tier ESC matches the morph.
- The mode badge (`ASK`/`SHELL`/`TOOL`/`HOST`/`NORMAL`) already exists; rewire it to read from the parser output.

## Hosted surface (the WM trick)

`HostedSurface` mounts an `<iframe>` of a whitelisted URL inside our `tw-window` chrome. The titlebar shows `flowprompt · host: duckduckgo`. Statusbar still shows our prompt mode. From the user's POV it is one app. Whitelist starts with 2 entries (e.g. DuckDuckGo HTML, a docs site) so we never embed something that will refuse with `X-Frame-Options`.

## Out of scope this step

- Real LLM call for ASK (mocked typing-stream is enough to prove the morph).
- Real shell exec (we are in the browser — keep the fake executor; later a host bridge can run real commands).
- Folding the existing launcher list into a `launch` surface — separate follow-up.
- Per-keystroke layout morph — rejected by the user; we do hint-while-typing, expand-on-commit.

## Done when

- Empty window is a single line at rest.
- Typing `?foo`, `$ls`, `=2+2`, `@host/duckduckgo cats` shows the correct hint row and mode badge before commit.
- Enter morphs the window to the right surface, with one continuous height animation.
- ESC contracts back to the idle line.
- The hosted iframe renders inside our chrome, indistinguishable from a native surface at a glance.

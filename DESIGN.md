# DESIGN.md — FlowRunner

> "The window **is** the prompt."
> Not a launcher. Not a chat box. Not a terminal. All three, morphing under one line of text.

---

## 1. North Star

FlowRunner is a **morphing command surface**. At rest it's a single blinking prompt in the middle of the screen. As you type, the window infers intent and hints inline. On commit it *becomes* the tool you asked for — chat stream, terminal, file browser, text editor, embedded browser — and stacks those surfaces so you can walk back through them like a back-button in a browser.

The morph is the product. Nothing is a "modal on top of the app" — the app is whatever surface is on top of the stack.

## 2. Feeling & Energy

| Word          | What it means for the pixels                                    |
| ------------- | ---------------------------------------------------------------- |
| **Phosphor**  | Warm amber glow on deep navy. CRT-adjacent, not skeuomorphic.    |
| **Quiet**     | No decorative chrome. No gradients-for-gradient's-sake.          |
| **Instant**   | Sub-100ms morphs. Nothing waits on network unless it must.       |
| **Confident** | One font family for UI, one for code. No wobble.                 |
| **Textual**   | Prefer glyphs & mono over icons. Icons only when they clarify.   |
| **Hackable**  | Every surface looks like it could be scripted, because it can.   |

If Raycast is a Swiss watch, FlowRunner is an oscilloscope: honest, humming, greenish-amber, and it shows you the signal.

## 3. Color System

Defined as HSL tokens in `src/index.css`. **Never hardcode colors in components.** Use `hsl(var(--token))` or the tailwind semantic classes.

| Token          | HSL                | Role                                    |
| -------------- | ------------------ | --------------------------------------- |
| `--background` | `230 15% 8%`       | Deep navy-black canvas                  |
| `--foreground` | `40 10% 90%`       | Warm off-white body text                |
| `--primary`    | `36 90% 55%`       | Amber accent — the "glow"               |
| `--accent`     | `36 90% 55%`       | Same amber, semantic alias              |
| `--glow`       | `36 90% 55%`       | Ambient light / focus ring              |
| `--glass`      | `230 12% 12%`      | Panel background (glassmorphic)         |
| `--surface`    | `230 12% 10%`      | Recessed surfaces (input, code blocks)  |
| `--muted`      | `230 8% 55%`       | Secondary text, breadcrumb separators   |
| `--border`     | `230 12% 18%`      | Hairline separators                     |

Rules:
- Amber is a spice, not a sauce. Use it for **focus, state, or emphasis** — never as a fill for large surfaces.
- Every glow uses `box-shadow` with `hsl(var(--glow) / <alpha>)`, never a solid ring.
- Text is warm off-white, **never pure `#fff`**. Pure white breaks the phosphor illusion.

## 4. Typography

| Role                     | Family               | Weight    |
| ------------------------ | -------------------- | --------- |
| Display / prompt / code  | **JetBrains Mono**   | 300–600   |
| Body / prose (rare)      | **Inter**            | 300–700   |

- The prompt is mono. The command bar is mono. The status bar is mono. Prose surfaces (Ask stream) may switch to Inter for readability.
- Line-height is generous (1.5) inside surfaces, tight (1.2) in chrome.
- **Never** serif. Never Poppins. Never a "friendly" script face.

## 5. Motion

- Morphs use **Framer Motion `layout`** on the outer window. Height animates; children fade.
- Duration ~180ms. Easing: `[0.32, 0.72, 0, 1]` (a snappy overshoot-less curve).
- Micro-interactions (hint slide-in, badge color change) < 120ms.
- No bounce. No spring wobble. This is an instrument, not a toy.

## 6. Layout Rules

- The window is horizontally & vertically centered on the viewport at rest.
- Max width: `720px`. On commit it may grow taller but never wider.
- Chrome is fixed: **28px titlebar + 48px prompt + N surface + 22px statusbar**.
- The titlebar shows a **breadcrumb of stacked intents** (`~/flow › shell › files src`). The active mode badge (`ASK` / `SHELL` / `TOOL` / `HOST` / `FILES` / `EDIT` / `NORMAL`) sits at the right.
- Statusbar shows keybindings for the current surface. Always. This app teaches itself.

## 7. Surface Design

Every surface obeys the same contract (`{ intent }` in, JSX out) and shares the chrome. Differences are internal:

| Surface | Vibe                                            |
| ------- | ----------------------------------------------- |
| Ask     | Streaming prose, tight leading, subtle caret.   |
| Shell   | Green-on-black tty. Real cursor. Real history.  |
| Tool    | Big result, small label. Calc / clock / color.  |
| Files   | Two-pane. Left: list. Right: preview.           |
| Editor  | Gutter + textarea. Dirty dot. `⌘S` to save.     |
| Host    | Iframe of a whitelisted URL, our chrome on top. |

## 8. Iconography

- **Lucide** only. Stroke 1.5px. Size 14px inside chrome, 16px inside surfaces.
- Emoji is banned in UI (allowed in user content).

## 9. Accessibility

- All keybindings mirror to visible statusbar hints — no hidden shortcuts.
- Focus ring is amber `--glow` at 40% alpha; visible on every interactive.
- Contrast ratio ≥ 4.5:1 for all text against its surface token.

## 10. What we are *not*

- Not Raycast (no plugin marketplace, no login).
- Not iTerm (no true PTY in the browser build).
- Not VS Code (the editor is deliberately minimal — one buffer, `⌘S`).
- Not Slack (no persistence of chat threads unless you ask for it).

If a feature request would make FlowRunner feel like any of the above, it belongs in a *surface plugin*, not in the core chrome.

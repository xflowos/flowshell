# Agents.md — Codebase Walkthrough & Architecture Guide

## TL;DR

A **Spotlight/Raycast-style command prompt** built as a single-page React app. The entire window *is* the prompt. Type commands, get instant modular responses — calculator, clock, settings, help — all rendered inline beneath the input. Zero-shot calculator eval, fuzzy command matching, keyboard-first navigation.

**Stack**: React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · Lucide Icons

---

## Architecture Overview

```
src/
├── pages/
│   └── Index.tsx              # Entry point — fullscreen centered layout
├── components/
│   └── prompt/
│       ├── CommandBar.tsx      # Core prompt UI + keyboard logic
│       ├── SuggestionList.tsx  # Filtered command suggestions renderer
│       └── ModuleView.tsx      # Inline module views (calc, time, etc.)
├── lib/
│   └── commands.ts            # Command parser + fuzzy matching engine
└── index.css                  # Design system, glassmorphism, glow utilities
```

---

## Stack Breakdown

| Layer          | Technology        | Role                                      |
|----------------|-------------------|--------------------------------------------|
| Framework      | React 18          | Component model, state, refs               |
| Language       | TypeScript        | Type safety across all modules             |
| Bundler        | Vite              | Fast HMR, ESBuild-powered dev server       |
| Styling        | Tailwind CSS      | Utility-first CSS with custom design tokens|
| Animation      | Framer Motion     | Layout animations, enter/exit transitions  |
| Icons          | Lucide React      | Lightweight SVG icon library               |
| Routing        | React Router v6   | SPA routing (single route for now)         |
| Testing        | Vitest            | Unit test runner (configured, minimal)     |

---

## File-by-File Walkthrough

### `src/pages/Index.tsx`

**Purpose**: The root page. Sets up a fullscreen dark canvas with an ambient glow effect and mounts the `CommandBar`.

**Key decisions**:
- `min-h-screen flex items-center justify-center` — prompt is always vertically + horizontally centered
- Ambient glow is a 600px blurred circle at 3% primary opacity — subtle depth without distraction
- Entry animation via Framer Motion (`opacity`, `y`, `scale`)

---

### `src/components/prompt/CommandBar.tsx`

**Purpose**: The heart of the app. A single input field that expands into contextual content.

**State**:
| State           | Type     | Purpose                              |
|-----------------|----------|--------------------------------------|
| `query`         | string   | Current input text                   |
| `selectedIndex` | number   | Active suggestion index (keyboard)   |
| `isFocused`     | boolean  | Controls glow ring visibility        |

**Keyboard handling** (`handleKeyDown`):
| Key    | Action                                          |
|--------|--------------------------------------------------|
| `↑/↓`  | Navigate suggestions (clamped to bounds)         |
| `Tab`  | Autocomplete — fills input with selected command |
| `Esc`  | Clear input, refocus                             |

**Rendering logic**:
```
query empty?  → just the input bar
query filled? → border-t divider + either:
                  ├── ModuleView (if command matches a module)
                  └── SuggestionList (fuzzy matches or fallback)
```

**Design details**:
- `.glass-strong` — 85% opacity glass with 40px blur
- `.glow-ring` — amber ring + soft box-shadow on focus
- `AnimatePresence` wraps the expandable area for smooth enter/exit

---

### `src/lib/commands.ts`

**Purpose**: Pure-function command parser. No side effects, no state — just input → output.

**Exports**:
- `Suggestion` interface — `{ label, description?, icon, fill? }`
- `parseCommand(query: string): ParsedCommand`

**Parse logic** (priority order):

```
1. Empty input         → {} (no suggestions, no module)
2. "calc " / "= "      → { moduleView: "calc" }
3. "time" / "clock"    → { moduleView: "time" }
4. "settings" / "prefs" → { moduleView: "settings" }
5. "help" / "?"        → { moduleView: "help" }
6. Fuzzy match          → { suggestions: [...matched] }
7. No match (fallback)  → Search + Ask AI suggestions
```

**Fuzzy matching**: Simple `includes()` on both `label` and `description` fields. Not Levenshtein — fast and sufficient for a small command set.

**Extensibility**: Adding a new command = one object in `allCommands[]` + one condition in `parseCommand()` + one view in `ModuleView.tsx`.

---

### `src/components/prompt/ModuleView.tsx`

**Purpose**: Renders inline "app" views based on the matched module.

**Modules**:

#### `CalcView` — Zero-shot Calculator
```
Input:  "calc 2+2" or "= 100/3"
Strip:  regex removes "calc" or "=" prefix
Sanitize: strips non-math characters [^0-9+\-*/().%\s]
Eval:   Function(`"use strict"; return (${sanitized})`)()
Output: rendered as large mono text with glow
```

**Why `Function()` instead of `eval()`?**
- Strict mode enforced
- No access to surrounding scope
- Input sanitized to math-only characters first
- Sufficient for a local utility — not processing untrusted remote input

#### `TimeView` — Clock
- `toLocaleTimeString` with 12h format
- `toLocaleDateString` with full weekday + date
- Static snapshot (no interval — keeps it simple)

#### `SettingsView` — Settings Display
- Hardcoded settings array (Theme, Font Size, Animations)
- Placeholder for future interactive settings

#### `HelpView` — Command Reference
- Lists all available commands with descriptions
- Uses primary-colored `<code>` blocks for command syntax

---

### `src/components/prompt/SuggestionList.tsx`

**Purpose**: Renders a scrollable list of command suggestions with selection state.

**Features**:
- Staggered entry animation (`delay: i * 0.03`)
- Selected item gets `bg-primary/10` + animated indicator dot (`layoutId="selected-indicator"`)
- Click-to-select fills the input via `onSelect` callback
- Max height `72` (18rem) with overflow scroll

---

### `src/index.css` — Design System

**Fonts**:
- Display/code: `JetBrains Mono` (300–600)
- Body: `Inter` (300–700)

**Color palette** (HSL):
| Token              | Value              | Usage                    |
|--------------------|--------------------|--------------------------|
| `--background`     | `230 15% 8%`       | Deep navy-black          |
| `--foreground`     | `40 10% 90%`       | Warm off-white           |
| `--primary`        | `36 90% 55%`       | Amber/gold accent        |
| `--glow`           | `36 90% 55%`       | Glow effects             |
| `--glass`          | `230 12% 12%`      | Glass panel background   |
| `--surface`        | `230 12% 10%`      | Surface elements         |

**Custom utilities**:
| Class          | Effect                                     |
|----------------|--------------------------------------------|
| `.glass`       | 70% glass bg + 24px blur + subtle border   |
| `.glass-strong`| 85% glass bg + 40px blur + stronger border |
| `.glow-sm`     | Soft amber box-shadow                      |
| `.glow-ring`   | 1px amber ring + diffused glow             |
| `.text-glow`   | Amber text with text-shadow                |
| `.text-gradient`| Foreground-to-muted gradient text          |

---

## Data Flow

```
User types → query state updates
                ↓
         parseCommand(query)
                ↓
    ┌───────────────────────┐
    │   ParsedCommand       │
    │   ├── moduleView?     │──→ ModuleView (calc/time/settings/help)
    │   └── suggestions?    │──→ SuggestionList
    └───────────────────────┘
                ↓
    Keyboard events (↑↓ Tab Esc) modify selectedIndex or query
                ↓
    Tab autocomplete → fills query → re-parses → cycle continues
```

---

## Extending the System

### Adding a new command module

1. **Register** in `src/lib/commands.ts`:
   ```ts
   // Add to allCommands[]
   { label: "todo", description: "Task manager", icon: "📋", fill: "todo" }
   
   // Add parse condition
   if (trimmed === "todo" || trimmed === "tasks") {
     return { moduleView: "todo" };
   }
   ```

2. **Build the view** in `src/components/prompt/ModuleView.tsx`:
   ```tsx
   {module === "todo" && <TodoView />}
   ```

3. **Done.** No routing changes, no layout changes, no config.

### Future module ideas
- `clip` — clipboard history viewer
- `color #hex` — color preview + conversion
- `convert 5kg to lbs` — unit converter
- `note <text>` — quick notes (localStorage)
- `ai <prompt>` — LLM integration (requires backend)

---

## Design Philosophy

1. **The window IS the prompt** — no chrome, no sidebar, no navbar
2. **Keyboard-first** — mouse works, but keys are primary
3. **Zero-latency feel** — local parsing, no network calls, instant feedback
4. **Modular by default** — each command is a self-contained view
5. **Dark + warm** — navy background, amber accents, glassmorphic depth

---

*Generated for the Prompt Agent project. Last updated: 2026-02-23.*

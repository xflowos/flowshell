import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CornerDownLeft } from "lucide-react";
import { parse, modeBadge, HOSTS, type Intent } from "@/lib/intent";
import { SURFACES } from "@/lib/surfaceRegistry";
import { InlineHint } from "./InlineHint";

/**
 * MorphWindow — the window IS the prompt.
 *
 *   idle:        ┌─ titlebar ─┐
 *                │   prompt   │     (1 line)
 *                └─ status  ──┘
 *
 *   typing:      same height + 1-row inline hint slide-down
 *
 *   committed:   window animates to surface height
 *                surface mounts inside the same chrome
 */

const TITLEBAR = 28;
const PROMPT = 48;
const HINT = 24;
const STATUSBAR = 22;

export function MorphWindow() {
  const [query, setQuery] = useState("");
  const [committed, setCommitted] = useState<Intent | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const intent = useMemo(() => parse(query), [query]);
  const active = committed ?? null;
  const surface = active && active.kind !== "idle" ? SURFACES[active.kind] : null;

  // baseline (no surface) height = chrome + prompt + (hint?)
  const idleHeight = TITLEBAR + PROMPT + STATUSBAR + (intent.hint && !active ? HINT : 0);
  const totalHeight = surface ? TITLEBAR + PROMPT + STATUSBAR + surface.height : idleHeight;

  useEffect(() => { inputRef.current?.focus(); }, []);

  function commit() {
    if (intent.kind === "idle") return;
    setCommitted(intent);
  }

  function exit() {
    if (active) { setCommitted(null); return; }
    if (query) { setQuery(""); return; }
    inputRef.current?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { e.preventDefault(); exit(); }
  }

  // re-parse the live `query` for the badge; once committed, lock to that intent's kind
  const displayKind = active?.kind ?? intent.kind;
  const titleSuffix =
    active?.kind === "host" && active.hostId ? ` · host: ${HOSTS[active.hostId].label}` :
    active?.kind === "ask" ? " · ask" :
    active?.kind === "shell" ? " · shell" :
    active?.kind === "tool" && active.tool ? ` · ${active.tool}` :
    "";

  return (
    <motion.div
      layout
      animate={{ height: totalHeight }}
      transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.7 }}
      className="tw-window tw-window-focused w-full max-w-[760px] overflow-hidden flex flex-col"
    >
      {/* titlebar */}
      <div className="tw-titlebar shrink-0">
        <span className="tw-titlebar-dot" />
        <span className="text-foreground/80">flowprompt</span>
        <span className="text-terminal-fg-muted opacity-50">·</span>
        <span>~/flow{titleSuffix}</span>
        <span className="flex-1" />
        <span className="tw-badge">v0.1</span>
      </div>

      {/* prompt input row */}
      <div className="flex items-center gap-2 px-3 shrink-0 border-b border-terminal-border bg-terminal-bg" style={{ height: PROMPT }}>
        <span className="tw-prompt-prefix text-[13px]">~/flow <span className="text-accent">❯</span></span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="type to morph…   ?ask  $shell  =calc  @host/duckduckgo"
          spellCheck={false}
          autoComplete="off"
          className="flex-1 bg-transparent text-[13.5px] font-mono text-foreground placeholder:text-terminal-fg-muted/60 outline-none caret-accent"
        />
        <span className={`tw-badge ${displayKind !== "idle" ? "tw-badge-accent" : ""}`}>
          {modeBadge(displayKind)}
        </span>
      </div>

      {/* hint row (typing) OR surface body (committed) */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {active && surface ? (
            <motion.div
              key={`surface-${active.kind}-${active.raw}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="h-full"
            >
              <surface.Component intent={active} />
            </motion.div>
          ) : intent.hint ? (
            <InlineHint key="hint" hint={intent.hint} />
          ) : null}
        </AnimatePresence>
      </div>

      {/* statusbar */}
      <div className="tw-statusbar shrink-0">
        <span className="tw-statusbar-mode">{modeBadge(displayKind)}</span>
        <span className="px-3 truncate">
          {active ? `surface: ${active.kind}${titleSuffix.replace(/^ · /, " ")}` : intent.hint ?? "ready"}
        </span>
        <span className="flex-1" />
        {active ? (
          <button onClick={exit} className="flex items-center gap-1.5 px-3 h-full hover:text-foreground transition-colors">
            <span className="kbd">esc</span>
            <span>collapse</span>
          </button>
        ) : (
          <button onClick={commit} className="flex items-center gap-1.5 px-3 h-full hover:text-foreground transition-colors disabled:opacity-40" disabled={intent.kind === "idle"}>
            <span className="kbd"><CornerDownLeft className="w-2.5 h-2.5" /></span>
            <span>commit</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}

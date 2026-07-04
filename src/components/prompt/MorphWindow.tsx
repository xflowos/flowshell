import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CornerDownLeft, X, ChevronLeft } from "lucide-react";
import { parse, modeBadge, shortLabel, type Intent } from "@/lib/intent";
import { SURFACES } from "@/lib/surfaceRegistry";
import { InlineHint } from "./InlineHint";

/**
 * MorphWindow — the window IS the prompt, with a back-stack of surfaces.
 *
 *   idle:        1-line prompt only.
 *   typing:      +1 hint row.
 *   commit:      push intent onto stack, render top surface.
 *   cmd+[ / esc: pop.
 *
 * Windows accumulate: `$ls` then `files` then `@host/duckduckgo cats` leaves
 * a stack of three. Titlebar shows the breadcrumb; ✕ closes current; Cmd+[
 * pops one; Esc pops one; Esc on empty stack clears the query then blurs.
 */

const TITLEBAR = 28;
const PROMPT = 48;
const HINT = 24;
const STATUSBAR = 22;

export function MorphWindow() {
  const [query, setQuery] = useState("");
  const [stack, setStack] = useState<Intent[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const intent = useMemo(() => parse(query), [query]);
  const top = stack[stack.length - 1] ?? null;
  const surface = top && top.kind !== "idle" ? SURFACES[top.kind] : null;

  const idleHeight = TITLEBAR + PROMPT + STATUSBAR + (intent.hint && !top ? HINT : 0);
  const totalHeight = surface ? TITLEBAR + PROMPT + STATUSBAR + surface.height : idleHeight;

  useEffect(() => { inputRef.current?.focus(); }, []);

  function commit() {
    if (intent.kind === "idle") return;
    setStack((s) => [...s, intent]);
    setQuery("");
  }

  function pop() {
    setStack((s) => s.slice(0, -1));
    // return focus to the prompt after collapsing
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function clearAll() {
    setStack([]);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  // window-level shortcuts: Cmd/Ctrl+[ pops; Cmd/Ctrl+Shift+K clears
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === "[") { e.preventDefault(); if (stack.length) pop(); }
      else if (mod && e.shiftKey && (e.key === "K" || e.key === "k")) { e.preventDefault(); clearAll(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stack.length]);

  function onPromptKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") {
      e.preventDefault();
      if (stack.length) pop();
      else if (query) setQuery("");
      else inputRef.current?.blur();
    }
  }

  const displayKind = top?.kind ?? intent.kind;
  const crumbs = stack.map(shortLabel).filter(Boolean);

  return (
    <motion.div
      layout
      animate={{ height: totalHeight }}
      transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.7 }}
      className="tw-window tw-window-focused w-full max-w-[760px] overflow-hidden flex flex-col"
    >
      {/* titlebar — breadcrumb + close */}
      <div className="tw-titlebar shrink-0">
        <span className="tw-titlebar-dot" />
        <span className="text-foreground/80">flowprompt</span>
        <span className="text-terminal-fg-muted opacity-50">·</span>
        <span className="truncate">
          ~/flow
          {crumbs.map((c, i) => (
            <span key={i} className={i === crumbs.length - 1 ? "text-accent" : "text-terminal-fg-muted"}>
              <span className="opacity-40 mx-1">›</span>{c}
            </span>
          ))}
        </span>
        <span className="flex-1" />
        {stack.length > 0 && (
          <>
            <button
              onClick={pop}
              title="Back (⌘[)"
              className="inline-flex items-center gap-1 px-1.5 h-5 text-[10px] text-terminal-fg-muted hover:text-foreground rounded"
            >
              <ChevronLeft className="w-3 h-3" /> back
            </button>
            <button
              onClick={clearAll}
              title="Close all (⌘⇧K)"
              className="inline-flex items-center gap-1 px-1.5 h-5 text-[10px] text-terminal-fg-muted hover:text-destructive rounded"
            >
              <X className="w-3 h-3" />
            </button>
          </>
        )}
        <span className="tw-badge">v0.1</span>
      </div>

      {/* prompt input row */}
      <div className="flex items-center gap-2 px-3 shrink-0 border-b border-terminal-border bg-terminal-bg" style={{ height: PROMPT }}>
        <span className="tw-prompt-prefix text-[13px]">~/flow <span className="text-accent">❯</span></span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onPromptKey}
          placeholder={stack.length ? "stack another window…  files · $ls · @host/duckduckgo" : "type to morph…   ?ask  $shell  files  =calc  @host/duckduckgo"}
          spellCheck={false}
          autoComplete="off"
          className="flex-1 bg-transparent text-[13.5px] font-mono text-foreground placeholder:text-terminal-fg-muted/60 outline-none caret-accent"
        />
        <span className={`tw-badge ${displayKind !== "idle" ? "tw-badge-accent" : ""}`}>
          {modeBadge(displayKind)}
        </span>
      </div>

      {/* body: hint row (typing) OR top-of-stack surface */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {top && surface ? (
            <motion.div
              key={`surface-${stack.length}-${top.kind}-${top.raw}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="h-full"
            >
              <surface.Component intent={top} />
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
          {stack.length
            ? `${stack.length} window${stack.length === 1 ? "" : "s"} · top: ${shortLabel(top!)}`
            : intent.hint ?? "ready"}
        </span>
        <span className="flex-1" />
        {stack.length > 0 ? (
          <button onClick={pop} className="flex items-center gap-1.5 px-3 h-full hover:text-foreground transition-colors">
            <span className="kbd">esc</span>
            <span>back</span>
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

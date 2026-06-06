import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CornerDownLeft, Command, Calculator } from "lucide-react";
import { filterCommands, groupBySection, detectInlineCalc, resolveRecents, type RaycastCommand } from "@/lib/commands";
import { getRecents, recordUse } from "@/lib/recents";
import { CommandRow } from "./CommandRow";
import { DetailPane } from "./DetailPane";
import { ActionMenu } from "./ActionMenu";

/**
 * FlowPrompt window — bubbletea-styled.
 * Single prompt that fronts FlowShell / launcher / AI. Layout still split:
 *   ┌─ titlebar ────────────────────────────┐
 *   │ ● flowprompt                          │
 *   ├─ prompt input ────────────────────────┤
 *   │ ~/flow ❯ <query>                      │
 *   ├─ list ──────────┬─ detail ────────────┤
 *   │ ▍ recent        │  cmd inspect …      │
 *   │ > calc          │                     │
 *   ├─ statusbar ─────┴─────────────────────┤
 *   │ NORMAL  3 results            ↵ open   │
 *   └───────────────────────────────────────┘
 */
export function RaycastWindow() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecents().map(r => r.id));
  const [focused, setFocused] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const calcResult = useMemo(() => detectInlineCalc(query), [query]);

  const results = useMemo<RaycastCommand[]>(() => {
    const base = filterCommands(query);
    let withRecents = base;
    if (!query.trim() && recentIds.length) {
      const recents = resolveRecents(recentIds);
      const recentIdSet = new Set(recents.map(r => r.id));
      const rest = base.filter(c => !recentIdSet.has(c.id));
      withRecents = [...recents, ...rest];
    }
    if (calcResult !== null) {
      const inline: RaycastCommand = {
        id: "inline-calc",
        title: `${query.trim().replace(/^=\s*/, "")} = ${calcResult}`,
        subtitle: "calc · ⌘C to copy",
        section: "Results",
        kind: "command",
        icon: Calculator,
        detail: { type: "markdown", body: `**= ${calcResult}**\n\nExpression: \`${query.trim()}\`` },
      };
      return [inline, ...withRecents];
    }
    return withRecents;
  }, [query, calcResult, recentIds]);

  const flat = results;
  const grouped = useMemo(() => groupBySection(flat), [flat]);
  const selectedIndex = Math.max(0, flat.findIndex(c => c.id === selectedId));
  const selected = flat[selectedIndex] ?? flat[0];

  const runCommand = useCallback((cmd: RaycastCommand | undefined) => {
    if (!cmd) return;
    if (cmd.id !== "inline-calc") {
      const updated = recordUse(cmd.id);
      setRecentIds(updated.map(r => r.id));
    }
    console.log("[run]", cmd.id);
  }, []);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    if (flat.length && !flat.some(c => c.id === selectedId)) {
      setSelectedId(flat[0].id);
    }
  }, [flat, selectedId]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmd-id="${selected?.id}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected?.id]);

  const move = useCallback((delta: number) => {
    if (!flat.length) return;
    const next = (selectedIndex + delta + flat.length) % flat.length;
    setSelectedId(flat[next].id);
  }, [flat, selectedIndex]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (menuOpen) return;
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); runCommand(selected); }
    else if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setMenuOpen(v => !v); }
    else if (e.key === "Escape") { if (query) setQuery(""); }
  }, [move, selected, menuOpen, query, runCommand]);

  // detect prompt mode from query prefix
  const mode = query.startsWith("?") ? "ASK" : query.startsWith("$") ? "SHELL" : query.startsWith("=") ? "CALC" : "NORMAL";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 0.9, 0.32, 1] }}
      className={`tw-window ${focused ? "tw-window-focused" : ""} w-full max-w-[780px] overflow-hidden relative flex flex-col`}
      style={{ height: 520 }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {/* Titlebar */}
      <div className="tw-titlebar">
        <span className="tw-titlebar-dot" />
        <span className="text-foreground/80">flowprompt</span>
        <span className="text-terminal-fg-muted opacity-50">·</span>
        <span>~/flow</span>
        <span className="flex-1" />
        <span className="tw-badge">v0.1</span>
      </div>

      {/* Prompt input row */}
      <div className="flex items-center gap-2 px-3 h-12 border-b border-terminal-border bg-terminal-bg">
        <span className="tw-prompt-prefix text-[13px]">~/flow <span className="text-accent">❯</span></span>
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="run a command, ask, or pipe…   (?ask  $shell  =calc)"
          spellCheck={false}
          autoComplete="off"
          className="flex-1 bg-transparent text-[13.5px] font-mono text-foreground placeholder:text-terminal-fg-muted/60 outline-none caret-accent"
        />
        <span className="tw-badge tw-badge-accent">{mode}</span>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* List */}
        <div ref={listRef} className="w-[54%] overflow-y-auto py-1 scrollbar-none border-r border-terminal-border">
          {grouped.length === 0 && (
            <div className="px-4 py-10 text-center text-xs text-terminal-fg-muted font-mono">
              no results · esc to clear
            </div>
          )}
          {grouped.map(({ section, items }) => (
            <div key={section} className="mb-1">
              <div className="px-3 pt-2 pb-1 tw-section-label">{section}</div>
              {items.map(cmd => (
                <CommandRow
                  key={`${section}-${cmd.id}`}
                  cmd={cmd}
                  selected={cmd.id === selected?.id}
                  onHover={() => setSelectedId(cmd.id)}
                  onClick={() => runCommand(cmd)}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Detail */}
        <div className="w-[46%] overflow-y-auto scrollbar-none bg-terminal-bg">
          <AnimatePresence mode="wait">
            {selected && <DetailPane key={selected.id} cmd={selected} />}
          </AnimatePresence>
        </div>
      </div>

      {/* Statusbar */}
      <div className="tw-statusbar">
        <span className="tw-statusbar-mode">{mode}</span>
        <span className="px-3">{flat.length} result{flat.length === 1 ? "" : "s"}</span>
        {selected && (
          <>
            <span className="opacity-40">·</span>
            <span className="px-3 truncate">{selected.title}</span>
          </>
        )}
        <span className="flex-1" />
        <button
          onClick={() => runCommand(selected)}
          className="flex items-center gap-1.5 px-3 h-full hover:text-foreground transition-colors"
        >
          <span className="kbd"><CornerDownLeft className="w-2.5 h-2.5" /></span>
          <span>open</span>
        </button>
        <span className="opacity-40">·</span>
        <button
          onClick={() => setMenuOpen(v => !v)}
          className="flex items-center gap-1.5 px-3 h-full hover:text-foreground transition-colors"
        >
          <span className="kbd"><Command className="w-2.5 h-2.5" /></span>
          <span className="kbd">K</span>
          <span>actions</span>
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && selected && (
          <ActionMenu cmd={selected} onClose={() => setMenuOpen(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

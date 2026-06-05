import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, CornerDownLeft, Command, Calculator } from "lucide-react";
import { filterCommands, groupBySection, detectInlineCalc, resolveRecents, type RaycastCommand } from "@/lib/commands";
import { getRecents, recordUse } from "@/lib/recents";
import { CommandRow } from "./CommandRow";
import { DetailPane } from "./DetailPane";
import { ActionMenu } from "./ActionMenu";

export function RaycastWindow() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecents().map(r => r.id));
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const calcResult = useMemo(() => detectInlineCalc(query), [query]);

  const results = useMemo<RaycastCommand[]>(() => {
    const base = filterCommands(query);

    // Inject Recents at top only when there's no search query
    let withRecents = base;
    if (!query.trim() && recentIds.length) {
      const recents = resolveRecents(recentIds);
      const recentIdSet = new Set(recents.map(r => r.id));
      // dedupe: remove originals that are already shown as Recent
      const rest = base.filter(c => !recentIdSet.has(c.id));
      withRecents = [...recents, ...rest];
    }

    if (calcResult !== null) {
      const inline: RaycastCommand = {
        id: "inline-calc",
        title: `${query.trim().replace(/^=\s*/, "")} = ${calcResult}`,
        subtitle: "Calculator result · ⌘C to copy",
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
    // don't pollute recents with synthesized inline results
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


  // scroll selected into view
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
    else if (e.key === "Enter") {
      e.preventDefault();
      // mock action
      if (selected) console.log("[run]", selected.id);
    }
    else if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      setMenuOpen(v => !v);
    }
    else if (e.key === "Escape") {
      if (query) setQuery("");
    }
  }, [move, selected, menuOpen, query]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 0.9, 0.32, 1] }}
      className="raycast-window w-full max-w-[760px] rounded-2xl overflow-hidden relative"
      style={{ height: 500 }}
    >
      {/* Input header */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-divider">
        <Search className="w-[18px] h-[18px] text-muted-foreground" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search for apps and commands…"
          spellCheck={false}
          autoComplete="off"
          className="flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground/70 outline-none"
        />
        <div className="text-xs text-muted-foreground font-medium">
          {flat.length > 0 && <span>{flat.length}</span>}
        </div>
      </div>

      {/* Body: list + detail */}
      <div className="flex" style={{ height: 500 - 56 - 40 }}>
        {/* List */}
        <div
          ref={listRef}
          className="w-[58%] overflow-y-auto py-2 scrollbar-none border-r border-divider"
        >
          {grouped.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              No results
            </div>
          )}
          {grouped.map(({ section, items }) => (
            <div key={section} className="mb-1">
              <div className="px-4 pt-2 pb-1 text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground/70">
                {section}
              </div>
              {items.map(cmd => (
                <CommandRow
                  key={cmd.id}
                  cmd={cmd}
                  selected={cmd.id === selected?.id}
                  onHover={() => setSelectedId(cmd.id)}
                  onClick={() => console.log("[run]", cmd.id)}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Detail pane */}
        <div className="w-[42%] overflow-y-auto scrollbar-none">
          <AnimatePresence mode="wait">
            {selected && <DetailPane key={selected.id} cmd={selected} />}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="h-10 border-t border-divider flex items-center px-3 gap-2 bg-window/60">
        {selected && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <selected.icon className="w-3.5 h-3.5" />
            <span className="font-medium text-foreground/90">{selected.title}</span>
          </div>
        )}
        <div className="flex-1" />
        <button
          onClick={() => console.log("[run]", selected?.id)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2 h-7 rounded-md hover:bg-accent transition-colors"
        >
          <span>Open</span>
          <span className="kbd"><CornerDownLeft className="w-2.5 h-2.5" /></span>
        </button>
        <div className="w-px h-4 bg-divider mx-1" />
        <button
          onClick={() => setMenuOpen(v => !v)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2 h-7 rounded-md hover:bg-accent transition-colors"
        >
          <span>Actions</span>
          <span className="kbd"><Command className="w-2.5 h-2.5" /></span>
          <span className="kbd">K</span>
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

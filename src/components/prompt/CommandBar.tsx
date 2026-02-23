import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ArrowRight, Command } from "lucide-react";
import { ModuleView } from "./ModuleView";
import { SuggestionList } from "./SuggestionList";
import { parseCommand } from "@/lib/commands";

export function CommandBar() {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = parseCommand(query);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, (parsed.suggestions?.length ?? 1) - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Escape") {
        setQuery("");
        inputRef.current?.focus();
      } else if (e.key === "Tab" && parsed.suggestions?.length) {
        e.preventDefault();
        const selected = parsed.suggestions[selectedIndex];
        if (selected) setQuery(selected.fill ?? selected.label);
      }
    },
    [parsed.suggestions, selectedIndex]
  );

  const hasContent = query.length > 0;

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      {/* Command bar container */}
      <motion.div
        layout
        className={`glass-strong rounded-2xl overflow-hidden transition-shadow duration-300 ${
          isFocused ? "glow-ring" : ""
        }`}
      >
        {/* Input row */}
        <div className="flex items-center gap-3 px-5 py-4">
          <motion.div
            animate={{ opacity: hasContent ? 1 : 0.4 }}
            className="flex-shrink-0"
          >
            <Search className="w-5 h-5 text-glow" />
          </motion.div>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-foreground text-lg font-mono placeholder:text-muted-foreground/50 outline-none"
            spellCheck={false}
            autoComplete="off"
          />

          <AnimatePresence>
            {hasContent && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex-shrink-0"
              >
                <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-mono">
                  <ArrowRight className="w-3 h-3" />
                  <span>enter</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Expandable content area */}
        <AnimatePresence>
          {hasContent && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="border-t border-border/50">
                {parsed.moduleView ? (
                  <ModuleView module={parsed.moduleView} query={query} />
                ) : (
                  <SuggestionList
                    suggestions={parsed.suggestions ?? []}
                    selectedIndex={selectedIndex}
                    onSelect={(s) => setQuery(s.fill ?? s.label)}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Hint bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground/40 font-mono"
      >
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted/50 text-[10px]">↑↓</kbd>
          navigate
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted/50 text-[10px]">tab</kbd>
          complete
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-muted/50 text-[10px]">esc</kbd>
          clear
        </span>
      </motion.div>
    </div>
  );
}

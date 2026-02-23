import { motion } from "framer-motion";
import type { Suggestion } from "@/lib/commands";

interface Props {
  suggestions: Suggestion[];
  selectedIndex: number;
  onSelect: (s: Suggestion) => void;
}

export function SuggestionList({ suggestions, selectedIndex, onSelect }: Props) {
  if (!suggestions.length) return null;

  return (
    <div className="py-2 max-h-72 overflow-y-auto">
      {suggestions.map((s, i) => (
        <motion.button
          key={s.label}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.03 }}
          onClick={() => onSelect(s)}
          className={`w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors ${
            i === selectedIndex
              ? "bg-primary/10 text-foreground"
              : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
          }`}
        >
          <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center text-base">
            {s.icon}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium font-mono truncate">{s.label}</div>
            {s.description && (
              <div className="text-xs text-muted-foreground/70 truncate">{s.description}</div>
            )}
          </div>
          {i === selectedIndex && (
            <motion.div
              layoutId="selected-indicator"
              className="w-1 h-4 rounded-full bg-primary"
            />
          )}
        </motion.button>
      ))}
    </div>
  );
}

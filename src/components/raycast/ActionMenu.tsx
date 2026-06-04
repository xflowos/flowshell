import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CornerDownLeft, Copy, Star, Settings2, Share2, Trash2, Search } from "lucide-react";
import type { RaycastCommand } from "@/lib/commands";

interface Action {
  id: string;
  label: string;
  icon: typeof Copy;
  shortcut?: string[];
}

const ACTIONS: Action[] = [
  { id: "open", label: "Open Command", icon: CornerDownLeft, shortcut: ["↵"] },
  { id: "copy", label: "Copy Name", icon: Copy, shortcut: ["⌘", "C"] },
  { id: "fav", label: "Add to Favorites", icon: Star, shortcut: ["⌘", "F"] },
  { id: "share", label: "Share Command", icon: Share2, shortcut: ["⌘", "⇧", "S"] },
  { id: "configure", label: "Configure Command", icon: Settings2, shortcut: ["⌘", ","] },
  { id: "disable", label: "Disable Command", icon: Trash2, shortcut: ["⌃", "X"] },
];

export function ActionMenu({ cmd, onClose }: { cmd: RaycastCommand; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = ACTIONS.filter(a => a.label.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => setIdx(0), [q]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className="absolute bottom-12 right-3 w-[300px] raycast-window rounded-xl overflow-hidden"
        onKeyDown={e => {
          if (e.key === "ArrowDown") { e.preventDefault(); setIdx(i => Math.min(i + 1, filtered.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
          else if (e.key === "Escape") onClose();
          else if (e.key === "Enter") { console.log("[action]", filtered[idx]?.id, "on", cmd.id); onClose(); }
        }}
      >
        <div className="px-3 py-2 border-b border-divider flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search for actions…"
            className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
        <div className="py-1 max-h-[260px] overflow-y-auto scrollbar-none">
          {filtered.map((a, i) => (
            <button
              key={a.id}
              onMouseMove={() => setIdx(i)}
              onClick={() => { console.log("[action]", a.id, "on", cmd.id); onClose(); }}
              className={`w-full mx-1 px-2 h-8 rounded-md flex items-center gap-2 text-left text-xs transition-colors ${
                i === idx ? "row-selected text-foreground" : "text-foreground/85 hover:bg-row-hover"
              }`}
              style={{ width: "calc(100% - 0.5rem)" }}
            >
              <a.icon className="w-3.5 h-3.5" />
              <span className="flex-1">{a.label}</span>
              <span className="flex items-center gap-0.5">
                {a.shortcut?.map((k, ki) => <span key={ki} className="kbd">{k}</span>)}
              </span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">No actions</div>
          )}
        </div>
      </motion.div>
    </>
  );
}

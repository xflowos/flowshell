import { useEffect, useRef, useState } from "react";
import { Save, FileText } from "lucide-react";
import type { Intent } from "@/lib/intent";

/**
 * EditorSurface — minimal text editor. In-memory only (mock fs), keyed by
 * filename in localStorage so buffers survive reloads. Ctrl/Cmd+S saves.
 */

const LS_PREFIX = "flow.editor:";

export function EditorSurface({ intent }: { intent: Intent }) {
  const filename = (intent.args || "untitled.txt").trim();
  const storageKey = LS_PREFIX + filename;

  const [text, setText] = useState<string>(() => {
    try { return localStorage.getItem(storageKey) ?? ""; } catch { return ""; }
  });
  const [saved, setSaved] = useState<string>(text);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const dirty = text !== saved;

  useEffect(() => { taRef.current?.focus(); }, []);

  function save() {
    try { localStorage.setItem(storageKey, text); setSaved(text); } catch { /* noop */ }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S")) {
      e.preventDefault();
      save();
    }
    e.stopPropagation();
  }

  const lines = text.length ? text.split("\n").length : 1;
  const chars = text.length;

  return (
    <div className="h-full flex flex-col bg-terminal-bg font-mono text-[12px]">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-terminal-border bg-terminal-surface/60 text-[11px] text-terminal-fg-muted">
        <FileText className="w-3 h-3 text-accent/80" />
        <span className="text-terminal-fg/90 truncate">{filename}</span>
        {dirty && <span className="text-accent">●</span>}
        <span className="flex-1" />
        <button
          onClick={save}
          className="inline-flex items-center gap-1 px-1.5 h-5 rounded hover:text-accent"
          title="Save (⌘S)"
        >
          <Save className="w-3 h-3" /> save
        </button>
      </div>
      <div className="flex-1 min-h-0 flex">
        {/* gutter */}
        <div className="px-2 py-2 text-right text-[11px] text-terminal-fg-muted/50 select-none border-r border-terminal-border/60 bg-terminal-bg">
          {Array.from({ length: Math.max(lines, 1) }, (_, i) => (
            <div key={i} className="leading-snug">{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={taRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          placeholder="// start typing…"
          className="flex-1 resize-none bg-terminal-bg outline-none px-3 py-2 text-terminal-fg leading-snug caret-accent placeholder:text-terminal-fg-muted/50"
        />
      </div>
      <div className="px-3 py-1 border-t border-terminal-border/60 text-[10px] text-terminal-fg-muted flex gap-3">
        <span>{lines} ln</span>
        <span>{chars} ch</span>
        <span className="flex-1" />
        <span>{dirty ? "modified" : "saved"} · ⌘S</span>
      </div>
    </div>
  );
}

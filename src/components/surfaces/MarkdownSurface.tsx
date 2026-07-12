import { useEffect, useMemo, useState } from "react";
import { marked } from "marked";
import { FileText, Loader2 } from "lucide-react";
import type { Intent } from "@/lib/intent";

/**
 * MarkdownSurface — a modal-feeling markdown reader. Registered as a
 * fullscreen surface so MorphWindow hides its prompt row and hands the
 * whole body over. Content resolves in this order:
 *   1. intent.args starts with "http" → fetch remote .md
 *   2. intent.args matches a shipped in-repo doc → fetch /<doc>
 *   3. intent.args matches a localStorage editor buffer → load it
 *   4. fallback → welcome doc
 */

const SHIPPED_DOCS: Record<string, string> = {
  "README.md": "/README.md",
  "AGENTS.md": "/AGENTS.md",
  "DESIGN.md": "/DESIGN.md",
  "DEVSTACK.md": "/DEVSTACK.md",
};

const WELCOME = `# FlowRunner · markdown viewer

Type \`md <path>\` or \`view <path>\` to open a doc.

- \`md README.md\` — repo readme
- \`md AGENTS.md\` — architecture
- \`md DESIGN.md\` — design system
- \`md notes.md\` — your editor buffer, if any

Press **Esc** or **⌘[** to close.
`;

marked.setOptions({ gfm: true, breaks: true });

export function MarkdownSurface({ intent }: { intent: Intent }) {
  const target = intent.args.trim();
  const [raw, setRaw] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError(null);
      if (!target) { setRaw(WELCOME); return; }

      // 1. remote
      if (/^https?:\/\//i.test(target)) {
        setLoading(true);
        try {
          const res = await fetch(target);
          if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
          const t = await res.text();
          if (!cancelled) setRaw(t);
        } catch (e) {
          if (!cancelled) setError((e as Error).message);
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      // 2. shipped
      const shipped = SHIPPED_DOCS[target] ?? (target in SHIPPED_DOCS ? SHIPPED_DOCS[target] : null);
      if (shipped) {
        setLoading(true);
        try {
          const res = await fetch(shipped);
          if (res.ok) { const t = await res.text(); if (!cancelled) setRaw(t); return; }
        } catch { /* fallthrough */ }
        finally { if (!cancelled) setLoading(false); }
      }

      // 3. editor buffer
      try {
        const buf = localStorage.getItem("flow.editor:" + target);
        if (buf !== null) { setRaw(buf); return; }
      } catch { /* noop */ }

      // 4. fallback
      setError(`not found: ${target}`);
      setRaw(WELCOME);
    }
    load();
    return () => { cancelled = true; };
  }, [target]);

  const html = useMemo(() => {
    try { return marked.parse(raw) as string; } catch { return "<pre>parse error</pre>"; }
  }, [raw]);

  return (
    <div className="h-full flex flex-col bg-terminal-bg">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-terminal-border bg-terminal-surface/50 text-[11px] text-terminal-fg-muted shrink-0">
        <FileText className="w-3 h-3 text-accent/80" />
        <span className="text-terminal-fg/90 truncate">{target || "welcome"}</span>
        {loading && <Loader2 className="w-3 h-3 animate-spin text-accent/70" />}
        <span className="flex-1" />
        {error && <span className="text-destructive">{error}</span>}
        <span>markdown</span>
      </div>
      <div
        className="flex-1 min-h-0 overflow-y-auto px-6 py-5 md-body"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

import { useMemo, useState } from "react";
import { Folder, FileText, ChevronRight, ArrowLeft } from "lucide-react";
import type { Intent } from "@/lib/intent";

/**
 * FilesSurface — mock read-only file browser. Keyboard nav, click to enter
 * dirs, click ".." to go up. No real FS; a fixed tree stands in until we
 * wire a host bridge.
 */

type Node = { name: string; kind: "dir" | "file"; children?: Node[]; size?: string };

const ROOT: Node = {
  name: "~",
  kind: "dir",
  children: [
    { name: "flow", kind: "dir", children: [
      { name: "src", kind: "dir", children: [
        { name: "main.tsx", kind: "file", size: "1.2 KB" },
        { name: "App.tsx", kind: "file", size: "0.8 KB" },
        { name: "index.css", kind: "file", size: "4.1 KB" },
        { name: "lib", kind: "dir", children: [
          { name: "intent.ts", kind: "file", size: "3.4 KB" },
          { name: "commands.ts", kind: "file", size: "2.9 KB" },
        ]},
      ]},
      { name: "public", kind: "dir", children: [
        { name: "robots.txt", kind: "file", size: "120 B" },
        { name: "sitemap.xml", kind: "file", size: "480 B" },
      ]},
      { name: "package.json", kind: "file", size: "1.8 KB" },
      { name: "Agents.md", kind: "file", size: "6.2 KB" },
      { name: "README.md", kind: "file", size: "2.4 KB" },
    ]},
    { name: "Downloads", kind: "dir", children: [
      { name: "invoice.pdf", kind: "file", size: "88 KB" },
    ]},
    { name: ".config", kind: "dir", children: [] },
  ],
};

function resolvePath(path: string[]): Node | null {
  let n: Node = ROOT;
  for (const seg of path) {
    if (n.kind !== "dir" || !n.children) return null;
    const next = n.children.find((c) => c.name === seg);
    if (!next) return null;
    n = next;
  }
  return n;
}

export function FilesSurface({ intent }: { intent: Intent }) {
  const initialPath = useMemo(() => {
    if (!intent.args) return [] as string[];
    return intent.args.replace(/^~\/?/, "").split("/").filter(Boolean);
  }, [intent.args]);

  const [path, setPath] = useState<string[]>(initialPath);
  const [selected, setSelected] = useState(0);

  const node = resolvePath(path) ?? ROOT;
  const children = node.kind === "dir" ? node.children ?? [] : [];
  const preview = children[selected];

  function enter(child: Node) {
    if (child.kind === "dir") { setPath([...path, child.name]); setSelected(0); }
  }
  function up() {
    if (path.length) { setPath(path.slice(0, -1)); setSelected(0); }
  }

  return (
    <div className="h-full grid grid-cols-[1fr_240px] font-mono text-[12px] bg-terminal-bg">
      {/* list */}
      <div className="overflow-y-auto border-r border-terminal-border">
        <div className="sticky top-0 flex items-center gap-2 px-3 py-1.5 bg-terminal-surface/60 border-b border-terminal-border text-terminal-fg-muted text-[11px]">
          <button
            onClick={up}
            disabled={!path.length}
            className="inline-flex items-center gap-1 hover:text-accent disabled:opacity-30"
          >
            <ArrowLeft className="w-3 h-3" /> up
          </button>
          <span className="opacity-40">·</span>
          <span className="truncate text-terminal-fg/80">~/{path.join("/")}</span>
        </div>
        <ul>
          {path.length > 0 && (
            <li>
              <button
                onClick={up}
                className="w-full flex items-center gap-2 px-3 py-1 text-left text-terminal-fg-muted hover:bg-terminal-surface/40"
              >
                <ChevronRight className="w-3 h-3 rotate-180 opacity-60" />
                <span>..</span>
              </button>
            </li>
          )}
          {children.map((c, i) => (
            <li key={c.name}>
              <button
                onMouseEnter={() => setSelected(i)}
                onClick={() => enter(c)}
                className={`w-full flex items-center gap-2 px-3 py-1 text-left ${
                  i === selected ? "bg-accent/10 text-accent" : "text-terminal-fg/85 hover:bg-terminal-surface/40"
                }`}
              >
                {c.kind === "dir"
                  ? <Folder className="w-3.5 h-3.5 text-accent/70" />
                  : <FileText className="w-3.5 h-3.5 text-terminal-fg-muted" />}
                <span className="flex-1 truncate">{c.name}{c.kind === "dir" ? "/" : ""}</span>
                {c.size && <span className="text-[10px] text-terminal-fg-muted">{c.size}</span>}
              </button>
            </li>
          ))}
          {children.length === 0 && (
            <li className="px-3 py-2 text-terminal-fg-muted text-[11px]">empty</li>
          )}
        </ul>
      </div>

      {/* preview */}
      <div className="p-3 overflow-y-auto">
        {preview ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {preview.kind === "dir"
                ? <Folder className="w-4 h-4 text-accent/70" />
                : <FileText className="w-4 h-4 text-terminal-fg-muted" />}
              <div className="text-terminal-fg/90 truncate">{preview.name}</div>
            </div>
            <div className="text-[10px] text-terminal-fg-muted uppercase tracking-wider">
              {preview.kind}{preview.size ? ` · ${preview.size}` : ""}
            </div>
            <div className="text-[11px] text-terminal-fg-muted leading-relaxed">
              {preview.kind === "dir"
                ? `${preview.children?.length ?? 0} item${preview.children?.length === 1 ? "" : "s"}`
                : "binary preview unavailable (mock fs)"}
            </div>
          </div>
        ) : (
          <div className="text-[11px] text-terminal-fg-muted">no selection</div>
        )}
      </div>
    </div>
  );
}

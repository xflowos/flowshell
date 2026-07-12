import { ExternalLink, SquareArrowOutUpRight, FolderOpen, FileUp, BookOpen } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect } from "react";
import type { Intent } from "@/lib/intent";
import { HOSTS } from "@/lib/intent";

export interface QuickAction {
  key: string;                 // digit shown in the chip
  label: string;
  hint?: string;
  Icon: LucideIcon;
  disabled?: boolean;
  run: () => void;
}

/** Build the context-aware action list from the current top intent. */
export function useQuickActions(
  top: Intent | null,
  handlers: {
    openTab: (url: string) => void;
    openWindow: (url: string) => void;
    pickDir: () => void;
    pickFile: () => void;
    openViewer: () => void;
  },
): QuickAction[] {
  const url = top?.kind === "host" && top.hostId ? HOSTS[top.hostId].url(top.args) : null;

  return [
    {
      key: "1",
      label: "open-tab",
      hint: url ? "external tab" : "no url in top surface",
      Icon: ExternalLink,
      disabled: !url,
      run: () => url && handlers.openTab(url),
    },
    {
      key: "2",
      label: "open-window",
      hint: url ? "popup window" : "no url in top surface",
      Icon: SquareArrowOutUpRight,
      disabled: !url,
      run: () => url && handlers.openWindow(url),
    },
    {
      key: "3",
      label: "pick-dir",
      hint: "browser File System Access",
      Icon: FolderOpen,
      run: handlers.pickDir,
    },
    {
      key: "4",
      label: "pick-file",
      hint: "browser File System Access",
      Icon: FileUp,
      run: handlers.pickFile,
    },
    {
      key: "5",
      label: "md-view",
      hint: "open markdown viewer",
      Icon: BookOpen,
      run: handlers.openViewer,
    },
  ];
}

export function QuickTags({ actions }: { actions: QuickAction[] }) {
  // Alt+<digit> triggers the action from anywhere in the window
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!e.altKey || e.metaKey || e.ctrlKey) return;
      const a = actions.find((x) => x.key === e.key);
      if (a && !a.disabled) { e.preventDefault(); a.run(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions]);

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-terminal-border bg-terminal-surface/40 overflow-x-auto shrink-0">
      {actions.map((a) => (
        <button
          key={a.key}
          onClick={a.run}
          disabled={a.disabled}
          title={`${a.label}${a.hint ? " · " + a.hint : ""}  (⌥${a.key})`}
          className={`group inline-flex items-center gap-1.5 h-6 px-2 rounded border text-[10.5px] font-mono transition-colors
            ${a.disabled
              ? "border-terminal-border/60 text-terminal-fg-muted/40 cursor-not-allowed"
              : "border-terminal-border text-terminal-fg-muted hover:text-accent hover:border-accent/50 hover:bg-accent/5"}`}
        >
          <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded text-[9px] ${a.disabled ? "bg-terminal-border/40" : "bg-terminal-border group-hover:bg-accent/20 group-hover:text-accent"}`}>
            {a.key}
          </span>
          <a.Icon className="w-3 h-3" />
          <span>{a.label}</span>
        </button>
      ))}
    </div>
  );
}

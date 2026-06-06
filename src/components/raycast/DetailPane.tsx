import { motion } from "framer-motion";
import type { RaycastCommand } from "@/lib/commands";

export function DetailPane({ cmd }: { cmd: RaycastCommand }) {
  const Icon = cmd.icon;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className="p-4 h-full flex flex-col gap-3 font-mono"
    >
      {/* Header */}
      <div className="flex items-start gap-3 pb-3 border-b border-terminal-border">
        <div className="w-8 h-8 rounded border border-terminal-border flex items-center justify-center bg-terminal-surface">
          <Icon className="w-4 h-4 text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] text-foreground truncate">{cmd.title}</div>
          {cmd.subtitle && (
            <div className="text-[11px] text-terminal-fg-muted truncate mt-0.5">{cmd.subtitle}</div>
          )}
        </div>
        <span className="tw-badge tw-badge-accent">{cmd.kind}</span>
      </div>

      {/* Body */}
      {cmd.detail?.type === "markdown" && (
        <div className="text-[12px] leading-relaxed text-foreground/80 whitespace-pre-wrap">
          {renderMd(cmd.detail.body ?? "")}
        </div>
      )}

      {cmd.detail?.type === "metadata" && (
        <div className="space-y-1.5">
          <div className="tw-section-label">metadata</div>
          {cmd.detail.meta?.map(m => (
            <div key={m.label} className="flex items-center justify-between text-[11.5px] py-0.5">
              <span className="text-terminal-fg-muted">{m.label}</span>
              <span className="text-foreground/90">{m.value}</span>
            </div>
          ))}
        </div>
      )}

      {cmd.detail?.type === "preview" && cmd.id === "color" && <ColorPreview />}

      {!cmd.detail && (
        <div className="text-[11.5px] text-terminal-fg-muted">
          press <span className="kbd">↵</span> to run.
        </div>
      )}

      <div className="flex-1" />

      <div className="pt-2 border-t border-terminal-border text-[10.5px] text-terminal-fg-muted flex items-center justify-between">
        <span>{cmd.section.toLowerCase()}</span>
        <span className="text-accent/70">● ready</span>
      </div>
    </motion.div>
  );
}

function renderMd(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**")) return <strong key={i} className="text-accent">{p.slice(2, -2)}</strong>;
    if (p.startsWith("`")) return <code key={i} className="px-1 py-0.5 rounded bg-terminal-surface text-foreground/90 text-[11.5px] border border-terminal-border">{p.slice(1, -1)}</code>;
    return <span key={i}>{p}</span>;
  });
}

function ColorPreview() {
  const swatches = ["#48D597", "#FFB84D", "#5BC0EB", "#A78BFA", "#F472B6", "#FF6363"];
  return (
    <div className="grid grid-cols-3 gap-2">
      {swatches.map(c => (
        <div key={c} className="rounded border border-terminal-border overflow-hidden">
          <div style={{ background: c }} className="h-10" />
          <div className="px-2 py-1 text-[10.5px] font-mono text-terminal-fg-muted">{c}</div>
        </div>
      ))}
    </div>
  );
}

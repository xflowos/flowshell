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
      className="p-5 h-full flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
          <Icon className="w-5 h-5 text-foreground" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground truncate">{cmd.title}</div>
          {cmd.subtitle && (
            <div className="text-xs text-muted-foreground truncate">{cmd.subtitle}</div>
          )}
        </div>
      </div>

      {/* Body */}
      {cmd.detail?.type === "markdown" && (
        <div className="text-[13px] leading-relaxed text-foreground/85 whitespace-pre-wrap font-sans">
          {renderMd(cmd.detail.body ?? "")}
        </div>
      )}

      {cmd.detail?.type === "metadata" && (
        <div className="border-t border-divider pt-3 space-y-2">
          <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground/70 font-medium">
            Metadata
          </div>
          {cmd.detail.meta?.map(m => (
            <div key={m.label} className="flex items-center justify-between text-xs py-1">
              <span className="text-muted-foreground">{m.label}</span>
              <span className="text-foreground/90 font-medium">{m.value}</span>
            </div>
          ))}
        </div>
      )}

      {cmd.detail?.type === "preview" && cmd.id === "color" && <ColorPreview />}

      {!cmd.detail && (
        <div className="text-xs text-muted-foreground">
          Press <span className="kbd">↵</span> to run this command.
        </div>
      )}

      <div className="flex-1" />

      {/* Footer meta */}
      <div className="border-t border-divider pt-3 text-[11px] text-muted-foreground flex items-center justify-between">
        <span className="capitalize">{cmd.kind}</span>
        <span>{cmd.section}</span>
      </div>
    </motion.div>
  );
}

function renderMd(text: string) {
  // ultra-minimal: bold **x** and inline code `x`
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**")) return <strong key={i} className="text-foreground">{p.slice(2, -2)}</strong>;
    if (p.startsWith("`")) return <code key={i} className="px-1 py-0.5 rounded bg-accent text-foreground/90 font-mono text-[11.5px]">{p.slice(1, -1)}</code>;
    return <span key={i}>{p}</span>;
  });
}

function ColorPreview() {
  const swatches = ["#FF6363", "#FFB84D", "#7CD992", "#5BC0EB", "#A78BFA", "#F472B6"];
  return (
    <div className="grid grid-cols-3 gap-2">
      {swatches.map(c => (
        <div key={c} className="rounded-md overflow-hidden border border-divider">
          <div style={{ background: c }} className="h-12" />
          <div className="px-2 py-1 text-[11px] font-mono text-muted-foreground">{c}</div>
        </div>
      ))}
    </div>
  );
}

import { motion } from "framer-motion";

export function InlineHint({ hint }: { hint?: string }) {
  if (!hint) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.12 }}
      className="px-3 pb-1.5 pt-0.5 text-[11px] font-mono text-terminal-fg-muted border-b border-terminal-border bg-terminal-surface/40"
    >
      <span className="text-accent/70 mr-1.5">›</span>
      {hint}
    </motion.div>
  );
}

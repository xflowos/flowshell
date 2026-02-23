import { motion } from "framer-motion";
import { Calculator, Clock, Settings, Zap } from "lucide-react";

interface Props {
  module: string;
  query: string;
}

export function ModuleView({ module, query }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5"
    >
      {module === "calc" && <CalcView query={query} />}
      {module === "time" && <TimeView />}
      {module === "settings" && <SettingsView />}
      {module === "help" && <HelpView />}
    </motion.div>
  );
}

function CalcView({ query }: { query: string }) {
  const expr = query.replace(/^(calc|=)\s*/i, "").trim();
  let result = "...";
  try {
    // Simple safe eval for basic math
    const sanitized = expr.replace(/[^0-9+\-*/().%\s]/g, "");
    if (sanitized) {
      result = String(Function(`"use strict"; return (${sanitized})`)());
    }
  } catch {
    result = "Invalid expression";
  }

  return (
    <div className="flex items-center gap-4">
      <Calculator className="w-8 h-8 text-primary/60" />
      <div>
        <div className="text-xs text-muted-foreground font-mono mb-1">{expr || "Enter expression"}</div>
        <div className="text-3xl font-mono font-semibold text-glow">{result}</div>
      </div>
    </div>
  );
}

function TimeView() {
  const now = new Date();
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const date = now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="flex items-center gap-4">
      <Clock className="w-8 h-8 text-primary/60" />
      <div>
        <div className="text-3xl font-mono font-semibold text-foreground">{time}</div>
        <div className="text-sm text-muted-foreground">{date}</div>
      </div>
    </div>
  );
}

function SettingsView() {
  const settings = [
    { label: "Theme", value: "Dark" },
    { label: "Font Size", value: "16px" },
    { label: "Animations", value: "On" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-muted-foreground mb-3">
        <Settings className="w-4 h-4" />
        <span className="text-xs font-mono uppercase tracking-wider">Settings</span>
      </div>
      {settings.map((s) => (
        <div key={s.label} className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface/50">
          <span className="text-sm text-foreground">{s.label}</span>
          <span className="text-sm font-mono text-muted-foreground">{s.value}</span>
        </div>
      ))}
    </div>
  );
}

function HelpView() {
  const commands = [
    { cmd: "calc <expr>", desc: "Quick calculator" },
    { cmd: "time", desc: "Current time & date" },
    { cmd: "settings", desc: "View settings" },
    { cmd: "= <expr>", desc: "Shorthand calculator" },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-muted-foreground mb-3">
        <Zap className="w-4 h-4 text-primary" />
        <span className="text-xs font-mono uppercase tracking-wider">Available Commands</span>
      </div>
      {commands.map((c) => (
        <div key={c.cmd} className="flex items-center gap-4 py-1.5">
          <code className="text-sm font-mono text-primary min-w-[140px]">{c.cmd}</code>
          <span className="text-sm text-muted-foreground">{c.desc}</span>
        </div>
      ))}
    </div>
  );
}

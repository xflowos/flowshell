import { useMemo } from "react";
import type { Intent } from "@/lib/intent";
import { detectInlineCalc } from "@/lib/commands";

export function ToolSurface({ intent }: { intent: Intent }) {
  return (
    <div className="h-full overflow-y-auto px-4 py-4 font-mono text-[13px] text-terminal-fg/90">
      {intent.tool === "calc" && <CalcCard args={intent.args} />}
      {intent.tool === "clock" && <ClockCard />}
      {intent.tool === "color" && <ColorCard args={intent.args} />}
    </div>
  );
}

function CalcCard({ args }: { args: string }) {
  const result = useMemo(() => (args ? detectInlineCalc(args) : null), [args]);
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-wider text-terminal-fg-muted mb-2">calc</div>
      <div className="text-[11px] text-terminal-fg-muted">{args || "—"}</div>
      <div className="mt-2 text-3xl text-accent glow-accent">
        {result ?? "—"}
      </div>
    </div>
  );
}

function ClockCard() {
  const now = new Date();
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-wider text-terminal-fg-muted mb-2">clock</div>
      <div className="text-3xl text-accent glow-accent tabular-nums">
        {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
      </div>
      <div className="text-[11px] text-terminal-fg-muted mt-1">{now.toDateString()}</div>
      <div className="text-[10px] text-terminal-fg-muted mt-3">
        epoch: <span className="text-accent/80">{Math.floor(now.getTime() / 1000)}</span>
      </div>
    </div>
  );
}

function ColorCard({ args }: { args: string }) {
  const value = (args || "").trim();
  const isValid = /^#?[0-9a-f]{3,8}$/i.test(value);
  const hex = isValid ? (value.startsWith("#") ? value : `#${value}`) : "#48d597";
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-wider text-terminal-fg-muted mb-2">color</div>
      <div className="flex items-center gap-3">
        <div
          className="w-16 h-16 rounded border border-terminal-border"
          style={{ background: hex }}
        />
        <div>
          <div className="text-xl text-accent">{hex.toLowerCase()}</div>
          <div className="text-[11px] text-terminal-fg-muted">{isValid ? "preview" : "fallback · pass a hex like #48d597"}</div>
        </div>
      </div>
    </div>
  );
}

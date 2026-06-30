import { useEffect, useRef, useState } from "react";
import type { Intent } from "@/lib/intent";

interface Line { cmd: string; out: string }

/**
 * ShellSurface — fake tty. We are in the browser; real exec requires a host
 * bridge (later). For now a small builtin set proves the morph.
 */
export function ShellSurface({ intent }: { intent: Intent }) {
  const [lines, setLines] = useState<Line[]>([]);
  const seen = useRef<string>("");

  useEffect(() => {
    const key = intent.raw;
    if (seen.current === key) return;
    seen.current = key;
    const out = runFake(intent.args);
    setLines((ls) => [...ls, { cmd: intent.args, out }]);
  }, [intent.raw, intent.args]);

  return (
    <div className="h-full overflow-y-auto px-3 py-2 font-mono text-[12px] leading-snug text-terminal-fg/85 bg-terminal-bg">
      {lines.map((l, i) => (
        <div key={i} className="mb-2">
          <div>
            <span className="text-accent">~/flow $ </span>
            <span>{l.cmd}</span>
          </div>
          <pre className="whitespace-pre-wrap text-terminal-fg-muted">{l.out}</pre>
        </div>
      ))}
      {lines.length === 0 && (
        <div className="text-terminal-fg-muted text-[11px]">no command. try: ls, pwd, date, whoami, echo hi</div>
      )}
    </div>
  );
}

function runFake(cmd: string): string {
  const [bin, ...args] = cmd.trim().split(/\s+/);
  switch (bin) {
    case "":
      return "";
    case "ls":
      return "src/  public/  package.json  Agents.md  README.md";
    case "pwd":
      return "/home/flow";
    case "whoami":
      return "flow";
    case "date":
      return new Date().toString();
    case "echo":
      return args.join(" ");
    case "uname":
      return "FlowOS 0.1 (browser-host) wasm";
    case "help":
      return "builtins: ls pwd whoami date echo uname help";
    default:
      return `flow-sh: ${bin}: not found (host bridge not connected)`;
  }
}

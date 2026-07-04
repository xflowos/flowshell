import { useEffect, useRef, useState } from "react";
import type { Intent } from "@/lib/intent";

interface Line { cmd: string; out: string }

/**
 * ShellSurface — persistent fake tty. Owns its own input; commands accumulate
 * as history. If the spawning intent has args (e.g. `$ls`), that command is
 * pre-run once on mount. Real exec requires a host bridge (later).
 */
export function ShellSurface({ intent }: { intent: Intent }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const primed = useRef(false);

  // pre-run the spawn command exactly once
  useEffect(() => {
    if (primed.current) return;
    primed.current = true;
    if (intent.args) {
      setLines([{ cmd: intent.args, out: runFake(intent.args) }]);
    }
    inputRef.current?.focus();
  }, [intent.args]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  function run(cmd: string) {
    const c = cmd.trim();
    if (!c) return;
    if (c === "clear") { setLines([]); return; }
    setLines((ls) => [...ls, { cmd: c, out: runFake(c) }]);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      run(input);
      setInput("");
      setHistIdx(null);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!lines.length) return;
      const next = histIdx === null ? lines.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(next);
      setInput(lines[next]?.cmd ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx === null) return;
      const next = histIdx + 1;
      if (next >= lines.length) { setHistIdx(null); setInput(""); }
      else { setHistIdx(next); setInput(lines[next].cmd); }
    }
    // stop parent shortcuts from stealing our keys
    e.stopPropagation();
  }

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="h-full flex flex-col bg-terminal-bg cursor-text"
    >
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2 font-mono text-[12px] leading-snug text-terminal-fg/85">
        {lines.length === 0 && (
          <div className="text-terminal-fg-muted text-[11px]">flow-sh · try: ls, pwd, date, whoami, echo hi, uname, clear</div>
        )}
        {lines.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div>
              <span className="text-accent">~/flow $ </span>
              <span>{l.cmd}</span>
            </div>
            {l.out && <pre className="whitespace-pre-wrap text-terminal-fg-muted">{l.out}</pre>}
          </div>
        ))}
        <div className="flex items-center">
          <span className="text-accent font-mono text-[12px] shrink-0">~/flow $&nbsp;</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoComplete="off"
            className="flex-1 bg-transparent text-[12px] font-mono text-terminal-fg outline-none caret-accent"
          />
        </div>
      </div>
    </div>
  );
}

function runFake(cmd: string): string {
  const [bin, ...args] = cmd.trim().split(/\s+/);
  switch (bin) {
    case "":       return "";
    case "ls":     return "src/  public/  package.json  Agents.md  README.md";
    case "pwd":    return "/home/flow";
    case "whoami": return "flow";
    case "date":   return new Date().toString();
    case "echo":   return args.join(" ");
    case "uname":  return "FlowOS 0.1 (browser-host) wasm";
    case "help":   return "builtins: ls pwd whoami date echo uname clear help";
    default:       return `flow-sh: ${bin}: not found (host bridge not connected)`;
  }
}

/**
 * intent.ts — the parser. Pure function: query string → Intent.
 * The window's geometry is a function of this.
 */

import { detectInlineCalc } from "@/lib/commands";

export type IntentKind = "idle" | "ask" | "shell" | "tool" | "host" | "files" | "editor" | "markdown";

export interface Intent {
  kind: IntentKind;
  raw: string;
  /** payload after the prefix, trimmed */
  args: string;
  /** 1-row preview shown beneath the input while typing */
  hint?: string;
  /** for kind=tool: which tool resolved */
  tool?: ToolId;
  /** for kind=host: host id */
  hostId?: HostId;
}

export type ToolId = "calc" | "clock" | "color";
export type HostId = "duckduckgo" | "wiki";

/** Known hosts whitelisted for iframe embedding (no X-Frame-Options refusal). */
export const HOSTS: Record<HostId, { label: string; url: (q: string) => string }> = {
  duckduckgo: {
    label: "duckduckgo",
    url: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}&kp=-2&kl=us-en&ia=web`,
  },
  wiki: {
    label: "wikipedia",
    url: (q) =>
      q.trim()
        ? `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`
        : `https://en.wikipedia.org/wiki/Main_Page`,
  },
};

const TOOL_VERBS: Record<string, ToolId> = {
  calc: "calc",
  clock: "clock",
  time: "clock",
  color: "color",
  hex: "color",
};

/** Verbs that spawn a dedicated window kind. */
const WINDOW_VERBS: Record<string, IntentKind> = {
  files: "files",
  fs: "files",
  ls: "files",
  term: "shell",
  terminal: "shell",
  sh: "shell",
  browse: "host",
  web: "host",
  edit: "editor",
  editor: "editor",
  vim: "editor",
  nano: "editor",
  note: "editor",
  md: "markdown",
  view: "markdown",
  preview: "markdown",
  read: "markdown",
};

const MODE_LABEL: Record<IntentKind, string> = {
  idle: "NORMAL",
  ask: "ASK",
  shell: "SHELL",
  tool: "TOOL",
  host: "HOST",
  files: "FILES",
  editor: "EDIT",
  markdown: "READ",
};

export function modeBadge(k: IntentKind) {
  return MODE_LABEL[k];
}

export function shortLabel(i: Intent): string {
  switch (i.kind) {
    case "shell": return "shell";
    case "files": return `files${i.args ? ` ${truncate(i.args, 18)}` : ""}`;
    case "host":  return `host:${i.hostId ?? "?"}`;
    case "ask":   return `ask`;
    case "tool":  return i.tool ?? "tool";
    case "editor": return `edit${i.args ? ` ${truncate(i.args, 16)}` : ""}`;
    case "markdown": return `md${i.args ? ` ${truncate(i.args, 16)}` : ""}`;
    default:      return "";
  }
}

/** Pure parse. */
export function parse(raw: string): Intent {
  const q = raw;
  const trimmed = q.trim();
  if (!trimmed) return { kind: "idle", raw, args: "" };

  // ?ask
  if (trimmed.startsWith("?")) {
    const args = trimmed.slice(1).trim();
    return {
      kind: "ask",
      raw,
      args,
      hint: args ? `ask ai → ${truncate(args, 60)}` : "ask ai · type a question",
    };
  }

  // $shell — spawns a persistent terminal window, pre-runs the command
  if (trimmed.startsWith("$")) {
    const args = trimmed.slice(1).trim();
    return {
      kind: "shell",
      raw,
      args,
      hint: args ? `↵ open terminal · run: ${truncate(args, 50)}` : "↵ open terminal",
    };
  }

  // =calc shortcut
  if (trimmed.startsWith("=")) {
    const expr = trimmed.slice(1).trim();
    const result = expr ? detectInlineCalc(expr) : null;
    return {
      kind: "tool",
      tool: "calc",
      raw,
      args: expr,
      hint: result !== null ? `= ${result}` : "calc · type an expression",
    };
  }

  // @host/<id> <query>
  if (trimmed.startsWith("@host/")) {
    const rest = trimmed.slice("@host/".length);
    const [id, ...qparts] = rest.split(/\s+/);
    const hostId = (id as HostId) in HOSTS ? (id as HostId) : null;
    const args = qparts.join(" ");
    if (!hostId) {
      return {
        kind: "idle",
        raw,
        args: rest,
        hint: `host · unknown "${id}". try: ${Object.keys(HOSTS).join(", ")}`,
      };
    }
    return {
      kind: "host",
      hostId,
      raw,
      args,
      hint: `↵ open ${HOSTS[hostId].label}${args ? ` · ${truncate(args, 40)}` : ""}`,
    };
  }

  // bare verb: window-spawning verbs first, then tools
  const [verb, ...rest] = trimmed.split(/\s+/);
  const vLower = verb.toLowerCase();
  const winKind = WINDOW_VERBS[vLower];
  if (winKind) {
    const args = rest.join(" ");
    if (winKind === "files") {
      return { kind: "files", raw, args, hint: `↵ open files${args ? ` · ${truncate(args, 40)}` : ""}` };
    }
    if (winKind === "shell") {
      return { kind: "shell", raw, args, hint: `↵ open terminal${args ? ` · run: ${truncate(args, 40)}` : ""}` };
    }
    if (winKind === "host") {
      // default to duckduckgo when using bare `browse`/`web`
      return { kind: "host", hostId: "duckduckgo", raw, args, hint: `↵ browse duckduckgo${args ? ` · ${truncate(args, 40)}` : ""}` };
    }
    if (winKind === "editor") {
      return { kind: "editor", raw, args, hint: `↵ edit ${args || "untitled.txt"}` };
    }
    if (winKind === "markdown") {
      return { kind: "markdown", raw, args, hint: `↵ view ${args || "welcome"}` };
    }
  }

  const toolId = TOOL_VERBS[vLower];
  if (toolId) {
    const args = rest.join(" ");
    let hint = `${toolId} · ${args || "ready"}`;
    if (toolId === "calc" && args) {
      const r = detectInlineCalc(args);
      if (r !== null) hint = `= ${r}`;
    }
    if (toolId === "clock") hint = `clock · now`;
    if (toolId === "color" && args) hint = `color · ${args}`;
    return { kind: "tool", tool: toolId, raw, args, hint };
  }

  // inline math (no prefix needed: "2+2*3")
  const auto = detectInlineCalc(trimmed);
  if (auto !== null) {
    return { kind: "tool", tool: "calc", raw, args: trimmed, hint: `= ${auto}` };
  }

  // default: ask
  return {
    kind: "ask",
    raw,
    args: trimmed,
    hint: `↵ ask ai → ${truncate(trimmed, 60)}`,
  };
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

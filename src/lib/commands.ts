import {
  Calculator, Clock, Settings, Sparkles, Globe, Palette, Hash,
  ClipboardList, FileText, Link as LinkIcon, Terminal, MessageSquare,
  Image as ImageIcon, Calendar, Music, Mail, Github, Cloud, Lock, Bot,
  Store, Repeat, FileQuestion, type LucideIcon,
} from "lucide-react";
import type { Cmd, Compat } from "@/lib/spec";
import { ALL_SPECS } from "@/lib/specRegistry";

export type CommandKind = "command" | "app" | "ai" | "extension" | "suggestion";

export interface RaycastCommand {
  id: string;
  title: string;
  subtitle?: string;
  section: string;
  kind: CommandKind;
  icon: LucideIcon;
  /** mock detail pane content — Step 2 will replace this with proto-driven rendering */
  detail?: {
    type: "markdown" | "metadata" | "preview";
    body?: string;
    meta?: { label: string; value: string }[];
  };
  /** keywords for fuzzy match */
  keywords?: string[];
}

// ─── Spec → UI adapter ───────────────────────────────────────────────────────
// The ONLY place where a `Cmd` proto is projected to a launcher row.
// UI components must never touch `Cmd` fields directly — they go through here.

const SPEC_ICONS: Record<string, LucideIcon> = {
  Calculator, Clock, ClipboardList, FileText, LinkIcon, Terminal,
  Globe, Palette, Hash, Lock, Bot, Cloud, Repeat, Store, ImageIcon,
  Mail, Calendar, Music, Github, Sparkles, Settings, MessageSquare,
};

const COMPAT_SECTION: Record<Compat, string> = {
  pkg: "Commands",
  lib: "Commands",
  svc: "System",
  app: "Applications",
  sys: "System",
};

const COMPAT_KIND: Record<Compat, CommandKind> = {
  pkg: "command",
  lib: "command",
  svc: "command",
  app: "app",
  sys: "command",
};

function renderSpecMarkdown(spec: Cmd): string {
  const lines: string[] = [];
  lines.push(`**${spec.desc.title ?? spec.name}** \`v${spec.version}\``);
  lines.push("");
  if (spec.help?.body) lines.push(spec.help.body);
  else if (spec.desc.body) lines.push(spec.desc.body);
  if (spec.opts.length) {
    lines.push("");
    lines.push("**Options**");
    for (const o of spec.opts) {
      const flags = [o.short, o.long].filter(Boolean).join(", ");
      lines.push(`\`${flags}\` — ${o.help.title ?? ""}`);
    }
  }
  return lines.join("\n");
}

export function specToCommand(spec: Cmd): RaycastCommand {
  const icon = (spec.ui?.icon && SPEC_ICONS[spec.ui.icon]) ?? FileQuestion;
  return {
    id: spec.name,
    title: spec.desc.title ?? spec.name,
    subtitle: spec.desc.body,
    section: spec.ui?.section ?? COMPAT_SECTION[spec.compat],
    kind: COMPAT_KIND[spec.compat],
    icon,
    keywords: [spec.name, ...spec.module.split("/").slice(-2)],
    detail: { type: "markdown", body: renderSpecMarkdown(spec) },
  };
}

/** Rows derived from real `Cmd` specs. Source of truth going forward. */
const SPEC_COMMANDS: RaycastCommand[] = ALL_SPECS.map(specToCommand);

// ─── Legacy hand-authored rows ───────────────────────────────────────────────
// These will be migrated to .cmd.ts specs one-by-one in later steps. Anything
// here is scaffolding — flag it as `// LEGACY` so it's visible in the diff.

const LEGACY_COMMANDS: RaycastCommand[] = [
  // LEGACY — migrate to specs/ask-ai.cmd.ts
  {
    id: "ai-chat", title: "Ask AI", subtitle: "Chat with the assistant",
    section: "Suggestions", kind: "ai", icon: Sparkles,
    keywords: ["chat", "gpt", "ask", "ai"],
    detail: { type: "markdown", body: "**Ask AI**\n\nStart a conversation with the built-in assistant.\nSupports follow-ups, code blocks, and inline actions.\n\n`⌘ ↵` to start a new chat." },
  },
  // LEGACY — migrate to specs/search-web.cmd.ts
  {
    id: "search-web", title: "Search the Web", subtitle: "Open results in your browser",
    section: "Suggestions", kind: "command", icon: Globe,
    keywords: ["google", "browser", "find"],
    detail: { type: "metadata", meta: [
      { label: "Engine", value: "Google" },
      { label: "Opens", value: "Default browser" },
      { label: "Shortcut", value: "⌘ ↵" },
    ]},
  },
  {
    id: "color", title: "Color Picker", subtitle: "HEX • RGB • HSL converter",
    section: "Commands", kind: "command", icon: Palette,
    keywords: ["color", "hex", "rgb", "hsl"],
    detail: { type: "preview" },
  },
  {
    id: "hash", title: "Hash & Encode", subtitle: "Base64, hex, sha256",
    section: "Commands", kind: "command", icon: Hash,
    keywords: ["hash", "base64", "encode"],
  },
  {
    id: "snippets", title: "Snippets", subtitle: "Saved text expansions",
    section: "Commands", kind: "command", icon: FileText,
    keywords: ["snippet", "text", "template"],
  },
  {
    id: "quicklinks", title: "Quicklinks", subtitle: "Open custom URLs",
    section: "Commands", kind: "command", icon: LinkIcon,
    keywords: ["link", "url", "bookmark"],
  },
  {
    id: "shell", title: "Run Shell Command", subtitle: "Execute and capture output",
    section: "Commands", kind: "command", icon: Terminal,
    keywords: ["shell", "bash", "terminal", "run"],
  },

  // Apps
  { id: "app-mail", title: "Mail", subtitle: "Open Mail.app", section: "Applications", kind: "app", icon: Mail },
  { id: "app-cal", title: "Calendar", subtitle: "Open Calendar.app", section: "Applications", kind: "app", icon: Calendar },
  { id: "app-music", title: "Music", subtitle: "Open Music.app", section: "Applications", kind: "app", icon: Music },
  { id: "app-github", title: "GitHub Desktop", subtitle: "/Applications/GitHub Desktop.app", section: "Applications", kind: "app", icon: Github },

  // Extensions
  { id: "ext-store", title: "Browse Extensions", subtitle: "Install commands from the store", section: "Extensions", kind: "extension", icon: Store },
  { id: "ext-weather", title: "Weather", subtitle: "Forecast for current location", section: "Extensions", kind: "extension", icon: Cloud },
  { id: "ext-translate", title: "Translate", subtitle: "Detect & translate any text", section: "Extensions", kind: "extension", icon: Repeat },
  { id: "ext-vault", title: "Password Vault", subtitle: "Search and autofill credentials", section: "Extensions", kind: "extension", icon: Lock },
  { id: "ext-screenshot", title: "Screenshot", subtitle: "Capture & annotate", section: "Extensions", kind: "extension", icon: ImageIcon },
  { id: "ext-llm", title: "Local LLM", subtitle: "Run models on-device", section: "Extensions", kind: "extension", icon: Bot },

  // Settings
  { id: "settings", title: "Preferences", subtitle: "Configure the launcher", section: "System", kind: "command", icon: Settings },
  { id: "help", title: "Help", subtitle: "Show available commands", section: "System", kind: "command", icon: MessageSquare },
];

/**
 * The canonical command list — spec-derived rows first, legacy rows after.
 * Order shouldn't matter functionally (sections handle grouping), but
 * keeping specs first makes the migration progress visible.
 */
export const ALL_COMMANDS: RaycastCommand[] = [...SPEC_COMMANDS, ...LEGACY_COMMANDS];

/**
 * Subsequence fuzzy score.
 *
 * Awards points for:
 *   - matching every query char in order somewhere in the haystack
 *   - matches at the start of a word (camelCase / space / dash / underscore)
 *   - consecutive matches (so "cal" in "Calculator" beats "cal" scattered)
 *   - matches in the title vs subtitle/keywords
 *   - exact prefix on the title
 *
 * Returns 0 when the query is not a subsequence of the haystack.
 */
function fuzzyScore(q: string, text: string, weight: number): number {
  if (!q) return 0;
  const hay = text.toLowerCase();
  let qi = 0;
  let score = 0;
  let streak = 0;
  let prevIdx = -1;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) {
      // base point for the match
      let pts = 1;
      // word-boundary bonus
      const prev = hay[i - 1];
      if (i === 0 || prev === " " || prev === "-" || prev === "_" || prev === "." || prev === "/") {
        pts += 2;
      }
      // consecutive match bonus (compounds: 1, 2, 3, ...)
      if (i === prevIdx + 1) {
        streak += 1;
        pts += streak;
      } else {
        streak = 0;
      }
      score += pts;
      prevIdx = i;
      qi++;
    }
  }
  if (qi < q.length) return 0; // not all chars matched
  // exact prefix bonus
  if (hay.startsWith(q)) score += 5;
  // shorter haystacks rank slightly higher (tiebreaker)
  score += Math.max(0, 8 - hay.length * 0.05);
  return score * weight;
}

function score(q: string, c: RaycastCommand): number {
  if (!q) return 1;
  const titleScore = fuzzyScore(q, c.title, 3);
  if (titleScore === 0) {
    // fall back to subtitle / keywords
    const sub = fuzzyScore(q, c.subtitle ?? "", 1);
    const kw = fuzzyScore(q, (c.keywords ?? []).join(" "), 1.5);
    return sub + kw;
  }
  const sub = fuzzyScore(q, c.subtitle ?? "", 0.5);
  const kw = fuzzyScore(q, (c.keywords ?? []).join(" "), 1);
  return titleScore + sub + kw;
}

export function filterCommands(query: string): RaycastCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_COMMANDS;
  const scored = ALL_COMMANDS
    .map(c => ({ c, s: score(q, c) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored.map(x => x.c);
}

/** Resolve recent ids → commands, preserving recents order, dropping unknowns. */
export function resolveRecents(ids: string[]): RaycastCommand[] {
  const byId = new Map(ALL_COMMANDS.map(c => [c.id, c]));
  const out: RaycastCommand[] = [];
  for (const id of ids) {
    const c = byId.get(id);
    if (c) out.push({ ...c, section: "Recent" });
  }
  return out;
}

export function groupBySection(cmds: RaycastCommand[]) {
  const order = ["Results", "Recent", "Suggestions", "Commands", "Applications", "Extensions", "System"];
  const map = new Map<string, RaycastCommand[]>();
  for (const c of cmds) {
    if (!map.has(c.section)) map.set(c.section, []);
    map.get(c.section)!.push(c);
  }
  return order
    .filter(s => map.has(s))
    .map(s => ({ section: s, items: map.get(s)! }));
}


/** detect inline math: starts with digit or = or has math ops */
export function detectInlineCalc(q: string): string | null {
  const t = q.trim().replace(/^=\s*/, "");
  if (!t) return null;
  if (!/[0-9]/.test(t)) return null;
  if (!/^[\d+\-*/().%\s.]+$/.test(t)) return null;
  if (!/[+\-*/%]/.test(t) && !q.trim().startsWith("=")) return null;
  try {
    const result = evalMath(t);
    if (result !== null && isFinite(result)) {
      // trim float noise like 0.30000000000000004 → 0.3
      return String(Math.round(result * 1e12) / 1e12);
    }
  } catch { /* ignore */ }
  return null;
}

/**
 * Safe arithmetic evaluator — shunting-yard → RPN.
 * Zero dependencies, no eval/Function. Supports + - * / % ( ) unary +/-.
 */
function evalMath(input: string): number | null {
  type Tok = { t: "num"; v: number } | { t: "op"; v: string } | { t: "("; } | { t: ")"; };
  const toks: Tok[] = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (c === "(") { toks.push({ t: "(" }); i++; continue; }
    if (c === ")") { toks.push({ t: ")" }); i++; continue; }
    if ("+-*/%".includes(c)) {
      // unary +/-: at start or after another op / open-paren
      const prev = toks[toks.length - 1];
      const isUnary = (c === "+" || c === "-") && (!prev || prev.t === "op" || prev.t === "(");
      if (isUnary) {
        // collapse into the number that follows
        toks.push({ t: "num", v: 0 });
      }
      toks.push({ t: "op", v: c });
      i++;
      continue;
    }
    if ((c >= "0" && c <= "9") || c === ".") {
      let j = i;
      let seenDot = false;
      while (j < input.length && ((input[j] >= "0" && input[j] <= "9") || input[j] === ".")) {
        if (input[j] === ".") {
          if (seenDot) return null;
          seenDot = true;
        }
        j++;
      }
      const n = Number(input.slice(i, j));
      if (!isFinite(n)) return null;
      toks.push({ t: "num", v: n });
      i = j;
      continue;
    }
    return null; // unknown char — whitelist should prevent reaching here
  }

  // shunting-yard
  const prec: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2 };
  const out: Tok[] = [];
  const ops: Tok[] = [];
  for (const tk of toks) {
    if (tk.t === "num") out.push(tk);
    else if (tk.t === "op") {
      while (ops.length) {
        const top = ops[ops.length - 1];
        if (top.t === "op" && prec[top.v] >= prec[tk.v]) out.push(ops.pop()!);
        else break;
      }
      ops.push(tk);
    } else if (tk.t === "(") ops.push(tk);
    else if (tk.t === ")") {
      while (ops.length && ops[ops.length - 1].t !== "(") out.push(ops.pop()!);
      if (!ops.length) return null;
      ops.pop(); // discard "("
    }
  }
  while (ops.length) {
    const top = ops.pop()!;
    if (top.t === "(" || top.t === ")") return null;
    out.push(top);
  }

  // RPN eval
  const stack: number[] = [];
  for (const tk of out) {
    if (tk.t === "num") { stack.push(tk.v); continue; }
    if (tk.t !== "op") return null;
    const b = stack.pop(); const a = stack.pop();
    if (a === undefined || b === undefined) return null;
    let r: number;
    switch (tk.v) {
      case "+": r = a + b; break;
      case "-": r = a - b; break;
      case "*": r = a * b; break;
      case "/": if (b === 0) return null; r = a / b; break;
      case "%": if (b === 0) return null; r = a % b; break;
      default: return null;
    }
    stack.push(r);
  }
  return stack.length === 1 ? stack[0] : null;
}


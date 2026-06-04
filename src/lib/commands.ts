import {
  Calculator, Clock, Settings, Sparkles, Search, Globe, Palette, Hash,
  ClipboardList, FileText, Link as LinkIcon, Terminal, Zap, MessageSquare,
  Image as ImageIcon, Calendar, Music, Mail, Github, Cloud, Lock, Bot,
  Store, Repeat, type LucideIcon,
} from "lucide-react";

export type CommandKind = "command" | "app" | "ai" | "extension" | "suggestion";

export interface RaycastCommand {
  id: string;
  title: string;
  subtitle?: string;
  section: string;
  kind: CommandKind;
  icon: LucideIcon;
  /** mock detail pane content */
  detail?: {
    type: "markdown" | "metadata" | "preview";
    body?: string;
    meta?: { label: string; value: string }[];
  };
  /** keywords for fuzzy match */
  keywords?: string[];
}

export const ALL_COMMANDS: RaycastCommand[] = [
  // Suggestions (top, like Raycast root)
  {
    id: "ai-chat", title: "Ask AI", subtitle: "Chat with the assistant",
    section: "Suggestions", kind: "ai", icon: Sparkles,
    keywords: ["chat", "gpt", "ask", "ai"],
    detail: { type: "markdown", body: "**Ask AI**\n\nStart a conversation with the built-in assistant.\nSupports follow-ups, code blocks, and inline actions.\n\n`⌘ ↵` to start a new chat." },
  },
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
    id: "clipboard", title: "Clipboard History", subtitle: "Recent copied items",
    section: "Suggestions", kind: "command", icon: ClipboardList,
    keywords: ["clip", "paste", "history"],
    detail: { type: "metadata", meta: [
      { label: "Items", value: "128" },
      { label: "Last Copied", value: "2m ago" },
      { label: "Storage", value: "Local only" },
    ]},
  },

  // Commands
  {
    id: "calc", title: "Calculator", subtitle: "Quick math expressions",
    section: "Commands", kind: "command", icon: Calculator,
    keywords: ["calc", "math", "="],
    detail: { type: "markdown", body: "**Calculator**\n\nType expressions like `12 * (3 + 5)` directly in the bar.\n\nSupports `+ - * / % ( )` and decimal numbers." },
  },
  {
    id: "time", title: "Clock", subtitle: "Current date & time",
    section: "Commands", kind: "command", icon: Clock,
    keywords: ["time", "date", "clock", "now"],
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

/** very small fuzzy score — substring + prefix bonus + keyword hit */
function score(q: string, c: RaycastCommand): number {
  if (!q) return 1;
  const hay = (c.title + " " + (c.subtitle ?? "") + " " + (c.keywords ?? []).join(" ")).toLowerCase();
  if (!hay.includes(q)) return 0;
  let s = 1;
  if (c.title.toLowerCase().startsWith(q)) s += 5;
  if (c.title.toLowerCase().includes(q)) s += 2;
  if ((c.keywords ?? []).some(k => k.startsWith(q))) s += 3;
  return s;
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

export function groupBySection(cmds: RaycastCommand[]) {
  const order = ["Suggestions", "Commands", "Applications", "Extensions", "System", "Results"];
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
    const result = Function(`"use strict"; return (${t})`)();
    if (typeof result === "number" && isFinite(result)) return String(result);
  } catch { /* ignore */ }
  return null;
}

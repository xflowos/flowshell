export interface Suggestion {
  label: string;
  description?: string;
  icon: string;
  fill?: string;
}

interface ParsedCommand {
  suggestions?: Suggestion[];
  moduleView?: string;
}

const allCommands: Suggestion[] = [
  { label: "calc", description: "Quick calculator", icon: "🧮", fill: "calc " },
  { label: "time", description: "Current date & time", icon: "🕐", fill: "time" },
  { label: "settings", description: "View settings", icon: "⚙️", fill: "settings" },
  { label: "help", description: "Show available commands", icon: "⚡", fill: "help" },
];

export function parseCommand(query: string): ParsedCommand {
  const trimmed = query.trim().toLowerCase();

  if (!trimmed) return {};

  // Direct module matches
  if (trimmed.startsWith("calc ") || trimmed.startsWith("= ")) {
    return { moduleView: "calc" };
  }
  if (trimmed === "time" || trimmed === "clock") {
    return { moduleView: "time" };
  }
  if (trimmed === "settings" || trimmed === "prefs") {
    return { moduleView: "settings" };
  }
  if (trimmed === "help" || trimmed === "?") {
    return { moduleView: "help" };
  }

  // Fuzzy match suggestions
  const suggestions = allCommands.filter(
    (c) =>
      c.label.includes(trimmed) ||
      c.description?.toLowerCase().includes(trimmed)
  );

  if (suggestions.length) {
    return { suggestions };
  }

  // Fallback — treat as search
  return {
    suggestions: [
      { label: `Search "${query}"`, description: "Search the web", icon: "🔍" },
      { label: `Ask AI "${query}"`, description: "Ask the assistant", icon: "✨" },
    ],
  };
}

import type { Cmd } from "@/lib/spec";

/**
 * clipboard — clipboard history.
 *
 * `xflowos.au/cmd/builtin/clipboard`, app-compat (needs a session).
 * Lists, searches, and copies entries from the on-device clipboard ring.
 * Storage is local-only; nothing leaves the box.
 */
export const clipboardSpec: Cmd = {
  name: "clipboard",
  version: "0.1.0",
  module: "xflowos.au/cmd/builtin/clipboard",
  compat: "app",
  desc: {
    title: "Clipboard History",
    body: "Recent copied items.",
    lang: "en",
  },
  help: {
    title: "clipboard — history of copied items",
    body:
      "Local-only ring buffer of recent clipboard entries.\n" +
      "Search with --query, restore with --paste <id>.",
    lang: "en",
  },
  opts: [
    {
      short: "-q",
      long: "--query",
      val: { type: "str" },
      help: { title: "Query", body: "Substring filter.", lang: "en" },
    },
    {
      long: "--limit",
      val: { type: "int", default: "128" },
      help: { title: "Limit", body: "Max entries to return.", lang: "en" },
    },
    {
      long: "--paste",
      val: { type: "str" },
      help: { title: "Paste", body: "Restore entry by id.", lang: "en" },
    },
  ],
  args: [],
  out: { type: "str" },
  ui: { icon: "ClipboardList", section: "Suggestions" },
};

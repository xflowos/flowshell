import {
  Calculator, Clock, ClipboardList,
  FileQuestion, type LucideIcon,
} from "lucide-react";
import type { Cmd, Compat } from "@/lib/spec";
import type { RaycastCommand, CommandKind } from "@/lib/commands";

import { calcSpec } from "@/specs/calc.cmd";
import { clockSpec } from "@/specs/clock.cmd";
import { clipboardSpec } from "@/specs/clipboard.cmd";

/**
 * Spec registry. In the real runtime this is the result of scanning a
 * directory of `.cmd` protobuf binaries and decoding each one. Here we
 * import typed objects — same shape, swappable later for a real decoder.
 */
export const ALL_SPECS: Cmd[] = [
  calcSpec,
  clockSpec,
  clipboardSpec,
];

/** Look up a spec by `Cmd.name`. */
export function getSpec(name: string): Cmd | undefined {
  return ALL_SPECS.find(s => s.name === name);
}

// ─── UI derivation ───────────────────────────────────────────────────────────
// Everything below is presentation. It NEVER mutates the spec. When the spec
// lacks a UI hint we derive sensible defaults from `compat` + `module`.

/** Icon registry — keyed by the string in `Cmd.ui.icon`. */
const ICONS: Record<string, LucideIcon> = {
  Calculator,
  Clock,
  ClipboardList,
};

/** Map `compat` tier → which section a row falls into when `ui.section` is absent. */
const COMPAT_SECTION: Record<Compat, string> = {
  pkg: "Commands",
  lib: "Commands",
  svc: "System",
  app: "Applications",
  sys: "System",
};

/** Map `compat` → the existing CommandKind taxonomy in commands.ts. */
const COMPAT_KIND: Record<Compat, CommandKind> = {
  pkg: "command",
  lib: "command",
  svc: "command",
  app: "app",
  sys: "command",
};

/**
 * Adapter: project a `Cmd` proto onto the row shape the launcher renders.
 * This is the ONLY place where proto → UI lives. Components must never read
 * `Cmd` fields directly.
 */
export function specToCommand(spec: Cmd): RaycastCommand {
  const icon = (spec.ui?.icon && ICONS[spec.ui.icon]) ?? FileQuestion;
  const section = spec.ui?.section ?? COMPAT_SECTION[spec.compat];
  const kind = COMPAT_KIND[spec.compat];

  return {
    id: spec.name,
    title: spec.desc.title ?? spec.name,
    subtitle: spec.desc.body,
    section,
    kind,
    icon,
    // keywords: derived from name + module tail for now. Real impl will pull
    // from a future `Cmd.tags` field (proto append-only addition).
    keywords: [
      spec.name,
      ...spec.module.split("/").slice(-2),
    ],
    // Detail-pane content. Step 2 of the refactor will replace this with a
    // real proto-introspection renderer (opts/args/verify/lang). For now we
    // emit a faithful summary so the visuals don't regress.
    detail: {
      type: "markdown",
      body: renderSpecMarkdown(spec),
    },
  };
}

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

/** All specs, already projected to UI rows. */
export function getAllSpecCommands(): RaycastCommand[] {
  return ALL_SPECS.map(specToCommand);
}

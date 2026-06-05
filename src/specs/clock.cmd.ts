import type { Cmd } from "@/lib/spec";

/**
 * clock — current date and time.
 *
 * `xflowos.au/cmd/builtin/clock`. Pure read, no opts in v0.
 */
export const clockSpec: Cmd = {
  name: "clock",
  version: "0.1.0",
  module: "xflowos.au/cmd/builtin/clock",
  compat: "pkg",
  desc: {
    title: "Clock",
    body: "Current date & time.",
    lang: "en",
  },
  help: {
    title: "clock",
    body: "Writes the current wall-clock time to /cmd/clock/out as RFC3339.",
    lang: "en",
  },
  opts: [
    {
      long: "--utc",
      val: { type: "bool", default: "false" },
      flag: true,
      help: { title: "UTC", body: "Render in UTC instead of local time.", lang: "en" },
    },
    {
      long: "--format",
      val: { type: "enum", enum: ["rfc3339", "unix", "human"], default: "rfc3339" },
      help: { title: "Format", body: "Output format.", lang: "en" },
    },
  ],
  args: [],
  out: { type: "timestamp" },
  ui: { icon: "Clock", section: "Commands" },
};

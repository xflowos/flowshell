import type { Cmd } from "@/lib/spec";

/**
 * calc — inline arithmetic.
 *
 * In the real runtime this is `xflowos.au/cmd/builtin/calc`, a `pkg`-compat
 * command that reads an expression from stdin (or --expr) and writes the
 * result to /cmd/calc/out as a float64.
 *
 * The launcher currently short-circuits this with `detectInlineCalc()` in
 * the search bar, but the spec is what the action menu, help, and the
 * (forthcoming) 9P mount will read from.
 */
export const calcSpec: Cmd = {
  name: "calc",
  version: "0.1.0",
  module: "xflowos.au/cmd/builtin/calc",
  compat: "pkg",
  desc: {
    title: "Calculator",
    body: "Evaluate an arithmetic expression.",
    lang: "en",
  },
  help: {
    title: "calc — arithmetic evaluator",
    body:
      "Reads an expression and writes the numeric result.\n" +
      "Supports + - * / % ( ) and decimal numbers.\n" +
      "Pipe via stdin or pass with --expr.",
    lang: "en",
  },
  opts: [
    {
      short: "-e",
      long: "--expr",
      val: { type: "str", mask: "^[\\d+\\-*/().%\\s.]+$", req: false },
      help: { title: "Expression", body: "Arithmetic to evaluate.", lang: "en" },
    },
    {
      long: "--precision",
      val: { type: "int", default: "10", req: false },
      help: { title: "Precision", body: "Decimal digits in output.", lang: "en" },
    },
  ],
  args: [],
  in: { type: "str" },
  out: { type: "float" },
  ui: { icon: "Calculator", section: "Commands" },
};

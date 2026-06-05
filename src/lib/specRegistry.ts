import type { Cmd } from "@/lib/spec";

import { calcSpec } from "@/specs/calc.cmd";
import { clockSpec } from "@/specs/clock.cmd";
import { clipboardSpec } from "@/specs/clipboard.cmd";

/**
 * Spec registry — pure data. In the real runtime this is the result of
 * scanning a directory of `.cmd` protobuf binaries and decoding each one.
 * Here we import typed objects with the same shape; swappable later for a
 * real decoder without touching the launcher.
 *
 * Keep this file dependency-free (only proto specs + the `Cmd` type) so it
 * can never participate in an import cycle with UI code.
 */
export const ALL_SPECS: Cmd[] = [
  calcSpec,
  clockSpec,
  clipboardSpec,
];

export function getSpec(name: string): Cmd | undefined {
  return ALL_SPECS.find(s => s.name === name);
}

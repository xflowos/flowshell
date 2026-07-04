import type { ComponentType } from "react";
import type { Intent, IntentKind } from "@/lib/intent";
import { AskSurface } from "@/components/surfaces/AskSurface";
import { ShellSurface } from "@/components/surfaces/ShellSurface";
import { ToolSurface } from "@/components/surfaces/ToolSurface";
import { HostedSurface } from "@/components/surfaces/HostedSurface";
import { FilesSurface } from "@/components/surfaces/FilesSurface";
import { EditorSurface } from "@/components/surfaces/EditorSurface";

export interface SurfaceDef {
  Component: ComponentType<{ intent: Intent }>;
  /** preferred body height in px (chrome added on top) */
  height: number;
}

export const SURFACES: Record<Exclude<IntentKind, "idle">, SurfaceDef> = {
  ask:    { Component: AskSurface,    height: 360 },
  shell:  { Component: ShellSurface,  height: 340 },
  tool:   { Component: ToolSurface,   height: 220 },
  host:   { Component: HostedSurface, height: 480 },
  files:  { Component: FilesSurface,  height: 360 },
  editor: { Component: EditorSurface, height: 380 },
};

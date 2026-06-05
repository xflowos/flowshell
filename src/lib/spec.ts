/**
 * TypeScript mirror of `src/proto/cmd.proto` + `src/proto/flowlang.proto`
 * from the xflowOS `cmd` Go runtime.
 *
 * Field names match the proto exactly. Do NOT rename fields to be "more
 * idiomatic TS" — when we swap this for a real protobuf-wire decoder
 * (protobuf-ts / ts-proto), the shape must line up byte-for-byte.
 *
 * Reference: doc/AGENTS.md → "Key Message Types"
 *
 *   Val   { type, mask, req, secret, is_const }
 *   Msg   { title, body, level, lang, modality }
 *   Err   { code, msg, context }
 *   Fn    { name, in, out, err }
 *   Opt   { short, long, val, flag, help }
 *   Arg   { pos, val, variadic, help }
 *   Cmd   { name, version, desc, opts, args, in, out, help, module, compat }
 */

// ─── flowlang.proto ──────────────────────────────────────────────────────────

/** Base typed-value primitives the runtime understands. */
export type ValType =
  | "str"
  | "int"
  | "uint"
  | "float"
  | "bool"
  | "bytes"
  | "path"
  | "url"
  | "enum"
  | "duration"
  | "timestamp";

/** flowlang.Val — every Opt/Arg carries one. The DFA validates against `mask`. */
export interface Val {
  type: ValType;
  /** Regex / glob / enum-set the value must satisfy. Empty = any. */
  mask?: string;
  /** Required at execution time. */
  req?: boolean;
  /** Redact in logs / 9P /out. */
  secret?: boolean;
  /** Compile-time constant — frozen at compile, not user-settable. */
  is_const?: boolean;
  /** Default value, encoded as the proto would: string repr of the typed value. */
  default?: string;
  /** Enum members when type === "enum". */
  enum?: string[];
}

export type MsgLevel = "info" | "warn" | "error" | "debug" | "trace";
export type MsgModality = "text" | "voice" | "braille" | "sign";

/**
 * flowlang.Msg — every user-facing string. Carries lang + modality so the
 * runner can route to LangPack and accessibility surfaces (see The Gifted
 * Superheroes — FlowNet was always the point).
 */
export interface Msg {
  title?: string;
  body?: string;
  level?: MsgLevel;
  /** BCP-47 tag, e.g. "en", "en-AU", "pl", "ar". */
  lang?: string;
  modality?: MsgModality;
}

/** flowlang.Err — wire format for all errors across package boundaries. */
export interface Err {
  code: string;
  msg: Msg;
  context?: Record<string, string>;
}

// ─── cmd.proto ───────────────────────────────────────────────────────────────

/** A single CLI flag. */
export interface Opt {
  /** Short form, e.g. "-n". Optional. */
  short?: string;
  /** Long form, e.g. "--name". Required by convention. */
  long: string;
  val: Val;
  /** Pure boolean flag (presence == true). Mutually exclusive with non-bool `val.type`. */
  flag?: boolean;
  help: Msg;
}

/** A positional argument. */
export interface Arg {
  /** Zero-indexed position. */
  pos: number;
  val: Val;
  /** Consumes all remaining positionals. Only valid on the last Arg. */
  variadic?: boolean;
  help: Msg;
}

/**
 * Compat tier — gates execution. A `sys` cmd cannot run in a `usr` context.
 * Mirrors `Cmd.compat` enum in cmd.proto.
 */
export type Compat = "pkg" | "lib" | "svc" | "app" | "sys";

/** Top-level command spec. The thing a `.cmd` binary decodes to. */
export interface Cmd {
  name: string;
  /** SemVer string. */
  version: string;
  desc: Msg;
  opts: Opt[];
  args: Arg[];
  /** Typed stdin contract — Fn.in. Empty = command takes no piped input. */
  in?: Val;
  /** Typed stdout contract — Fn.out. */
  out?: Val;
  /** Long-form help. */
  help?: Msg;
  /** Module path, e.g. "xflowos.au/cmd/builtin/calc". */
  module: string;
  /** Compatibility tier. */
  compat: Compat;

  /**
   * UI-only presentation hint. NOT part of cmd.proto — ignored by the real
   * runner and stripped before any wire encoding. Lives here so the launcher
   * can pick an icon / section without inventing proto fields.
   *
   * When the real loader lands these will be derived from `module` + `compat`
   * + tags, not authored. Treat as scaffolding.
   */
  ui?: {
    icon?: string;
    section?: string;
  };
}

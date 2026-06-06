import type { RaycastCommand } from "@/lib/commands";

interface Props {
  cmd: RaycastCommand;
  selected: boolean;
  onHover: () => void;
  onClick: () => void;
}

const kindTag: Record<string, string> = {
  app: "app",
  command: "cmd",
  ai: "ai",
  extension: "ext",
  suggestion: "sug",
};

export function CommandRow({ cmd, selected, onHover, onClick }: Props) {
  const Icon = cmd.icon;
  return (
    <div
      data-cmd-id={cmd.id}
      onMouseMove={onHover}
      onClick={onClick}
      className={`tw-row flex items-center gap-2 cursor-default ${selected ? "tw-row-selected" : "hover:bg-row-hover"}`}
    >
      <span className="tw-row-marker w-3 inline-block text-center">{selected ? ">" : " "}</span>
      <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${selected ? "text-accent" : "text-terminal-fg-muted"}`} />
      <span className="truncate">{cmd.title}</span>
      {cmd.subtitle && (
        <span className="text-terminal-fg-muted truncate text-[11.5px]">· {cmd.subtitle}</span>
      )}
      <span className="flex-1" />
      <span className="tw-badge">{kindTag[cmd.kind] ?? cmd.kind}</span>
    </div>
  );
}

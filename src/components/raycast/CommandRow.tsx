import { motion } from "framer-motion";
import type { RaycastCommand } from "@/lib/commands";

interface Props {
  cmd: RaycastCommand;
  selected: boolean;
  onHover: () => void;
  onClick: () => void;
}

const kindBadge: Record<string, string> = {
  app: "Application",
  command: "Command",
  ai: "AI",
  extension: "Extension",
  suggestion: "Suggestion",
};

export function CommandRow({ cmd, selected, onHover, onClick }: Props) {
  const Icon = cmd.icon;
  return (
    <div
      data-cmd-id={cmd.id}
      onMouseMove={onHover}
      onClick={onClick}
      className={`mx-2 px-2 h-9 rounded-md flex items-center gap-2.5 cursor-default transition-colors ${
        selected ? "row-selected" : "hover:bg-row-hover"
      }`}
    >
      <span className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0">
        <Icon className={`w-4 h-4 ${selected ? "text-foreground" : "text-foreground/80"}`} />
      </span>
      <span className={`text-[13px] truncate ${selected ? "text-foreground" : "text-foreground/90"}`}>
        {cmd.title}
      </span>
      <span className="text-[12px] text-muted-foreground truncate">
        {cmd.subtitle}
      </span>
      <span className="flex-1" />
      <span className="text-[10.5px] text-muted-foreground/80">
        {kindBadge[cmd.kind]}
      </span>
      {selected && (
        <motion.span layoutId="rowdot" className="w-1 h-1 rounded-full bg-primary" />
      )}
    </div>
  );
}

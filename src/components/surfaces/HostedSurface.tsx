import { ExternalLink } from "lucide-react";
import type { Intent } from "@/lib/intent";
import { HOSTS } from "@/lib/intent";

/**
 * HostedSurface — the "WM trick". We iframe a whitelisted external page
 * inside our own chrome. From the user's POV it's all one app.
 */
export function HostedSurface({ intent }: { intent: Intent }) {
  if (!intent.hostId) return null;
  const host = HOSTS[intent.hostId];
  const url = host.url(intent.args);
  return (
    <div className="relative h-full bg-terminal-bg">
      <iframe
        title={`host:${intent.hostId}`}
        src={url}
        sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
        className="w-full h-full border-0 bg-white"
      />
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 h-6 text-[10px] font-mono bg-terminal-surface/90 backdrop-blur border border-terminal-border rounded text-terminal-fg-muted hover:text-accent hover:border-accent/40"
      >
        <ExternalLink className="w-2.5 h-2.5" />
        open externally
      </a>
    </div>
  );
}

import { useEffect, useState } from "react";
import type { Intent } from "@/lib/intent";

/**
 * AskSurface — mocked streaming. Later: wire to AI Gateway (lov-ai-gateway).
 * Renders as a chat-style answer with a "typing" cursor while streaming.
 */
export function AskSurface({ intent }: { intent: Intent }) {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setText("");
    setDone(false);
    const answer = mockAnswer(intent.args);
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      setText(answer.slice(0, i));
      if (i >= answer.length) {
        clearInterval(id);
        setDone(true);
      }
    }, 18);
    return () => clearInterval(id);
  }, [intent.args]);

  return (
    <div className="h-full overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed text-terminal-fg/90">
      <div className="text-terminal-fg-muted mb-2 text-[10.5px] uppercase tracking-wider">
        <span className="text-accent">?</span> {intent.args}
      </div>
      <div className="whitespace-pre-wrap">
        {text}
        {!done && <span className="inline-block w-1.5 h-3 align-middle bg-accent ml-0.5 animate-pulse" />}
      </div>
    </div>
  );
}

function mockAnswer(q: string): string {
  if (!q) return "Type a question after ? to ask. This is a mocked stream — wire to the AI Gateway next.";
  return (
    `(mocked) You asked: "${q}".\n\n` +
    `In the real build this streams from the Lovable AI Gateway via an edge function.\n` +
    `For now the morph is the point — same chrome, different surface. Press ESC to collapse.`
  );
}

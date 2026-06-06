import { RaycastWindow } from "@/components/raycast/RaycastWindow";

const Index = () => {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background relative overflow-hidden p-6">
      {/* phosphor-glow backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-[560px] h-[560px] rounded-full bg-accent/[0.05] blur-[160px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[420px] h-[420px] rounded-full bg-accent/[0.03] blur-[140px]" />
        {/* faint scanlines */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 2px, hsl(var(--accent)) 2px, hsl(var(--accent)) 3px)",
          }}
        />
      </div>
      <main className="relative z-10 w-full flex justify-center">
        <RaycastWindow />
      </main>
    </div>
  );
};

export default Index;

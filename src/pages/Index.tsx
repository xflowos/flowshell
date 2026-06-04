import { RaycastWindow } from "@/components/raycast/RaycastWindow";

const Index = () => {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background relative overflow-hidden p-6">
      {/* Subtle desktop-like wallpaper backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-[520px] h-[520px] rounded-full bg-primary/[0.06] blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[420px] h-[420px] rounded-full bg-[#5BC0EB]/[0.05] blur-[120px]" />
      </div>
      <main className="relative z-10 w-full flex justify-center">
        <RaycastWindow />
      </main>
    </div>
  );
};

export default Index;

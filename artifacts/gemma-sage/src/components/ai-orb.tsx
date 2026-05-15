export default function AIOrb({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Outer glow */}
      <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full animate-pulse duration-[4s]" />
      
      {/* Middle layer */}
      <div className="absolute inset-4 bg-gradient-to-tr from-violet-600/40 to-cyan-400/40 blur-2xl rounded-full animate-pulse duration-[3s]" />
      
      {/* Core orb */}
      <div className="relative w-full h-full rounded-full bg-gradient-to-b from-primary via-indigo-500 to-background shadow-[0_0_80px_rgba(139,92,246,0.6)_inset,0_0_40px_rgba(139,92,246,0.8)] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.8),transparent_40%)]" />
        <div className="w-[120%] h-[120%] absolute -top-[10%] -left-[10%] bg-[conic-gradient(from_0deg_at_50%_50%,rgba(139,92,246,0.4)_0deg,rgba(6,182,212,0.4)_120deg,rgba(139,92,246,0.4)_240deg,rgba(139,92,246,0.4)_360deg)] animate-[spin_8s_linear_infinite] opacity-50 mix-blend-overlay" />
      </div>
    </div>
  );
}
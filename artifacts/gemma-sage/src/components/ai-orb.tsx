interface AIOrbProps {
  className?: string;
  mode?: string;
  pulse?: boolean;
  speaking?: boolean;
}

const MODE_COLORS: Record<string, { from: string; to: string; glow: string }> = {
  child:   { from: "#f472b6", to: "#fbbf24", glow: "rgba(244,114,182,0.7)" },
  teen:    { from: "#22d3ee", to: "#3b82f6", glow: "rgba(34,211,238,0.7)" },
  student: { from: "#a78bfa", to: "#7c3aed", glow: "rgba(167,139,250,0.7)" },
  pro:     { from: "#34d399", to: "#0d9488", glow: "rgba(52,211,153,0.7)" },
  learn:   { from: "#60a5fa", to: "#3b82f6", glow: "rgba(96,165,250,0.7)" },
  build:   { from: "#c084fc", to: "#9333ea", glow: "rgba(192,132,252,0.7)" },
  kids:    { from: "#4ade80", to: "#16a34a", glow: "rgba(74,222,128,0.7)" },
};

export default function AIOrb({ className = "", mode = "student", pulse = true, speaking = false }: AIOrbProps) {
  const colors = MODE_COLORS[mode] || MODE_COLORS.student;

  return (
    <div className={`relative flex items-center justify-center ${className}`} style={{ isolation: "isolate" }}>
      {/* Outer ambient glow */}
      <div
        className={`absolute inset-0 rounded-full blur-3xl ${pulse ? "animate-pulse" : ""}`}
        style={{ background: `radial-gradient(circle, ${colors.glow} 0%, transparent 70%)`, opacity: 0.4 }}
      />

      {/* Speaking rings */}
      {speaking && (
        <>
          <div className="absolute inset-[-12%] rounded-full border-2 opacity-40 animate-ping"
            style={{ borderColor: colors.from }} />
          <div className="absolute inset-[-20%] rounded-full border opacity-20 animate-ping"
            style={{ borderColor: colors.to, animationDelay: "0.3s" }} />
        </>
      )}

      {/* Core orb */}
      <div className="relative w-full h-full rounded-full overflow-hidden"
        style={{ boxShadow: `0 0 60px ${colors.glow}, 0 0 120px ${colors.glow}40, inset 0 0 40px rgba(255,255,255,0.05)` }}>
        {/* Base gradient */}
        <div className="absolute inset-0 rounded-full"
          style={{ background: `radial-gradient(circle at 40% 35%, ${colors.from}, ${colors.to} 70%, #0d0520)` }} />
        {/* Specular highlight */}
        <div className="absolute inset-0 rounded-full"
          style={{ background: "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45) 0%, transparent 50%)" }} />
        {/* Rotating shimmer */}
        <div className="absolute inset-[-10%] rounded-full opacity-30"
          style={{
            background: `conic-gradient(from 0deg at 50% 50%, transparent 0deg, ${colors.from}60 120deg, transparent 240deg)`,
            animation: "spin 6s linear infinite",
          }} />
        {/* Inner depth */}
        <div className="absolute inset-0 rounded-full"
          style={{ background: "radial-gradient(circle at 70% 75%, rgba(0,0,0,0.4) 0%, transparent 60%)" }} />
      </div>
    </div>
  );
}

import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Home, MessageSquare, Mic, Camera, BarChart2, Settings, Cpu, History } from "lucide-react";
import { useGetProfile } from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface LayoutProps { children: ReactNode; }

const navItems = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/sessions", label: "Chat", icon: MessageSquare },
  { href: "/voice", label: "Voice", icon: Mic },
  { href: "/camera", label: "Camera", icon: Camera },
  { href: "/models", label: "Models", icon: Cpu },
  { href: "/analytics", label: "Progress", icon: BarChart2 },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MODE_COLORS: Record<string, string> = {
  child: "text-pink-400",
  teen: "text-cyan-400",
  student: "text-violet-400",
  pro: "text-emerald-400",
  learn: "text-blue-400",
  build: "text-purple-400",
  kids: "text-green-400",
};

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { data: profile } = useGetProfile();

  const SideNav = () => (
    <div className="flex flex-col h-full bg-sidebar/60 backdrop-blur-2xl border-r border-white/5 text-sidebar-foreground">
      <div className="p-6 pb-4">
        <h1 className="text-xl font-bold bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">Gemma-Sage</h1>
        <p className="text-xs text-muted-foreground mt-0.5">AI Learning OS</p>
      </div>
      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm ${isActive ? "bg-primary/15 text-primary font-medium shadow-sm" : "hover:bg-white/5 text-sidebar-foreground/60 hover:text-sidebar-foreground"}`}>
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      {profile && (
        <div className="p-4">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-3">
            <Avatar className="h-9 w-9 border border-primary/20 shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary text-sm">{profile.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{profile.name}</p>
              <p className={`text-xs capitalize ${MODE_COLORS[profile.activeMode] || "text-muted-foreground"}`}>
                {profile.activeMode} Mode {profile.xpPoints > 0 && `· ${profile.xpPoints} XP`}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-56 shrink-0">
        <SideNav />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative flex flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/8 via-background to-background pointer-events-none" />
        <div className="relative z-10 flex-1">
          {children}
        </div>

        {/* Mobile Bottom Nav */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-2xl border-t border-white/8 z-50">
          <div className="flex items-center justify-around px-2 py-2 pb-safe">
            {navItems.slice(0, 6).map((item) => {
              const isActive = location === item.href || location.startsWith(item.href + "/");
              return (
                <Link key={item.href} href={item.href}
                  className={`flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl transition-all min-w-0 ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  <item.icon className={`w-5 h-5 ${isActive ? "scale-110" : ""} transition-transform`} />
                  <span className="text-[10px] font-medium truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}

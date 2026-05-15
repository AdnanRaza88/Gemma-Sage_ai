import { useGetAnalyticsSummary, useGetLearningStreak } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar, Legend } from "recharts";
import { Flame, Clock, Brain, Target, Award } from "lucide-react";

export default function Analytics() {
  const { data: stats } = useGetAnalyticsSummary();
  const { data: streak } = useGetLearningStreak();

  // Mock data for charts since API doesn't provide granular time series
  const activityData = [
    { name: "Mon", minutes: 45 },
    { name: "Tue", minutes: 60 },
    { name: "Wed", minutes: 30 },
    { name: "Thu", minutes: 90 },
    { name: "Fri", minutes: 45 },
    { name: "Sat", minutes: 120 },
    { name: "Sun", minutes: 60 },
  ];

  const modeData = [
    { name: "Learn", value: 60, fill: "hsl(var(--primary))" },
    { name: "Build", value: 30, fill: "hsl(var(--secondary))" },
    { name: "Kids", value: 10, fill: "hsl(var(--accent))" },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pt-12 space-y-8 pb-24">
      <div>
        <h1 className="text-4xl font-serif font-bold mb-4">Cognitive Analytics</h1>
        <p className="text-muted-foreground text-lg">Track your learning progress and engagement patterns.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-orange-500/20 to-red-500/20 border-orange-500/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Flame className="w-6 h-6 text-orange-500" />
              </div>
              <span className="text-sm font-medium text-orange-500">Current</span>
            </div>
            <div className="text-4xl font-bold mb-1">{streak?.currentStreak || 0}</div>
            <div className="text-sm text-muted-foreground">Day learning streak</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border-blue-500/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Clock className="w-6 h-6 text-blue-500" />
              </div>
            </div>
            <div className="text-4xl font-bold mb-1">{stats?.totalMinutes || 0}</div>
            <div className="text-sm text-muted-foreground">Total minutes invested</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Brain className="w-6 h-6 text-purple-500" />
              </div>
            </div>
            <div className="text-4xl font-bold mb-1">{stats?.topicsExplored || 0}</div>
            <div className="text-sm text-muted-foreground">Unique topics explored</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-green-500/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                <Target className="w-6 h-6 text-green-500" />
              </div>
            </div>
            <div className="text-4xl font-bold mb-1 capitalize">{stats?.favoriteMode || "None"}</div>
            <div className="text-sm text-muted-foreground">Primary learning mode</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 bg-card/40 backdrop-blur-md border-white/5">
          <CardHeader>
            <CardTitle className="font-serif">Engagement Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}m`} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                <Bar dataKey="minutes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card/40 backdrop-blur-md border-white/5">
          <CardHeader>
            <CardTitle className="font-serif">Mode Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart cx="50%" cy="50%" innerRadius="30%" outerRadius="100%" barSize={20} data={modeData}>
                <RadialBar background dataKey="value" cornerRadius={10} />
                <Legend iconSize={10} layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: 'none', borderRadius: '8px' }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";
import { useGetProfile } from "@workspace/api-client-react";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import Home from "@/pages/home";
import Onboarding from "@/pages/onboarding";
import Chat from "@/pages/chat";
import Sessions from "@/pages/sessions";
import Models from "@/pages/models";
import History from "@/pages/history";
import Analytics from "@/pages/analytics";
import Settings from "@/pages/settings";
import Voice from "@/pages/voice";
import Camera from "@/pages/camera";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        if (error?.status === 404) return false;
        return failureCount < 1;
      },
      staleTime: 30_000,
    },
  },
});

function AppContent() {
  const [location, setLocation] = useLocation();
  const { data: profile, isLoading, isError } = useGetProfile();

  useEffect(() => {
    if (isLoading) return;
    if (location === "/") {
      if (isError || !profile) {
        setLocation("/onboarding");
      } else {
        setLocation("/home");
      }
    }
  }, [location, isLoading, isError, profile, setLocation]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 to-blue-500 opacity-60 blur-lg animate-pulse" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-400 to-blue-500" />
          </div>
          <Loader2 className="animate-spin w-6 h-6 text-primary" />
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/:rest*">
        <Layout>
          <Switch>
            <Route path="/home" component={Home} />
            <Route path="/chat/:conversationId" component={Chat} />
            <Route path="/sessions" component={Sessions} />
            <Route path="/voice" component={Voice} />
            <Route path="/camera" component={Camera} />
            <Route path="/models" component={Models} />
            <Route path="/history" component={History} />
            <Route path="/analytics" component={Analytics} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppContent />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

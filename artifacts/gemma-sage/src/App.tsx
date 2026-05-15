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
    return <div className="h-screen w-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;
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
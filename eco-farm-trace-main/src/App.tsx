import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Farmer from "./pages/Farmer";
import Distributor from "./pages/Distributor";
import Retailer from "./pages/Retailer";
import Consumer from "./pages/Consumer";
import Track from "./pages/Track";
import ProductJourney from "./pages/ProductJourney";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Header from "./components/Header";
import ErrorBoundary from "./components/ErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { useLanguage } from "@/lib/i18n";

const queryClient = new QueryClient();

const App = () => {
  // Sync language from the user's profile on app load if logged in
  const { setLanguage } = useLanguage();
  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const res = await supabase.from('profiles').select('language').eq('user_id', user.id).maybeSingle();
          if (res.data?.language) setLanguage(res.data.language as any);
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
      <BrowserRouter>
        <Header />
        <Toaster />
        <Sonner />
        <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/farmer" element={<Farmer />} />
          <Route path="/distributor" element={<Distributor />} />
          <Route path="/retailer" element={<Retailer />} />
          <Route path="/consumer" element={<Consumer />} />
          <Route path="/track" element={<Track />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/product/:id" element={<ProductJourney />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
}

export default App;

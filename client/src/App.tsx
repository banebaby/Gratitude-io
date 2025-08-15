import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useAuthPersistence } from "@/hooks/useAuthPersistence";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useEffect, useRef } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import SpiralLoader from "@/components/SpiralLoader";
import { cn } from "@/lib/utils";
import { NavigationProvider } from "@/contexts/NavigationContext";

import { createLazyComponent } from "@/components/LazyWrapper";
import { UnifiedNavigation } from "@/components/UnifiedNavigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthGate } from "@/components/AuthGate";

// Core pages (immediate load)
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import TipPage from "@/pages/tip-page";
import NotFound from "@/pages/not-found";

// Lazy-loaded pages (load on demand) - PRODUCTION STREAMLINED
const Home = createLazyComponent(() => import("@/pages/home"));
const UnifiedProfile = createLazyComponent(() => import("@/pages/unified-profile"));
const ProfileSetupRequired = createLazyComponent(() => import("@/pages/profile-setup-required"));

const Success = createLazyComponent(() => import("@/pages/success"));
const Checkout = createLazyComponent(() => import("@/pages/checkout"));
const Dashboard = createLazyComponent(() => import("@/pages/dashboard"));
const Analytics = createLazyComponent(() => import("@/pages/analytics"));
const QRGenerator = createLazyComponent(() => import("@/pages/qr-generator"));
const AccountSettings = createLazyComponent(() => import("@/pages/account-settings"));
const Pricing = createLazyComponent(() => import("@/pages/pricing"));
const Subscribe = createLazyComponent(() => import("@/pages/subscribe"));
const Approval = createLazyComponent(() => import("@/pages/approval"));
const TipManagement = createLazyComponent(() => import("@/pages/tip-management-clean"));
const PaymentSetup = createLazyComponent(() => import("@/pages/payment-setup"));
const QrLinks = createLazyComponent(() => import("@/pages/qr-links"));

function Router() {
  const [location] = useLocation();

  const isTipPage = location.startsWith('/u/');
  const isPublicPage = ['/', '/login', '/signup'].includes(location) || 
                      location.startsWith('/u/') || 
                      location.startsWith('/success') || 
                      location.startsWith('/checkout');

  return (
    <div className="min-h-screen relative">
      {/* Unified App Background */}
      <div className="app-background" />
      
      <Switch>
        {/* Public routes - no auth required */}
        <Route path="/" component={Landing} />
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route path="/u/:handle" component={TipPage} />
        <Route path="/success" component={Success} />
        <Route path="/checkout" component={Checkout} />
        
        {/* All protected routes wrapped in AuthGate */}
        <Route>
          {(params) => {
            // Check if this is a protected route
            const protectedPaths = ['/dashboard', '/analytics', '/qr-links', '/approval', 
                                  '/account-settings', '/profile', '/profile-setup', 
                                  '/profile-settings', '/subscribe', '/home', '/pricing'];
            
            const isProtectedRoute = protectedPaths.some(path => location.startsWith(path));
            
            if (!isProtectedRoute) {
              return <NotFound />;
            }
            
            return (
              <AuthGate>
                <ProtectedContent />
              </AuthGate>
            );
          }}
        </Route>
      </Switch>
    </div>
  );
}

function ProtectedContent() {
  const { isAuthenticated, isLoading, user } = useAuthPersistence();
  const [location] = useLocation();

  return (
    <>
      {/* Unified Navigation - responsive for all devices */}
      <UnifiedNavigation />
      
      {/* Main Content with responsive margins */}
      <div className="transition-all duration-300 pb-20 md:pb-0 md:ml-16">
        <Switch>
          <Route path="/home">
            <ProtectedRoute requireProfile={true}>
              <Dashboard />
            </ProtectedRoute>
          </Route>
          <Route path="/pricing" component={Pricing} />
          
          {/* Profile management - unified system */}
          <Route path="/profile-setup" component={ProfileSetupRequired} />
          <Route path="/profile-settings" component={UnifiedProfile} />
          <Route path="/profile" component={UnifiedProfile} />
          
          {/* Main feature pages - require profile setup completion */}
          <Route path="/dashboard">
            <ProtectedRoute requireProfile={true}>
              <Dashboard />
            </ProtectedRoute>
          </Route>
          
          {/* All main features require profile setup completion */}
          <Route path="/analytics">
            <ProtectedRoute requireProfile={true}>
              <Analytics />
            </ProtectedRoute>
          </Route>
          <Route path="/qr-links">
            <ProtectedRoute requireProfile={true}>
              <QrLinks />
            </ProtectedRoute>
          </Route>
          <Route path="/approval">
            <ProtectedRoute requireProfile={true}>
              <TipManagement />
            </ProtectedRoute>
          </Route>
          <Route path="/account-settings">
            <ProtectedRoute requireProfile={true}>
              <AccountSettings />
            </ProtectedRoute>
          </Route>
          
          {/* Other protected routes */}
          <Route path="/subscribe" component={Subscribe} />
        </Switch>
      </div>
    </>
  );
}

function App() {
  useEffect(() => {
    // Set dark mode class on document
    document.documentElement.classList.add('dark');
    
    // Add Neo-Glass background to body
    if (!document.querySelector('.app-background')) {
      const bgDiv = document.createElement('div');
      bgDiv.className = 'app-background';
      document.body.prepend(bgDiv);
    }

    // Enable smooth scroll behavior
    document.documentElement.style.scrollBehavior = 'smooth';
  }, []);

  return (
    <div className="dark min-h-screen">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <NavigationProvider>
            <Toaster />
            <Router />
          </NavigationProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </div>
  );
}

export default App;
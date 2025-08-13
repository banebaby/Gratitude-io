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
  const { isAuthenticated, isLoading, user } = useAuthPersistence();
  const { isPro } = useEntitlements();
  const [location] = useLocation();
  const prevLocationRef = useRef(location);

  // Simple location tracking without conflicting animations
  useEffect(() => {
    prevLocationRef.current = location;
  }, [location]);

  // Show overlay loading - no separate page
  const showOverlayLoader = isLoading;

  const isTipPage = location.startsWith('/u/');
  const showNavigation = isAuthenticated && !isTipPage;

  return (
    <div className="min-h-screen relative">
      {/* Unified App Background */}
      <div className="app-background" />
      
      {/* Unified Navigation - responsive for all devices */}
      {showNavigation && <UnifiedNavigation />}
      
      {/* Blur overlay during loading */}
      {showOverlayLoader && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-md" />
      )}
      
      {/* Main Content with responsive margins */}
      <div 
        className={cn(
          "transition-all duration-300",
          showNavigation ? "pb-20 md:pb-0 md:ml-16" : ""
        )}
      >
        <Switch>
          {/* Public routes - available to everyone */}
          <Route path="/">
            {isAuthenticated ? (
              <ProtectedRoute requireProfile={true}>
                <Dashboard />
              </ProtectedRoute>
            ) : (
              <Landing />
            )}
          </Route>
          <Route path="/login" component={Login} />
          <Route path="/signup" component={Signup} />
          
          {/* Public tip collection - no auth required */}
          <Route path="/u/:handle" component={TipPage} />
          <Route path="/success" component={Success} />
          <Route path="/checkout" component={Checkout} />
          
          {/* Auth-protected public pages */}
          {isAuthenticated ? (
            <>
              <Route path="/home">
                <ProtectedRoute requireProfile={true}>
                  <Dashboard />
                </ProtectedRoute>
              </Route>
              <Route path="/pricing" component={Pricing} />
            </>
          ) : (
            <>
              <Route path="/home">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/pricing">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
            </>
          )}
          
          {/* Protected routes - require authentication */}
          {isAuthenticated ? (
            <>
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
            </>
          ) : (
            <>
              {/* Redirect all protected routes to login for unauthenticated users */}
              <Route path="/dashboard">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/profile-setup">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/profile-settings">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/profile">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/analytics">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/qr-links">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/approval">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/account-settings">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
              <Route path="/subscribe">
                {() => {
                  window.location.href = '/login';
                  return null;
                }}
              </Route>
            </>
          )}
          
          {/* 404 fallback */}
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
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
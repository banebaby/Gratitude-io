import { Link, useLocation } from "wouter";
import { BarChart3, QrCode, CheckCircle, Settings, TrendingUp, Crown, LogOut, ChevronLeft, ChevronRight } from "lucide-react";
import logoImage from "@assets/IMG_6071_1754956819589.png";
import { useAuth } from "@/hooks/useAuth";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresAuth: boolean;
}

const navigationItems: NavigationItem[] = [
  { name: "Dashboard", href: "/", icon: BarChart3, requiresAuth: true },
  { name: "Analytics", href: "/analytics", icon: TrendingUp, requiresAuth: true },
  { name: "QR Codes", href: "/qr-links", icon: QrCode, requiresAuth: true },
  { name: "Tips", href: "/approval", icon: CheckCircle, requiresAuth: true },
  { name: "Settings", href: "/account-settings", icon: Settings, requiresAuth: true },
];

export function UnifiedNavigation() {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const { isPro } = useEntitlements();
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Responsive detection
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setIsCollapsed(false); // Mobile always expanded
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Auto-collapse on navigation (desktop only)
  useEffect(() => {
    if (!isMobile) {
      const timer = setTimeout(() => setIsCollapsed(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [location, isMobile]);

  // Don't render if not authenticated
  if (!isAuthenticated) return null;

  // Logout handler
  const handleLogout = async () => {
    queryClient.clear();
    localStorage.clear();
    sessionStorage.clear();
    
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.log('Logout error:', error);
    }
    
    // Clear cookies
    document.cookie.split(";").forEach(cookie => {
      const name = cookie.split("=")[0].trim();
      if (name) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      }
    });
    
    window.location.href = '/';
  };

  const visibleItems = navigationItems.filter(item => 
    !item.requiresAuth || isAuthenticated
  );

  // Mobile Navigation (Bottom)
  if (isMobile) {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50">
        <div className="relative mx-3 mb-3 rounded-3xl overflow-hidden">
          {/* Glass morphism background */}
          <div className="absolute inset-0 bg-black/25 backdrop-blur-3xl border border-white/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/15 via-transparent to-teal-500/15" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          
          <div className="relative px-4 py-3">
            <div className="flex justify-around items-center">
              {visibleItems.map((item) => {
                const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
                
                return (
                  <Link key={item.name} href={item.href}>
                    <div className={cn(
                      "flex flex-col items-center justify-center p-2 rounded-2xl transition-all duration-300 min-w-[60px]",
                      isActive 
                        ? "bg-emerald-500/25 border border-emerald-400/50 shadow-lg shadow-emerald-500/25" 
                        : "hover:bg-white/10 active:scale-95"
                    )}>
                      <div className={cn(
                        "w-6 h-6 rounded-xl flex items-center justify-center mb-1 transition-all duration-300",
                        isActive ? "bg-gradient-to-br from-emerald-400/40 to-teal-400/40" : ""
                      )}>
                        <item.icon className={cn(
                          "w-5 h-5 transition-all duration-300",
                          isActive ? "text-emerald-200" : "text-slate-300"
                        )} />
                      </div>
                      <span className={cn(
                        "text-xs font-medium transition-all duration-300",
                        isActive ? "text-emerald-200" : "text-slate-400"
                      )}>
                        {item.name}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
    );
  }

  // Desktop Navigation (Sidebar)
  return (
    <nav className={cn(
      "fixed top-0 left-0 h-full z-50 transition-all duration-300",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Glass morphism sidebar */}
      <div className="relative h-full">
        {/* Multi-layer glass background */}
        <div className="absolute inset-0 bg-black/30 backdrop-blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/50 via-slate-800/40 to-emerald-900/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/8 via-transparent to-teal-500/8" />
        <div className="absolute top-0 bottom-0 right-0 w-px bg-gradient-to-b from-transparent via-emerald-400/40 to-transparent" />
        
        <div className="relative h-full flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center justify-between">
              {!isCollapsed && (
                <div className="flex items-center gap-3">
                  <img src={logoImage} alt="Logo" className="w-8 h-8 rounded-lg" />
                  <span className="text-white font-semibold text-lg">Gratitude.io</span>
                </div>
              )}
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Pro Badge */}
          {!isCollapsed && (
            <div className="px-4 py-3">
              <Badge 
                className={cn(
                  "w-full justify-center transition-all duration-300",
                  isPro 
                    ? "bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-400/40 text-yellow-300" 
                    : "bg-slate-500/20 border-slate-400/40 text-slate-300"
                )}
              >
                <Crown className="w-3 h-3 mr-1" />
                {isPro ? "Pro Plan" : "Free Plan"}
              </Badge>
            </div>
          )}

          {/* Navigation Items */}
          <div className="flex-1 px-3 py-2 space-y-2">
            {visibleItems.map((item) => {
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              
              return (
                <Link key={item.name} href={item.href}>
                  <div className={cn(
                    "flex items-center gap-3 p-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                    isActive 
                      ? "bg-emerald-500/20 border border-emerald-400/30 shadow-lg shadow-emerald-500/20" 
                      : "hover:bg-white/10 hover:border-transparent border border-transparent"
                  )}>
                    {/* Active indicator */}
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-emerald-400 to-teal-400 rounded-r" />
                    )}
                    
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300",
                      isActive ? "bg-gradient-to-br from-emerald-400/30 to-teal-400/30" : "group-hover:bg-white/10"
                    )}>
                      <item.icon className={cn(
                        "w-5 h-5 transition-all duration-300",
                        isActive ? "text-emerald-300" : "text-slate-400 group-hover:text-slate-300"
                      )} />
                    </div>
                    
                    {!isCollapsed && (
                      <span className={cn(
                        "font-medium transition-all duration-300",
                        isActive ? "text-emerald-300" : "text-slate-400 group-hover:text-slate-300"
                      )}>
                        {item.name}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-white/10">
            <button
              onClick={handleLogout}
              className={cn(
                "flex items-center gap-3 w-full p-3 rounded-xl transition-all duration-300 hover:bg-red-500/20 hover:border-red-400/30 border border-transparent",
                isCollapsed ? "justify-center" : ""
              )}
            >
              <LogOut className="w-5 h-5 text-slate-400 hover:text-red-300 transition-colors" />
              {!isCollapsed && (
                <span className="text-slate-400 hover:text-red-300 transition-colors font-medium">
                  Logout
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
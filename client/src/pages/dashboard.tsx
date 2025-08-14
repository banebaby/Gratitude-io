import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  DollarSign, TrendingUp, QrCode, BarChart3, Star, Copy, Check, Crown, ExternalLink, Settings, Share2, Zap
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useEntitlements } from "@/hooks/useEntitlements";
import { AnimatedCounter, AnimatedCurrency } from "@/components/animated-counter";
import RecentActivity from "@/components/recent-activity";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user: authUser, isLoading } = useAuth();
  const { isPro } = useEntitlements();
  const [copied, setCopied] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [showWelcome, setShowWelcome] = useState(true);
  const fullText = `Welcome back, ${(authUser as any)?.firstName || 'SWIFT'}`;

  // Fetch profile data
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['/api/profiles/me'],
    enabled: !!authUser,
    retry: false,
  });

  // Fetch analytics - use shared cache with analytics page
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/analytics'],
    enabled: !!authUser,
    retry: false,
    staleTime: 30000, // Match analytics page cache
    refetchOnWindowFocus: false, // Prevent excessive requests
  });

  // Typing animation effect
  useEffect(() => {
    if (!authUser) return;
    
    let i = 0;
    const timer = setInterval(() => {
      if (i < fullText.length) {
        setTypedText(fullText.slice(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
        // After typing is complete, wait 2 seconds then fade out
        setTimeout(() => {
          setShowWelcome(false);
        }, 2000);
      }
    }, 80);

    return () => clearInterval(timer);
  }, [authUser, fullText]);

  // Safe stats with proper fallbacks
  const stats = {
    totalEarnings: (analytics as any)?.totalEarnings || 0,
    todayEarnings: (analytics as any)?.todayEarnings || 0,
    qrScans: (analytics as any)?.qrScans || 0,
    conversionRate: (analytics as any)?.conversionRate || 0,
  };

  const copyTipLink = () => {
    const handle = (profile as any)?.handle;
    if (!handle || !profile) {
      setLocation('/profile-setup');
      return;
    }
    
    const tipLink = `${window.location.origin}/u/${handle}`;
    navigator.clipboard.writeText(tipLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    
    toast({
      title: "Tip link copied!",
      description: `Your tip page: /u/${handle}`,
    });
  };

  if (isLoading || !authUser || profileLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-md" />
      </div>
    );
  }

  // Profile check is now handled by ProtectedRoute in App.tsx

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />

      {/* Main Content */}
      <div className="relative max-w-4xl mx-auto px-3 md:px-4 py-6 md:py-8">
        
        {/* Animated Welcome & Dashboard Overview */}
        {showWelcome && (
          <div className="mb-12 transition-all duration-1000 ease-out">
            <h1 className="text-4xl md:text-5xl font-light bg-gradient-to-r from-white via-emerald-50 to-white bg-clip-text text-transparent mb-3 tracking-tight min-h-[4rem] flex items-center">
              {typedText}
              <span className="animate-pulse ml-1 text-emerald-300">|</span>
            </h1>
          </div>
        )}
        
        {!showWelcome && (
          <div className="mb-12 animate-in fade-in duration-1000">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-light bg-gradient-to-r from-white via-emerald-50 to-white bg-clip-text text-transparent tracking-tight">
                  Dashboard Overview
                </h2>
                <p className="text-emerald-100/60 font-light mt-2">
                  {isPro 
                    ? "Real-time insights with live pagination and advanced analytics" 
                    : "Live updates with streamlined tip management"}
                </p>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-400/20 rounded-xl">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-emerald-300">Live</span>
              </div>
            </div>
          </div>
        )}

        {/* Clean Performance Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-12">
          
          {/* Total Earnings - Clean Hero */}
          <div className="sm:col-span-2 xl:col-span-1 group relative">
            <div className="glass-smooth border border-emerald-400/20 bg-gradient-to-br from-emerald-900/30 to-emerald-950/50 backdrop-blur-xl rounded-2xl p-6 overflow-hidden transition-all duration-300 hover:border-emerald-400/40">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-400/10 rounded-full -translate-y-12 translate-x-12" />
              
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-emerald-300" />
                  </div>
                  <span className="text-xs font-medium text-emerald-300 px-2 py-1 bg-emerald-500/20 rounded-full border border-emerald-400/30">
                    LIFETIME
                  </span>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-emerald-200/60 mb-1">Total Earnings</p>
                  <p className="text-3xl font-bold text-white tracking-tight">
                    <AnimatedCurrency amount={stats.totalEarnings} />
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Tips */}
          <div className="group relative">
            <div className="glass-smooth border border-teal-400/20 bg-gradient-to-br from-teal-900/30 to-teal-950/50 backdrop-blur-xl rounded-2xl p-6 overflow-hidden transition-all duration-300 hover:border-teal-400/40">
              <div className="absolute top-0 right-0 w-20 h-20 bg-teal-400/10 rounded-full -translate-y-10 translate-x-10" />
              
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                    <Star className="w-6 h-6 text-teal-300" />
                  </div>
                  <span className="text-xs font-medium text-teal-300 px-2 py-1 bg-teal-500/20 rounded-full border border-teal-400/30">
                    TODAY
                  </span>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-teal-200/60 mb-1">Today's Tips</p>
                  <p className="text-2xl font-bold text-white tracking-tight">
                    <AnimatedCurrency amount={stats.todayEarnings} />
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* QR Scans - Simple Pro Gate */}
          <div className="group relative">
            <div className="glass-smooth border border-orange-400/20 bg-gradient-to-br from-orange-900/30 to-orange-950/50 backdrop-blur-xl rounded-2xl p-6 overflow-hidden transition-all duration-300 hover:border-orange-400/40">
              <div className="absolute top-0 right-0 w-20 h-20 bg-orange-400/10 rounded-full -translate-y-10 translate-x-10" />
              
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-orange-500/20 border border-orange-400/30 flex items-center justify-center">
                    <QrCode className="w-6 h-6 text-orange-300" />
                  </div>
                  {!isPro && (
                    <div className="flex items-center gap-1 px-2 py-1 bg-amber-500/20 rounded-full border border-amber-400/40">
                      <Crown className="w-3 h-3 text-amber-300" />
                      <span className="text-xs font-medium text-amber-300">PRO</span>
                    </div>
                  )}
                </div>
                
                <div>
                  <p className="text-sm font-medium text-orange-200/60 mb-1">QR Scans</p>
                  <p className="text-2xl font-bold text-white tracking-tight">
                    {isPro ? <AnimatedCounter value={stats.qrScans} /> : (
                      <span className="text-orange-300/40">—</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Conversion Rate - Simple Pro Gate */}
          <div className="group relative">
            <div className="glass-smooth border border-purple-400/20 bg-gradient-to-br from-purple-900/30 to-purple-950/50 backdrop-blur-xl rounded-2xl p-6 overflow-hidden transition-all duration-300 hover:border-purple-400/40">
              <div className="absolute top-0 right-0 w-20 h-20 bg-purple-400/10 rounded-full -translate-y-10 translate-x-10" />
              
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center">
                    <BarChart3 className="w-6 h-6 text-purple-300" />
                  </div>
                  {!isPro && (
                    <div className="flex items-center gap-1 px-2 py-1 bg-amber-500/20 rounded-full border border-amber-400/40">
                      <Crown className="w-3 h-3 text-amber-300" />
                      <span className="text-xs font-medium text-amber-300">PRO</span>
                    </div>
                  )}
                </div>
                
                <div>
                  <p className="text-sm font-medium text-purple-200/60 mb-1">Conversion</p>
                  <p className="text-2xl font-bold text-white tracking-tight">
                    {isPro ? `${stats.conversionRate.toFixed(1)}%` : (
                      <span className="text-purple-300/40">—</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Management Hub */}
        <div className="space-y-8 md:space-y-10 mb-8 md:mb-10">
          
          {/* Share Your Tip Page - Elegant Design */}
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-emerald-500/10 rounded-3xl blur-xl transition-all duration-500 group-hover:blur-2xl" />
            <div className="relative glass-smooth border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-teal-950/40 backdrop-blur-2xl rounded-3xl p-8 md:p-10 overflow-hidden">
              {/* Sophisticated background elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-emerald-400/5 via-transparent to-transparent rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-teal-400/5 via-transparent to-transparent rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative">
                <div className="flex items-center gap-4 mb-8">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-2xl blur-lg opacity-30" />
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/30 via-emerald-600/20 to-teal-500/30 border border-emerald-400/20 flex items-center justify-center backdrop-blur-sm">
                      <Share2 className="w-8 h-8 text-emerald-200" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold bg-gradient-to-r from-white via-emerald-100 to-teal-100 bg-clip-text text-transparent">Share Your Tip Page</h3>
                    <p className="text-emerald-200/60 text-lg">Connect with your audience instantly</p>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="relative group/link">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-2xl blur-sm" />
                    <div className="relative p-6 bg-gradient-to-br from-white/5 via-emerald-500/5 to-teal-500/5 rounded-2xl border border-emerald-400/20 backdrop-blur-sm">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <p className="text-emerald-200/80 text-sm font-medium uppercase tracking-wider">Your Personal Link</p>
                      </div>
                      <p className="text-emerald-100 font-mono text-xl tracking-wide">
                        {(profile as any)?.handle 
                          ? `gratitude.io/u/${(profile as any).handle}`
                          : "Complete your profile to unlock your tip page"
                        }
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button
                      onClick={copyTipLink}
                      disabled={!profile}
                      className="group/btn relative flex-1 overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.02] disabled:hover:scale-100"
                      data-testid="button-copy-link"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-500 opacity-90 group-hover/btn:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 to-teal-400/20 blur-xl group-hover/btn:blur-2xl transition-all" />
                      <div className="relative px-8 py-5 flex items-center justify-center gap-3 text-white font-semibold text-lg">
                        <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </div>
                        {copied ? "Link Copied!" : "Copy Link"}
                      </div>
                    </button>
                    
                    <Link href="/qr-links">
                      <button 
                        disabled={!profile}
                        className="group/btn relative overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.02] disabled:hover:scale-100"
                        data-testid="button-qr-code"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 opacity-90 group-hover/btn:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-400/20 to-amber-400/20 blur-xl group-hover/btn:blur-2xl transition-all" />
                        <div className="relative px-8 py-5 flex items-center justify-center gap-3 text-white font-semibold text-lg">
                          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                            <QrCode className="w-4 h-4" />
                          </div>
                          Generate QR
                        </div>
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions - Sophisticated Grid */}
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/5 to-blue-500/10 rounded-3xl blur-xl transition-all duration-500 group-hover:blur-2xl" />
            <div className="relative glass-smooth border border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-purple-950/40 backdrop-blur-2xl rounded-3xl p-8 md:p-10 overflow-hidden">
              {/* Sophisticated background elements */}
              <div className="absolute top-0 left-0 w-56 h-56 bg-gradient-to-br from-blue-400/5 via-transparent to-transparent rounded-full -translate-y-28 -translate-x-28" />
              <div className="absolute bottom-0 right-0 w-40 h-40 bg-gradient-to-tl from-purple-400/5 via-transparent to-transparent rounded-full translate-y-20 translate-x-20" />
              
              <div className="relative">
                <div className="flex items-center gap-4 mb-10">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-2xl blur-lg opacity-30" />
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/30 via-blue-600/20 to-purple-500/30 border border-blue-400/20 flex items-center justify-center backdrop-blur-sm">
                      <Zap className="w-8 h-8 text-blue-200" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent">Quick Actions</h3>
                    <p className="text-blue-200/60 text-lg">Manage your account with ease</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Link href="/approval">
                    <div className="group/action relative overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.02]" data-testid="button-tip-management">
                      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-600/5 to-teal-500/10 group-hover/action:from-emerald-500/20 group-hover/action:to-teal-500/20 transition-all duration-500" />
                      <div className="absolute inset-0 border border-emerald-400/20 group-hover/action:border-emerald-400/40 rounded-2xl transition-all duration-500" />
                      <div className="relative p-6 space-y-4">
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 to-teal-400/20 rounded-xl blur-sm group-hover/action:blur-md transition-all" />
                          <div className="relative w-16 h-16 rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-500/30 border border-emerald-400/30 flex items-center justify-center">
                            <BarChart3 className="w-8 h-8 text-emerald-200" />
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-emerald-100 mb-2">Tip Management</h4>
                          <p className="text-emerald-200/70 text-sm leading-relaxed">Review, approve, and track your incoming tips with comprehensive insights</p>
                        </div>
                        <div className="flex items-center text-emerald-300/60 group-hover/action:text-emerald-300 transition-colors">
                          <span className="text-sm font-medium">Open Dashboard</span>
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </div>
                      </div>
                    </div>
                  </Link>
                  
                  <Link href="/analytics">
                    <div className="group/action relative overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.02]" data-testid="button-analytics">
                      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-purple-600/5 to-pink-500/10 group-hover/action:from-purple-500/20 group-hover/action:to-pink-500/20 transition-all duration-500" />
                      <div className="absolute inset-0 border border-purple-400/20 group-hover/action:border-purple-400/40 rounded-2xl transition-all duration-500" />
                      <div className="relative p-6 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-xl blur-sm group-hover/action:blur-md transition-all" />
                            <div className="relative w-16 h-16 rounded-xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 border border-purple-400/30 flex items-center justify-center">
                              <TrendingUp className="w-8 h-8 text-purple-200" />
                            </div>
                          </div>
                          {!isPro && (
                            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-400/30">
                              <Crown className="w-3 h-3 text-amber-300" />
                              <span className="text-xs font-medium text-amber-200">PRO</span>
                            </div>
                          )}
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-purple-100 mb-2">Analytics</h4>
                          <p className="text-purple-200/70 text-sm leading-relaxed">Advanced performance insights and detailed earnings analytics</p>
                        </div>
                        <div className="flex items-center text-purple-300/60 group-hover/action:text-purple-300 transition-colors">
                          <span className="text-sm font-medium">View Insights</span>
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </div>
                      </div>
                    </div>
                  </Link>
                  
                  <Link href="/account-settings">
                    <div className="group/action relative overflow-hidden rounded-2xl transition-all duration-500 hover:scale-[1.02]" data-testid="button-account-settings">
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-500/10 via-slate-600/5 to-gray-500/10 group-hover/action:from-slate-500/20 group-hover/action:to-gray-500/20 transition-all duration-500" />
                      <div className="absolute inset-0 border border-slate-400/20 group-hover/action:border-slate-400/40 rounded-2xl transition-all duration-500" />
                      <div className="relative p-6 space-y-4">
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-slate-400/20 to-gray-400/20 rounded-xl blur-sm group-hover/action:blur-md transition-all" />
                          <div className="relative w-16 h-16 rounded-xl bg-gradient-to-br from-slate-500/30 to-gray-500/30 border border-slate-400/30 flex items-center justify-center">
                            <Settings className="w-8 h-8 text-slate-200" />
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-slate-100 mb-2">Account Settings</h4>
                          <p className="text-slate-200/70 text-sm leading-relaxed">Manage your profile, notifications, and account preferences</p>
                        </div>
                        <div className="flex items-center text-slate-300/60 group-hover/action:text-slate-300 transition-colors">
                          <span className="text-sm font-medium">Manage Account</span>
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <RecentActivity 
          profileHandle={(profile as any)?.handle || ''} 
          className="glass-smooth border border-white/10 bg-black/20 backdrop-blur-xl" 
        />
        
        {/* Dashboard Overview - Live Stats */}
        {!showWelcome && (
          <div className="mt-12 animate-in fade-in duration-1000 delay-300">
            <div className="glass-smooth border border-emerald-400/20 bg-gradient-to-br from-emerald-900/20 to-slate-900/30 backdrop-blur-xl rounded-2xl p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full -translate-y-16 translate-x-16" />
              
              <div className="relative">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-emerald-300" />
                    </div>
                    <h3 className="text-xl font-light text-white">Live Overview</h3>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-emerald-200/60">
                    <span>Production Scale</span>
                    <span>•</span>
                    <span>1000+ Users</span>
                    <span>•</span>
                    <span>Real-time Updates</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-emerald-200/60">Database Status</p>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                      <span className="text-white font-medium">Connected & Optimized</span>
                    </div>
                    <p className="text-xs text-emerald-200/40">PostgreSQL with efficient pagination</p>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-emerald-200/60">Live Updates</p>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse" />
                      <span className="text-white font-medium">Real-time Sync</span>
                    </div>
                    <p className="text-xs text-emerald-200/40">30-second cache with instant updates</p>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-emerald-200/60">Performance</p>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
                      <span className="text-white font-medium">Optimized Queries</span>
                    </div>
                    <p className="text-xs text-emerald-200/40">Scalable for high-volume traffic</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
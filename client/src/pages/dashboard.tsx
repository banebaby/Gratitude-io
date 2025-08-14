import { useState } from "react";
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
        
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-emerald-100 bg-clip-text text-transparent mb-2">
            Welcome back, {(authUser as any)?.firstName}
          </h1>
          <p className="text-gray-300">
            {isPro 
              ? "Professional tip management with advanced analytics" 
              : "Manage your tips and earnings"}
          </p>
        </div>

        {/* Sophisticated Performance Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 md:gap-8 mb-12 md:mb-14">
          
          {/* Total Earnings - Premium Hero Card */}
          <div className="sm:col-span-2 xl:col-span-1 group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 via-emerald-600/10 to-teal-500/20 rounded-3xl blur-xl transition-all duration-700 group-hover:blur-2xl" />
            <div className="relative glass-smooth border border-emerald-400/30 bg-gradient-to-br from-emerald-950/50 via-emerald-900/30 to-teal-950/50 backdrop-blur-2xl rounded-3xl p-8 md:p-10 overflow-hidden transition-all duration-500 group-hover:border-emerald-400/50">
              {/* Elegant background elements */}
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-emerald-300/8 via-transparent to-transparent rounded-full -translate-y-20 translate-x-20" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-teal-300/6 via-transparent to-transparent rounded-full translate-y-16 -translate-x-16" />
              
              <div className="relative space-y-6">
                <div className="flex items-center justify-between">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-2xl blur-lg opacity-40" />
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/40 via-emerald-600/30 to-teal-500/40 border border-emerald-300/30 flex items-center justify-center backdrop-blur-sm">
                      <DollarSign className="w-8 h-8 text-emerald-100" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400/30">
                    <TrendingUp className="w-3 h-3 text-emerald-300" />
                    <span className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">Lifetime</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-emerald-200/80 uppercase tracking-wider">Total Earnings</p>
                  <p className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-emerald-100 to-teal-100 bg-clip-text text-transparent">
                    <AnimatedCurrency amount={stats.totalEarnings} />
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Tips - Elegant Card */}
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-teal-500/15 to-cyan-500/15 rounded-3xl blur-lg transition-all duration-700 group-hover:blur-xl" />
            <div className="relative glass-smooth border border-teal-400/30 bg-gradient-to-br from-teal-950/40 via-cyan-900/30 to-teal-950/40 backdrop-blur-2xl rounded-3xl p-6 md:p-8 overflow-hidden transition-all duration-500 group-hover:border-teal-400/50">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-teal-300/8 via-transparent to-transparent rounded-full -translate-y-16 translate-x-16" />
              
              <div className="relative space-y-5">
                <div className="flex items-center justify-between">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-teal-400 to-cyan-400 rounded-xl blur-md opacity-30" />
                    <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500/40 to-cyan-500/40 border border-teal-300/30 flex items-center justify-center">
                      <Star className="w-6 h-6 text-teal-200" />
                    </div>
                  </div>
                  <div className="px-2 py-1 rounded-full bg-gradient-to-r from-teal-500/25 to-cyan-500/25 border border-teal-400/30">
                    <span className="text-xs font-semibold text-teal-200 uppercase tracking-wider">Today</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-teal-200/80 uppercase tracking-wider">Today's Tips</p>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    <AnimatedCurrency amount={stats.todayEarnings} />
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* QR Scans - Pro Gated Beauty */}
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/15 to-amber-500/15 rounded-3xl blur-lg transition-all duration-700 group-hover:blur-xl" />
            <div className="relative glass-smooth border border-orange-400/30 bg-gradient-to-br from-orange-950/40 via-amber-900/30 to-orange-950/40 backdrop-blur-2xl rounded-3xl p-6 md:p-8 overflow-hidden transition-all duration-500 group-hover:border-orange-400/50">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-300/8 via-transparent to-transparent rounded-full -translate-y-16 translate-x-16" />
              
              <div className="relative space-y-5">
                <div className="flex items-center justify-between">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-amber-400 rounded-xl blur-md opacity-30" />
                    <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/40 to-amber-500/40 border border-orange-300/30 flex items-center justify-center">
                      <QrCode className="w-6 h-6 text-orange-200" />
                    </div>
                  </div>
                  <div className="px-2 py-1 rounded-full bg-gradient-to-r from-orange-500/25 to-amber-500/25 border border-orange-400/30">
                    <span className="text-xs font-semibold text-orange-200 uppercase tracking-wider">Scans</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-orange-200/80 uppercase tracking-wider">QR Scans</p>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    {isPro ? <AnimatedCounter value={stats.qrScans} /> : '• • •'}
                  </p>
                </div>
                
                {!isPro && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-black/40 via-black/30 to-black/40 backdrop-blur-md rounded-3xl transition-all duration-500">
                    <div className="text-center p-4">
                      <div className="relative mb-3">
                        <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-xl blur-lg opacity-50" />
                        <div className="relative w-12 h-12 bg-gradient-to-br from-amber-500/40 to-yellow-500/40 border border-amber-400/50 rounded-xl flex items-center justify-center mx-auto">
                          <Crown className="w-6 h-6 text-amber-200" />
                        </div>
                      </div>
                      <p className="text-sm font-semibold text-amber-200 uppercase tracking-wider">Pro Feature</p>
                      <p className="text-xs text-amber-300/80 mt-1">Upgrade to unlock</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Conversion Rate - Pro Gated Beauty */}
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/15 to-pink-500/15 rounded-3xl blur-lg transition-all duration-700 group-hover:blur-xl" />
            <div className="relative glass-smooth border border-purple-400/30 bg-gradient-to-br from-purple-950/40 via-pink-900/30 to-purple-950/40 backdrop-blur-2xl rounded-3xl p-6 md:p-8 overflow-hidden transition-all duration-500 group-hover:border-purple-400/50">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-300/8 via-transparent to-transparent rounded-full -translate-y-16 translate-x-16" />
              
              <div className="relative space-y-5">
                <div className="flex items-center justify-between">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 rounded-xl blur-md opacity-30" />
                    <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/40 to-pink-500/40 border border-purple-300/30 flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-purple-200" />
                    </div>
                  </div>
                  <div className="px-2 py-1 rounded-full bg-gradient-to-r from-purple-500/25 to-pink-500/25 border border-purple-400/30">
                    <span className="text-xs font-semibold text-purple-200 uppercase tracking-wider">Rate</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-purple-200/80 uppercase tracking-wider">Conversion</p>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    {isPro ? `${stats.conversionRate.toFixed(1)}%` : '• • •'}
                  </p>
                </div>
                
                {!isPro && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-black/40 via-black/30 to-black/40 backdrop-blur-md rounded-3xl transition-all duration-500">
                    <div className="text-center p-4">
                      <div className="relative mb-3">
                        <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-xl blur-lg opacity-50" />
                        <div className="relative w-12 h-12 bg-gradient-to-br from-amber-500/40 to-yellow-500/40 border border-amber-400/50 rounded-xl flex items-center justify-center mx-auto">
                          <Crown className="w-6 h-6 text-amber-200" />
                        </div>
                      </div>
                      <p className="text-sm font-semibold text-amber-200 uppercase tracking-wider">Pro Feature</p>
                      <p className="text-xs text-amber-300/80 mt-1">Upgrade to unlock</p>
                    </div>
                  </div>
                )}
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
      </div>
    </div>
  );
}
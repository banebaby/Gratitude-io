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

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-10">
          {/* Total Earnings - Hero Stat */}
          <div className="sm:col-span-2 xl:col-span-1 glass-smooth border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 to-teal-500/10 p-6 md:p-7 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full -translate-y-16 translate-x-16" />
            <div className="relative">
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-500/30 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-emerald-300" />
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 text-emerald-300" />
                  <span className="text-xs font-medium text-emerald-200">Lifetime</span>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-emerald-100/80">Total Earnings</p>
                <p className="text-3xl md:text-4xl font-bold text-white">
                  <AnimatedCurrency amount={stats.totalEarnings} />
                </p>
              </div>
            </div>
          </div>

          {/* Today's Tips */}
          <div className="glass-smooth border border-teal-500/30 bg-gradient-to-br from-teal-500/15 to-cyan-500/10 p-5 md:p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-teal-400/5 rounded-full -translate-y-12 translate-x-12" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-500/30 to-cyan-500/30 flex items-center justify-center">
                  <Star className="w-5 h-5 text-teal-300" />
                </div>
                <span className="text-xs bg-teal-500/20 text-teal-200 px-2 py-1 rounded-full font-medium">Today</span>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-teal-100/80">Today's Tips</p>
                <p className="text-2xl font-bold text-white">
                  <AnimatedCurrency amount={stats.todayEarnings} />
                </p>
              </div>
            </div>
          </div>

          {/* QR Scans - Pro Feature */}
          <div className="glass-smooth border border-orange-500/30 bg-gradient-to-br from-orange-500/15 to-amber-500/10 p-5 md:p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-orange-400/5 rounded-full -translate-y-12 translate-x-12" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500/30 to-amber-500/30 flex items-center justify-center">
                  <QrCode className="w-5 h-5 text-orange-300" />
                </div>
                <span className="text-xs bg-orange-500/20 text-orange-200 px-2 py-1 rounded-full font-medium">Scans</span>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-orange-100/80">QR Scans</p>
                <p className="text-2xl font-bold text-white">
                  {isPro ? <AnimatedCounter value={stats.qrScans} /> : '• • •'}
                </p>
              </div>
              {!isPro && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm rounded-lg">
                  <div className="text-center text-orange-300">
                    <Crown className="w-5 h-5 mx-auto mb-1" />
                    <div className="text-xs font-medium">Pro Only</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Conversion Rate - Pro Feature */}
          <div className="glass-smooth border border-purple-500/30 bg-gradient-to-br from-purple-500/15 to-pink-500/10 p-5 md:p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-400/5 rounded-full -translate-y-12 translate-x-12" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-purple-300" />
                </div>
                <span className="text-xs bg-purple-500/20 text-purple-200 px-2 py-1 rounded-full font-medium">Rate</span>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-purple-100/80">Conversion</p>
                <p className="text-2xl font-bold text-white">
                  {isPro ? `${stats.conversionRate.toFixed(1)}%` : '• • •'}
                </p>
              </div>
              {!isPro && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm rounded-lg">
                  <div className="text-center text-purple-300">
                    <Crown className="w-5 h-5 mx-auto mb-1" />
                    <div className="text-xs font-medium">Pro Only</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Professional Action Center */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 mb-8 md:mb-10">
          
          {/* Share Your Tip Page - Enhanced */}
          <div className="lg:col-span-2 glass-smooth border border-white/15 bg-gradient-to-br from-black/30 to-slate-900/30 backdrop-blur-xl p-6 md:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/5 rounded-full -translate-y-20 translate-x-20" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
                  <Share2 className="w-6 h-6 text-emerald-300" />
                </div>
                <h3 className="text-2xl font-bold text-white">Share Your Tip Page</h3>
              </div>
              
              <div className="space-y-5">
                <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-gray-300 text-sm mb-2">Your Personal Tip Link</p>
                  <p className="text-emerald-300 font-mono text-lg">
                    {(profile as any)?.handle 
                      ? `gratitude.io/u/${(profile as any).handle}`
                      : "Complete your profile to get your tip page link"
                    }
                  </p>
                </div>
                
                <div className="flex gap-4">
                  <button
                    onClick={copyTipLink}
                    disabled={!profile}
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-3 hover:shadow-lg hover:shadow-emerald-500/25 hover:scale-[1.02]"
                    data-testid="button-copy-link"
                  >
                    {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                    {copied ? "Copied!" : "Copy Link"}
                  </button>
                  
                  <Link href="/qr-links">
                    <button 
                      disabled={!profile}
                      className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 flex items-center gap-3 hover:shadow-lg hover:shadow-orange-500/25 hover:scale-[1.02]"
                      data-testid="button-qr-code"
                    >
                      <QrCode className="w-5 h-5" />
                      Generate QR
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Management Center */}
          <div className="glass-smooth border border-white/15 bg-gradient-to-br from-black/30 to-slate-900/30 backdrop-blur-xl p-6 md:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -translate-y-16 translate-x-16" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-blue-300" />
                </div>
                <h3 className="text-2xl font-bold text-white">Quick Actions</h3>
              </div>
              
              <div className="space-y-5">
                <Link href="/approval">
                  <button className="group w-full flex items-center gap-4 p-5 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/30 rounded-2xl hover:from-emerald-500/20 hover:to-teal-500/20 hover:border-emerald-400/50 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/20 hover:scale-[1.02]" data-testid="button-tip-management">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-500/30 flex items-center justify-center group-hover:from-emerald-400/40 group-hover:to-teal-400/40 transition-all duration-300">
                      <BarChart3 className="w-7 h-7 text-emerald-200" />
                    </div>
                    <div className="flex-1 text-left">
                      <h4 className="text-white font-semibold text-lg mb-1">Tip Management</h4>
                      <p className="text-gray-400 text-sm">Review and approve tips</p>
                    </div>
                    <ExternalLink className="w-5 h-5 text-gray-500 group-hover:text-emerald-300 transition-colors" />
                  </button>
                </Link>
                
                <Link href="/analytics">
                  <button className="group w-full flex items-center gap-4 p-5 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-2xl hover:from-purple-500/20 hover:to-pink-500/20 hover:border-purple-400/50 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/20 hover:scale-[1.02]" data-testid="button-analytics">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center group-hover:from-purple-400/40 group-hover:to-pink-400/40 transition-all duration-300">
                      <TrendingUp className="w-7 h-7 text-purple-200" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-white font-semibold text-lg">Analytics</h4>
                        {!isPro && <Crown className="w-4 h-4 text-amber-400" />}
                      </div>
                      <p className="text-gray-400 text-sm">Performance insights</p>
                    </div>
                    <ExternalLink className="w-5 h-5 text-gray-500 group-hover:text-purple-300 transition-colors" />
                  </button>
                </Link>
                
                <Link href="/account-settings">
                  <button className="group w-full flex items-center gap-4 p-5 bg-gradient-to-r from-slate-500/10 to-gray-500/10 border border-slate-500/30 rounded-2xl hover:from-slate-500/20 hover:to-gray-500/20 hover:border-slate-400/50 transition-all duration-300 hover:shadow-xl hover:shadow-slate-500/20 hover:scale-[1.02]" data-testid="button-account-settings">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-slate-500/30 to-gray-500/30 flex items-center justify-center group-hover:from-slate-400/40 group-hover:to-gray-400/40 transition-all duration-300">
                      <Settings className="w-7 h-7 text-slate-200" />
                    </div>
                    <div className="flex-1 text-left">
                      <h4 className="text-white font-semibold text-lg mb-1">Account Settings</h4>
                      <p className="text-gray-400 text-sm">Manage your account</p>
                    </div>
                    <ExternalLink className="w-5 h-5 text-gray-500 group-hover:text-slate-300 transition-colors" />
                  </button>
                </Link>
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
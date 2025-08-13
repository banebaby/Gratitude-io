import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  DollarSign, TrendingUp, QrCode, BarChart3, Star, Copy, Check, Crown, ExternalLink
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

  // Fetch analytics with proper refresh intervals for live updates
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/analytics'],
    enabled: !!authUser,
    retry: false,
    refetchInterval: 5000, // Refresh every 5 seconds for live dashboard
    staleTime: 2000, // Consider data stale after 2 seconds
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

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
          {/* Total Earnings */}
          <div className="glass-smooth border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-4 md:p-5">
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="w-8 h-8 text-emerald-400" />
              <TrendingUp className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-emerald-100">Total Earnings</p>
              <p className="text-2xl font-bold text-white">
                <AnimatedCurrency amount={stats.totalEarnings} />
              </p>
            </div>
          </div>

          {/* Today's Tips */}
          <div className="glass-smooth border border-teal-500/20 bg-gradient-to-br from-teal-500/10 to-cyan-500/5 p-4 md:p-5">
            <div className="flex items-center justify-between mb-4">
              <Star className="w-8 h-8 text-teal-400" />
              <span className="text-xs bg-teal-500/20 text-teal-300 px-2 py-1 rounded-full">Today</span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-teal-100">Today's Tips</p>
              <p className="text-2xl font-bold text-white">
                <AnimatedCurrency amount={stats.todayEarnings} />
              </p>
            </div>
          </div>

          {/* QR Scans - Pro Feature */}
          <div className="glass-smooth border border-orange-500/20 bg-gradient-to-br from-orange-500/10 to-amber-500/5 p-4 md:p-5 relative">
            <div className="flex items-center justify-between mb-4">
              <QrCode className="w-8 h-8 text-orange-400" />
              <span className="text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full">Scans</span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-orange-100">QR Scans</p>
              <p className={`text-2xl font-bold text-white ${!isPro ? 'blur-sm' : ''}`}>
                <AnimatedCounter value={stats.qrScans} />
              </p>
            </div>
            {!isPro && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-orange-300">
                  <Crown className="w-5 h-5 mx-auto mb-1" />
                  <div className="text-xs font-medium">Pro Only</div>
                </div>
              </div>
            )}
          </div>

          {/* Conversion Rate - Pro Feature */}
          <div className="glass-smooth border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-pink-500/5 p-4 md:p-5 relative">
            <div className="flex items-center justify-between mb-4">
              <BarChart3 className="w-8 h-8 text-purple-400" />
              <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-1 rounded-full">Success</span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-purple-100">Tip Success Rate</p>
              <p className={`text-2xl font-bold text-white ${!isPro ? 'blur-sm' : ''}`}>
                {stats.conversionRate?.toFixed(1) || '0.0'}%
              </p>
            </div>
            {!isPro && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-purple-300">
                  <Crown className="w-5 h-5 mx-auto mb-1" />
                  <div className="text-xs font-medium">Pro Only</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Actions - Simplified */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-8">
          
          {/* Share Your Tip Page */}
          <div className="glass-smooth border border-white/10 bg-black/20 backdrop-blur-xl p-4 md:p-5">
            <h3 className="text-xl font-semibold text-white mb-4">Share Your Tip Page</h3>
            <div className="space-y-4">
              <p className="text-gray-300 text-sm">
                {(profile as any)?.handle 
                  ? `Your tip page: /u/${(profile as any).handle}`
                  : "Complete your profile to get your tip page link"
                }
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={copyTipLink}
                  disabled={!profile}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied!" : "Copy Link"}
                </button>
                
                <Link href="/qr-links">
                  <button 
                    disabled={!profile}
                    className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-all flex items-center gap-2"
                  >
                    <QrCode className="w-4 h-4" />
                    QR Code
                  </button>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Management */}
          <div className="glass-smooth border border-white/10 bg-black/20 backdrop-blur-xl p-4 md:p-5">
            <h3 className="text-xl font-semibold text-white mb-4">Quick Management</h3>
            <div className="space-y-3">
              
              <Link href="/approval">
                <button className="w-full flex items-center justify-between p-3 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-lg hover:from-emerald-500/20 hover:to-teal-500/20 transition-all">
                  <span className="text-white font-medium">Tip Management</span>
                  <ExternalLink className="w-4 h-4 text-gray-400" />
                </button>
              </Link>
              
              <Link href="/analytics">
                <button className="w-full flex items-center justify-between p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg hover:from-purple-500/20 hover:to-pink-500/20 transition-all">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium">Analytics</span>
                    {!isPro && <Crown className="w-4 h-4 text-amber-400" />}
                  </div>
                  <ExternalLink className="w-4 h-4 text-gray-400" />
                </button>
              </Link>
              
              <Link href="/account-settings">
                <button className="w-full flex items-center justify-between p-3 bg-gradient-to-r from-slate-500/10 to-gray-500/10 border border-slate-500/20 rounded-lg hover:from-slate-500/20 hover:to-gray-500/20 transition-all">
                  <span className="text-white font-medium">Account Settings</span>
                  <ExternalLink className="w-4 h-4 text-gray-400" />
                </button>
              </Link>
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
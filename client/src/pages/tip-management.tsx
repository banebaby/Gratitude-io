import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from 'wouter';
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/format";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import TipApprovalManager from "@/components/tip-approval-manager";
import { 
  DollarSign, 
  Star, 
  TrendingUp, 
  Users, 
  CheckCircle,
  Clock,
  Download,
  Zap,
  Heart,
  Gift,
  Crown,
  Send,
  Mail,
  Phone
} from "lucide-react";

interface Tip {
  id: string;
  amount: number;
  currency: string;
  message?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerContactType?: 'email' | 'phone';
  reminderSentAt?: string;
  reminderCount?: number;
  paymentMethod: string;
  rating?: number;
  reviewText?: string;
}

export default function TipManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedTips, setSelectedTips] = useState<string[]>([]);

  // Get profile for handle
  const { data: profile } = useQuery<{ handle: string; id: string; displayName: string }>({
    queryKey: ['/api/profiles/me'],
    enabled: !!user,
  });

  // Get tips data
  const { data: tips = [], isLoading: tipsLoading } = useQuery<Tip[]>({
    queryKey: ['/api/tips/recent', profile?.handle],
    enabled: !!profile?.handle,
  });

  // Get approval stats - refresh automatically when tips are approved/rejected
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['/api/tips/approval/stats', profile?.handle],
    enabled: !!profile?.handle,
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  // Bulk approval mutation
  const bulkApproveMutation = useMutation({
    mutationFn: async (tipIds: string[]) => {
      return Promise.all(
        tipIds.map(id => apiRequest('PUT', `/api/tips/${id}/approve`))
      );
    },
    onSuccess: () => {
      // Invalidate ALL relevant queries for real-time dashboard updates
      queryClient.invalidateQueries({ queryKey: ['/api/tips'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/approval/stats', profile?.handle] });
      refetchStats(); // Force immediate refresh of stats
      queryClient.invalidateQueries({ queryKey: ['/api/profiles/me'] });
      setSelectedTips([]);
      toast({
        title: "Tips approved!",
        description: `${selectedTips.length} tips approved successfully.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Approval failed",
        description: error.message || "Failed to approve tips",
        variant: "destructive",
      });
    }
  });

  // Filter tips
  const filteredTips = tips.filter((tip) => {
    if (filter === 'all') return true;
    return tip.status === filter;
  });

  // Stats calculations with proper number handling
  const totalEarnings = tips.reduce((sum, tip) => {
    if (tip.status === 'approved') {
      const amount = typeof tip.amount === 'string' ? parseFloat(tip.amount) : tip.amount;
      return sum + (isNaN(amount) ? 0 : amount);
    }
    return sum;
  }, 0);
  
  // Fix pending count to show tips awaiting approval
  const pendingCount = tips.filter((tip) => tip.status === 'pending').length;
  const avgRating = tips.filter((tip) => tip.rating).length > 0 
    ? tips.filter((tip) => tip.rating).reduce((sum, tip) => sum + (tip.rating || 0), 0) / tips.filter((tip) => tip.rating).length
    : 0;

  if (tipsLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="relative flex items-center justify-center min-h-screen p-4">
          <div className="glass-smooth p-8 max-w-md w-full text-center">

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Content */}
      <div className="relative min-h-screen p-3 md:p-4">
        <div className="max-w-4xl mx-auto pt-6 md:pt-8 space-y-6 md:space-y-8">
          {/* Hero Header */}
          <div className="text-center space-y-6 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/10 via-teal-400/10 to-cyan-400/10 blur-3xl -z-10" />
            
            <div className="relative">
              <div className="inline-flex items-center gap-4 mb-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/25">
                    <DollarSign className="w-10 h-10 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                    <Crown className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-left">
                  <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-emerald-100 to-teal-100 bg-clip-text text-transparent">
                    Tip Management
                  </h1>
                  <p className="text-emerald-300 font-medium text-lg mt-1">
                    Your earning command center
                  </p>
                </div>
              </div>
            </div>
            
            <p className="text-slate-300 max-w-3xl mx-auto leading-relaxed text-lg">
              Monitor, approve, and maximize your tip earnings with real-time analytics and professional management tools.
            </p>
          </div>

          {/* Stats Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Total Earnings */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <DollarSign className="w-8 h-8 text-emerald-400" />
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                    Total
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    ${(totalEarnings || 0).toFixed(2)}
                  </p>
                  <p className="text-sm text-slate-400">Total approved earnings</p>
                </div>
              </div>
            </div>

            {/* Pending Tips */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-yellow-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <Clock className="w-8 h-8 text-yellow-400" />
                  <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                    Pending
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    {pendingCount}
                  </p>
                  <p className="text-sm text-slate-400">Awaiting approval</p>
                </div>
              </div>
            </div>

            {/* Total Tips */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <TrendingUp className="w-8 h-8 text-blue-400" />
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                    Total
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    {tips.length}
                  </p>
                  <p className="text-sm text-slate-400">Total tips received</p>
                </div>
              </div>
            </div>

            {/* Average Rating */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <Star className="w-8 h-8 text-purple-400" />
                  <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                    Rating
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    {avgRating.toFixed(1)}
                  </p>
                  <p className="text-sm text-slate-400">Average customer rating</p>
                </div>
              </div>
            </div>
          </div>

          {/* Control Panel */}
          <div className="glass-smooth p-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 text-center lg:text-left flex-1">
                <h2 className="text-2xl font-bold text-white flex items-center justify-center lg:justify-start gap-3">
                  <DollarSign className="w-8 h-8 text-emerald-400" />
                  Recent Tips
                </h2>
                <p className="text-slate-400">Manage and approve your incoming tips</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {/* Filter Buttons */}
                <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1.5">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilter(status)}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
                        filter === status
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {status === 'pending' ? 'Started' : status === 'rejected' ? 'Rejected' : status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Export Actions */}
                <Button
                  onClick={() => setLocation('/analytics')}
                  variant="outline"
                  className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  View Analytics
                </Button>
              </div>
            </div>
          </div>

          {/* Integrated Tip Approval Manager */}
          <div className="glass-smooth p-4 md:p-6">
            <TipApprovalManager profileHandle={profile?.handle || ""} />
          </div>

          {/* Quick Actions Footer */}
          <div className="glass-smooth p-8 text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
              <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-emerald-500/25 transition-all duration-200">
                <Download className="w-5 h-5 mr-3" />
                Export Tips Report
              </Button>
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/10 px-6 py-3 rounded-xl hover:border-white/40 transition-all duration-200">
                <Zap className="w-5 h-5 mr-3" />
                Auto-Approve Settings
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
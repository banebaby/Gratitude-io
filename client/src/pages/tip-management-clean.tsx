import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from 'wouter';
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/format";
import { format } from 'date-fns';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  DollarSign, 
  Star, 
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  CreditCard,
  MessageSquare,
  AlertCircle,
  Send
} from "lucide-react";

interface Tip {
  id: string;
  amount: string;
  currency: string;
  customerName?: string;
  paymentMethod: string;
  status: string;
  verificationStatus: string;
  createdAt: string;
  note?: string;
  rating?: number;
  reviewText?: string;
  // Reminder functionality fields
  tipperPhoneE164?: string;
  tipperEmail?: string;
  tipperOptIn?: boolean;
  tipperName?: string;
  reminderSentAt?: string;
  reminderCount?: number;
}

interface ApprovalStats {
  totalPendingReview: number;
  totalApproved: number;
  totalRejected: number;
  approvedAmount: number;
  pendingAmount: number;
}

export default function TipManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [processingTip, setProcessingTip] = useState<string | null>(null);

  // Get profile
  const { data: profile } = useQuery<{ handle: string; id: string; displayName: string }>({
    queryKey: ['/api/profiles/me'],
    enabled: !!user,
  });

  // Get pending tips
  const { data: pendingTips = [], isLoading: tipsLoading, refetch: refetchTips } = useQuery<Tip[]>({
    queryKey: ['/api/tips/approval', profile?.handle],
    enabled: !!profile?.handle,
    refetchInterval: 5000,
  });

  // Get stats
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<ApprovalStats>({
    queryKey: ['/api/tips/approval/stats', profile?.handle],
    enabled: !!profile?.handle,
    refetchInterval: 5000,
  });

  // Approve tip mutation
  const approveMutation = useMutation({
    mutationFn: async (tipId: string) => {
      const response = await fetch(`/api/tips/${tipId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ verificationNotes: 'Approved by user' })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to approve tip');
      }
      
      return response.json();
    },
    onMutate: (tipId) => {
      setProcessingTip(tipId);
    },
    onSuccess: () => {
      toast({
        title: "Tip Approved",
        description: "The tip has been approved and added to your earnings.",
      });
      
      // Refresh data and force analytics update
      refetchTips();
      refetchStats(); 
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.refetchQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/recent'] });
    },
    onError: (error: any) => {
      toast({
        title: "Approval Failed",
        description: error.message || "Could not approve the tip. Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setProcessingTip(null);
    }
  });

  // Reject tip mutation
  const rejectMutation = useMutation({
    mutationFn: async (tipId: string) => {
      const response = await fetch(`/api/tips/${tipId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ rejectionReason: 'Rejected by user' })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to reject tip');
      }
      
      return response.json();
    },
    onMutate: (tipId) => {
      setProcessingTip(tipId);
    },
    onSuccess: () => {
      toast({
        title: "Tip Rejected",
        description: "The tip has been rejected and removed.",
        variant: "destructive",
      });
      
      // Refresh data and force analytics update
      refetchTips();
      refetchStats();
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.refetchQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/recent'] });
    },
    onError: (error: any) => {
      toast({
        title: "Rejection Failed",
        description: error.message || "Could not reject the tip. Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setProcessingTip(null);
    }
  });

  // Reminder mutation
  const reminderMutation = useMutation({
    mutationFn: async (tipId: string) => {
      const response = await fetch(`/api/tips/${tipId}/remind`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send reminder');
      }
      
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Reminder Sent",
        description: `${data.method} reminder sent to ${data.sentTo}`,
      });
      
      // Refresh data
      refetchTips();
      refetchStats();
    },
    onError: (error: any) => {
      toast({
        title: "Reminder Failed",
        description: error.message || "Could not send reminder. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Reminder button gating logic
  const canRemind = (tip: Tip) => {
    if (tip.status !== 'pending' && tip.verificationStatus !== 'pending') return false;
    if (!tip.tipperOptIn) return false;
    if (!tip.tipperPhoneE164) return false;
    const count = tip.reminderCount ?? 0;
    if (count >= 2) return false;
    if (!tip.reminderSentAt) return true;
    return (Date.now() - new Date(tip.reminderSentAt).getTime()) >= 24*60*60*1000;
  };

  const reminderWhy = (tip: Tip) => {
    if (tip.status !== 'pending' && tip.verificationStatus !== 'pending') return 'Only pending tips can be reminded';
    if (!tip.tipperOptIn) return 'Tipper did not opt-in to SMS';
    if (!tip.tipperPhoneE164) return 'Missing phone number';
    const count = tip.reminderCount ?? 0;
    if (count >= 2) return 'Max 2 reminders reached';
    return 'Available again after 24 hours';
  };

  if (tipsLoading || statsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading tip management...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20">
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md w-full mx-4">
            <CardContent className="p-8 text-center">
              <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Profile Required</h2>
              <p className="text-slate-600 mb-6">Please set up your profile to manage tips.</p>
              <Button onClick={() => setLocation('/profile')}>
                Set Up Profile
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20">
      <div className="container mx-auto p-4 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Tip Management</h1>
          <p className="text-slate-400">Review and manage your pending tips</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800/50 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-8 w-8 text-yellow-400" />
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                  Pending
                </Badge>
              </div>
              <div className="text-2xl font-bold text-white">
                {stats?.totalPendingReview || 0}
              </div>
              <p className="text-sm text-slate-400">Tips to review</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="h-8 w-8 text-cyan-400" />
                <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">
                  Amount
                </Badge>
              </div>
              <div className="text-2xl font-bold text-white">
                {formatCurrency(stats?.pendingAmount || 0)}
              </div>
              <p className="text-sm text-slate-400">Pending value</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle className="h-8 w-8 text-green-400" />
                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                  Approved
                </Badge>
              </div>
              <div className="text-2xl font-bold text-white">
                {stats?.totalApproved || 0}
              </div>
              <p className="text-sm text-slate-400">Total approved</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="h-8 w-8 text-emerald-400" />
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                  Earnings
                </Badge>
              </div>
              <div className="text-2xl font-bold text-white">
                {formatCurrency(stats?.approvedAmount || 0)}
              </div>
              <p className="text-sm text-slate-400">Total earned</p>
            </CardContent>
          </Card>
        </div>

        {/* Tips List */}
        <Card className="bg-slate-800/50 backdrop-blur border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Pending Tips</CardTitle>
            <CardDescription className="text-slate-400">
              Review and approve tips to add them to your earnings
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingTips.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No pending tips to review</p>
                <p className="text-sm text-slate-500 mt-2">All tips have been processed</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pendingTips.map((tip) => (
                  <Card key={tip.id} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur p-4 shadow-lg">
                    <CardContent className="p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <div className="text-2xl font-semibold text-white">{formatCurrency(parseFloat(tip.amount))}</div>
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs capitalize text-slate-400">
                            {tip.paymentMethod}
                          </span>
                        </div>

                        <div className="mb-4 text-xs text-slate-400">
                          <span className="mr-2">From: {tip.customerName || tip.tipperName || 'Anonymous'}</span>
                          <span>• {format(new Date(tip.createdAt), 'MMM d, h:mm a')}</span>
                        </div>

                        {tip.rating && (
                          <div className="mb-3 flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < tip.rating! 
                                    ? 'text-yellow-400 fill-yellow-400' 
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        )}

                        {(tip.note || tip.reviewText) && (
                          <div className="mb-4 p-3 bg-slate-800/50 rounded-lg">
                            <div className="flex items-start gap-2">
                              <MessageSquare className="h-4 w-4 text-slate-500 mt-0.5" />
                              <p className="text-sm text-slate-300">
                                {tip.reviewText || tip.note}
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button
                            onClick={() => approveMutation.mutate(tip.id)}
                            disabled={processingTip === tip.id}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                          >
                            {processingTip === tip.id ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Approve
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => rejectMutation.mutate(tip.id)}
                            disabled={processingTip === tip.id}
                            variant="destructive"
                            className="flex-1"
                          >
                            {processingTip === tip.id ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <>
                                <XCircle className="h-4 w-4 mr-2" />
                                Reject
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
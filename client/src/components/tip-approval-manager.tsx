import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CheckCircle, Trash2, Clock, DollarSign, TrendingUp, Target, Zap, CreditCard, Crown, Lock, BarChart3, Sparkles, Mail, Phone, Send } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AnimatedCounter, AnimatedCurrency } from "@/components/animated-counter";

interface ApprovalStats {
  totalPendingReview: number;
  processedTips: number;
  rejectedTips: number;
  processingEfficiency: number;
  monthlyRevenue: number;
  avgTipValue: number;
  paymentMethodBreakdown: { method: string; count: number; amount: number }[];
  totalPendingApproval: number;
  approvedTips: number;
  deletedTips: number;
  approvalRate: number;
  totalVerifiedAmount: number;
  totalPendingAmount: number;
}

interface Tip {
  id: string;
  amount: string;
  paymentMethod: string;
  customerName: string | null;
  customerEmail?: string;
  customerPhone?: string;
  customerContactType?: 'email' | 'phone';
  reminderSentAt?: string;
  reminderCount?: number;
  note: string;
  status: string;
  verificationStatus: string;
  createdAt: string;
  approvedAt?: string;
  deletedAt?: string;
  reviewText?: string;
  rating?: number;
  // TIPPER-CONTACT fields for reminder functionality
  tipperName?: string;
  tipperEmail?: string;
  tipperPhoneE164?: string;
  tipperContactMethod?: 'email' | 'phone';
  tipperOptIn?: boolean;
}

interface TipApprovalManagerProps {
  profileHandle: string;
}

export default function TipApprovalManager({ profileHandle }: TipApprovalManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTip, setSelectedTip] = useState<Tip | null>(null);
  
  // Send reminder mutation with detailed logging
  const sendReminderMutation = useMutation({
    mutationFn: async (tipId: string) => {
      console.log(`[APPROVAL-MANAGER] === SENDING REMINDER FOR TIP: ${tipId} ===`);
      const result = await apiRequest('POST', `/api/tips/${tipId}/remind`);
      console.log(`[APPROVAL-MANAGER] Reminder API response:`, result);
      return result;
    },
    onSuccess: (data: any) => {
      console.log(`[APPROVAL-MANAGER] Reminder sent successfully:`, data);
      toast({
        title: "Reminder sent!",
        description: `${data.method} reminder sent to ${data.sentTo}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/tips'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/approval'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/heatmap'] });
    },
    onError: (error: any) => {
      console.error(`[APPROVAL-MANAGER] Reminder send error:`, error);
      toast({
        title: "Error",
        description: error.message || "Failed to send reminder",
        variant: "destructive",
      });
    },
  });

  // Handle send reminder
  const handleSendReminder = (tipId: string) => {
    sendReminderMutation.mutate(tipId);
  };


  // Fetch all tips for unified management (approval + verification) with live updates and detailed logging
  const { data: tips = [], isLoading: tipsLoading } = useQuery({
    queryKey: ['/api/tips/approval', profileHandle],
    enabled: !!profileHandle,
    queryFn: async (): Promise<Tip[]> => {
      console.log(`[APPROVAL-MANAGER] === Starting approval tips fetch for: ${profileHandle} ===`);
      const result = await apiRequest('GET', `/api/tips/approval/${profileHandle}`) as unknown as Tip[];
      console.log(`[APPROVAL-MANAGER] Raw API response:`, result);
      console.log(`[APPROVAL-MANAGER] Number of tips returned:`, result?.length || 0);
      
      // Detailed logging for each tip's contact fields
      if (result && Array.isArray(result)) {
        result.forEach((tip: any, index: number) => {
          console.log(`[APPROVAL-MANAGER] Tip ${index + 1} (ID: ${tip.id}) contact analysis:`, {
            // OLD contact fields
            customerPhone: tip.customerPhone,
            customerEmail: tip.customerEmail,
            customerContactType: tip.customerContactType,
            // NEW tipper contact fields
            tipperPhoneE164: tip.tipperPhoneE164,
            tipperEmail: tip.tipperEmail,
            tipperContactMethod: tip.tipperContactMethod,
            tipperOptIn: tip.tipperOptIn,
            tipperName: tip.tipperName,
            // Analysis
            hasOldContactInfo: !!(tip.customerPhone || tip.customerEmail),
            hasNewContactInfo: !!(tip.tipperPhoneE164 || tip.tipperEmail),
            reminderButtonWillShow: !!(tip.tipperPhoneE164 || tip.tipperEmail),
            // Full tip data structure
            allFields: Object.keys(tip),
            status: tip.status,
            verificationStatus: tip.verificationStatus
          });
        });
        
        console.log(`[APPROVAL-MANAGER] === Contact Info Summary ===`);
        console.log(`Tips with OLD contact info: ${result.filter((tip: any) => tip.customerPhone || tip.customerEmail).length}`);
        console.log(`Tips with NEW contact info: ${result.filter((tip: any) => tip.tipperPhoneE164 || tip.tipperEmail).length}`);
        console.log(`Tips that will show reminder button: ${result.filter((tip: any) => tip.tipperPhoneE164 || tip.tipperEmail).length}`);
      }
      
      return result as Tip[];
    },
    refetchInterval: 1000, // Fastest refresh every 1 second
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/tips/approval/stats', profileHandle],
    enabled: !!profileHandle,
    queryFn: async (): Promise<ApprovalStats> => {
      return await apiRequest('GET', `/api/tips/approval/stats/${profileHandle}`) as unknown as ApprovalStats;
    },
    refetchInterval: 1000, // Fastest refresh every 1 second
  });

  // Unified tip action mutation - combines approval and verification
  const processTipMutation = useMutation({
    mutationFn: async ({ tipId, action, verificationStatus, notes }: { 
      tipId: string; 
      action: 'approve' | 'delete' | 'verify'; 
      verificationStatus?: string;
      notes?: string;
    }) => {
      if (action === 'verify') {
        const response = await apiRequest('POST', `/api/tips/verify/${tipId}`, {
          verificationStatus,
          notes
        });
        return response.json();
      } else if (action === 'approve') {
        const response = await apiRequest('POST', `/api/tips/${tipId}/approve`, {
          verificationNotes: 'Approved by user'
        });
        return response.json();
      } else {
        const response = await apiRequest('POST', `/api/tips/${tipId}/reject`, {
          rejectionReason: 'Rejected by user'
        });
        return response.json();
      }
    },
    onSuccess: (data, variables) => {
      const actionMessages = {
        approve: "Tip approved and added to earnings",
        delete: "Tip rejected and removed from earnings", 
        verify: "Tip verification updated"
      };
      
      toast({
        title: `${variables.action === 'delete' ? 'Tip Deleted' : 'Tip Updated'}`,
        description: actionMessages[variables.action],
        variant: variables.action === 'delete' ? 'destructive' : 'default',
      });
      
      // Invalidate all related queries for real-time sync - including analytics
      queryClient.invalidateQueries({ queryKey: ['/api/tips/approval'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/approval/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tips/recent'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/heatmap'] });
      queryClient.refetchQueries({ queryKey: ['/api/tips/approval/stats', profileHandle] });
      queryClient.refetchQueries({ queryKey: ['/api/analytics'] });
      setSelectedTip(null);
    },
    onError: (error) => {
      toast({
        title: "Action Failed",
        description: "Failed to process tip. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleApprove = (tipId: string) => {
    processTipMutation.mutate({ tipId, action: 'approve' });
  };

  const handleReject = (tipId: string) => {
    processTipMutation.mutate({ tipId, action: 'delete' });
  };

  const handleVerify = (tipId: string, status: string, notes?: string) => {
    processTipMutation.mutate({ tipId, action: 'verify', verificationStatus: status, notes });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'deleted': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'initiated': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  if (tipsLoading || statsLoading) {
    return (
      <div className="p-8 text-center">
        <div className="relative">
          <div className="w-8 h-8 border-4 border-cyan-400/30 rounded-full mx-auto" />

        </div>
        <p className="text-slate-600 dark:text-slate-400 mt-2 font-medium">Loading approval data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-8 px-2 sm:px-0">
      {/* Enhanced Stats Grid - More responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Basic Metrics */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 border-orange-200 dark:border-orange-800 shadow-lg">
          <CardContent className="p-3 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-orange-700 dark:text-orange-300">Pending Review</p>
                <AnimatedCounter
                  value={stats?.totalPendingReview || 0}
                  className="text-xl sm:text-3xl font-bold text-orange-900 dark:text-orange-100"
                />
              </div>
              <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-orange-500" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 to-transparent" />
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800 shadow-lg">
          <CardContent className="p-3 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-green-700 dark:text-green-300">Tips Processed</p>
                <AnimatedCounter
                  value={stats?.processedTips || 0}
                  className="text-xl sm:text-3xl font-bold text-green-900 dark:text-green-100"
                />
              </div>
              <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-green-500" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent" />
          </CardContent>
        </Card>

        {/* Monthly Revenue Analytics */}
        <Card className="relative overflow-hidden shadow-lg bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 border-cyan-200 dark:border-cyan-800">
          <CardContent className="p-3 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-cyan-700 dark:text-cyan-300">Monthly Revenue</p>
                <AnimatedCurrency
                  amount={stats?.monthlyRevenue || 0}
                  className="text-xl sm:text-3xl font-bold text-cyan-900 dark:text-cyan-100"
                />
              </div>
              <DollarSign className="h-6 w-6 sm:h-8 sm:w-8 text-cyan-500" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-transparent" />
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden shadow-lg bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-3 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-purple-700 dark:text-purple-300">Efficiency Rate</p>
                <AnimatedCounter
                  value={stats?.processingEfficiency || 100}
                  suffix="%"
                  decimals={1}
                  className="text-xl sm:text-3xl font-bold text-purple-900 dark:text-purple-100"
                />
              </div>
              <Target className="h-6 w-6 sm:h-8 sm:w-8 text-purple-500" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent" />
          </CardContent>
        </Card>
      </div>

      {/* Payment Method Analytics Section */}
      {stats?.paymentMethodBreakdown && stats.paymentMethodBreakdown.length > 0 && (
        <Card className="border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-500" />
              <CardTitle className="text-cyan-700 dark:text-cyan-300">Payment Method Analytics</CardTitle>
            </div>
            <CardDescription>Detailed breakdown of payment methods used by your customers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {stats.paymentMethodBreakdown.map((method) => (
                <Card key={method.method} className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-900/50 border-slate-200 dark:border-slate-700">
                  <CardContent className="p-3 sm:p-4 text-center">
                    <div className="flex items-center justify-center mb-2">
                      <CreditCard className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                    </div>
                    <h4 className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 mb-1 capitalize">{method.method}</h4>
                    <p className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                      <AnimatedCounter value={method.count} />
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      <AnimatedCurrency amount={method.amount} />
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tips List */}
      <Card className="border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-slate-800 dark:text-slate-200">Tip Management</CardTitle>
              <CardDescription>Review, approve, and manage incoming tips</CardDescription>
            </div>
            <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
              {tips.length} total tips
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {tips.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <DollarSign className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-600 dark:text-slate-400 font-medium">No tips to review</p>
              <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">Tips will appear here when customers leave them</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tips.map((tip) => (
                <div 
                  key={tip.id} 
                  className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-sm">${tip.amount}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {tip.customerName || 'Anonymous Customer'}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm text-slate-600 dark:text-slate-400 capitalize">{tip.paymentMethod}</p>
                          <Badge className={getStatusColor(tip.verificationStatus)}>
                            {tip.verificationStatus === 'pending' ? 'Awaiting Approval' : tip.verificationStatus === 'approved' ? 'Approved' : tip.verificationStatus}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-500 text-right whitespace-nowrap flex-shrink-0">
                      {new Date(tip.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </div>
                  </div>
                  
                  {tip.note && (
                    <div className="mb-3 p-3 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-600">
                      <p className="text-sm text-slate-700 dark:text-slate-300 italic">"{tip.note}"</p>
                    </div>
                  )}

                  {/* Contact Information Display */}
                  {(tip.customerEmail || tip.customerPhone || tip.tipperEmail || tip.tipperPhoneE164) && (
                    <div className="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                      <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300 mb-2">
                        <div className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          <span className="font-medium">Contact Info:</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm">
                        {(tip.customerEmail || tip.tipperEmail) && (
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded">
                            <Mail className="w-3 h-3 text-blue-600" />
                            <span>{tip.customerEmail || tip.tipperEmail}</span>
                          </div>
                        )}
                        {(tip.customerPhone || tip.tipperPhoneE164) && (
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded">
                            <Phone className="w-3 h-3 text-blue-600" />
                            <span>{tip.customerPhone || tip.tipperPhoneE164}</span>
                          </div>
                        )}
                        {tip.reminderSentAt && (
                          <Badge variant="outline" className="text-xs bg-green-100 text-green-700 border-green-300">
                            Reminder sent {new Date(tip.reminderSentAt).toLocaleDateString()}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* BEAUTIFUL ACTION BUTTONS - Always show 3 buttons side by side */}
                  {tip.verificationStatus === 'pending' && (
                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
                      {/* Approve Button */}
                      <Button
                        size="sm"
                        onClick={() => handleApprove(tip.id)}
                        disabled={processTipMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white py-3 px-4 text-sm font-medium"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      
                      {/* Reminder Button - ALWAYS show if contact info exists */}
                      {(tip.tipperPhoneE164 || tip.tipperEmail || tip.customerPhone || tip.customerEmail) ? (
                        <Button
                          size="sm"
                          onClick={() => handleSendReminder(tip.id)}
                          disabled={sendReminderMutation.isPending}
                          className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 text-sm font-medium"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Remind
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled
                          className="bg-gray-300 text-gray-500 py-3 px-4 text-sm cursor-not-allowed"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          No Contact
                        </Button>
                      )}
                      
                      {/* Deny Button */}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={processTipMutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white py-3 px-4 text-sm font-medium"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Deny
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Reject Tip?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will reject the ${tip.amount} tip from {tip.customerName || 'Anonymous Customer'}. The tip will be marked as rejected and won't count towards earnings.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleReject(tip.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Reject Tip
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
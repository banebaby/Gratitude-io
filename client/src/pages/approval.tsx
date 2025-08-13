import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, Trash2, TrendingUp, Target, Crown, Lock, Zap, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useEntitlements } from "@/hooks/useEntitlements";
import TipApprovalManager from "@/components/tip-approval-manager";
import RecentActivity from "@/components/recent-activity";
// Simple badge components inline
const FeatureStatusBadge = ({ isEnabled, enabledText, disabledText }: { isEnabled: boolean; enabledText: string; disabledText: string }) => (
  <Badge variant={isEnabled ? "default" : "secondary"}>
    {isEnabled ? enabledText : disabledText}
  </Badge>
);

const EnhancedBadge = ({ variant, showAnimation }: { variant: string; showAnimation?: boolean }) => (
  <Badge variant="default" className={showAnimation ? "animate-pulse" : ""}>
    {variant === 'feature' ? 'Available' : variant}
  </Badge>
);

import { Link } from "wouter";

export default function ApprovalPage() {
  const { user } = useAuth();
  const { isPro, isLoading: entitlementsLoading } = useEntitlements();
  const { data: profile } = useQuery<{ handle?: string; id?: string; displayName?: string }>({
    queryKey: ['/api/profiles/me'],
    enabled: !!user,
  });

  // Free tier users can access basic tip management

  if (!user || entitlementsLoading) {
    return (
      <div className="min-h-screen p-4">
        <div className="max-w-4xl mx-auto pt-8">
          <div className="text-center">
            <div className="relative">
              <div className="w-8 h-8 border-4 border-cyan-400/30 rounded-full mx-auto" />

            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-2 font-medium">Loading approval system...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-2 sm:p-4">
      <div className="max-w-7xl mx-auto pt-4 sm:pt-8 space-y-4 sm:space-y-8">
        {/* Professional Header */}
        <div className="text-center space-y-6 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/10 via-teal-400/10 to-cyan-400/10 blur-3xl -z-10" />
          
          <div className="relative">
            <div className="inline-flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div className="text-left">
                <h1 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-white">
                  {isPro ? "Professional Tip Management" : "Tip Review Center"}
                </h1>
                <div className="flex items-center gap-3 mt-2">
                  <EnhancedBadge key={`header-badge-${isPro ? 'pro' : 'free'}`} variant="access" showAnimation={true} />
                </div>
              </div>
            </div>
          </div>
          
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {isPro 
              ? "Professional tip verification and approval system with real-time synchronization and advanced analytics." 
              : "Basic tip management system. Review, approve, and organize your incoming tips."
            }
          </p>
        </div>

        {/* Professional Upgrade Section */}
        {!isPro && (
          <div className="glass-smooth glass-hover card-hover-subtle bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-400/30 rounded-xl p-6 group">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 group-hover:from-amber-500/30 group-hover:to-orange-500/30 transition-all duration-300">
                    <Crown className="w-5 h-5 text-amber-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-amber-800 dark:text-amber-200">
                    Unlock Pro Features
                  </h3>
                </div>
                <p className="text-amber-700 dark:text-amber-300 text-sm ml-11">
                  Upgrade to Pro for advanced analytics, unlimited features, and comprehensive reporting.
                </p>
              </div>
              <Link href="/subscribe">
                <Button className="button-smooth button-gradient bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white px-6 py-3 rounded-lg font-medium shadow-lg hover:shadow-xl hover:shadow-amber-500/25 ml-4">
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade to Pro
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Feature Access Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 glass-smooth glass-hover card-hover-subtle group">
            <CardContent className="pt-6 text-center">
              <div className="flex items-center justify-center space-x-2 mb-3">
                <div className="p-2 rounded-full bg-gradient-to-r from-emerald-500/20 to-teal-500/20 group-hover:from-emerald-500/30 group-hover:to-teal-500/30 transition-all duration-300">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                </div>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                {isPro ? "Enhanced Approval" : "Basic Approval"}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                {isPro ? "Advanced tip processing with analytics" : "Approve and delete tips"}
              </p>
              <EnhancedBadge variant="feature" showAnimation={true} />
            </CardContent>
          </Card>
          
          <Card className="border-0 glass-smooth glass-hover card-hover-subtle group">
            <CardContent className="pt-6 text-center">
              <div className="flex items-center justify-center space-x-2 mb-3">
                <div className={`p-2 rounded-full transition-all duration-300 ${
                  isPro 
                    ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 group-hover:from-cyan-500/30 group-hover:to-blue-500/30" 
                    : "bg-gradient-to-r from-slate-500/20 to-gray-500/20 group-hover:from-slate-500/30 group-hover:to-gray-500/30"
                }`}>
                  {isPro ? (
                    <TrendingUp className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Advanced Analytics
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                {isPro ? "Detailed performance metrics" : "Pro feature"}
              </p>
              <FeatureStatusBadge 
                isEnabled={isPro} 
                enabledText="Available" 
                disabledText="Pro Only" 
              />
            </CardContent>
          </Card>
          
          <Card className="border-0 glass-smooth glass-hover card-hover-subtle group">
            <CardContent className="pt-6 text-center">
              <div className="flex items-center justify-center space-x-2 mb-3">
                <div className={`p-2 rounded-full transition-all duration-300 ${
                  isPro 
                    ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 group-hover:from-amber-500/30 group-hover:to-orange-500/30" 
                    : "bg-gradient-to-r from-slate-500/20 to-gray-500/20 group-hover:from-slate-500/30 group-hover:to-gray-500/30"
                }`}>
                  {isPro ? (
                    <Star className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Payment Verification
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                {isPro ? "Verify payment authenticity" : "Pro feature"}
              </p>
              <FeatureStatusBadge 
                isEnabled={isPro} 
                enabledText="Active" 
                disabledText="Pro Only" 
              />
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity & Tip Management Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Activity Sidebar */}
          <div className="lg:col-span-1 order-2 lg:order-1">
            <RecentActivity profileHandle={profile?.handle || ""} />
          </div>
          
          {/* Main Tip Approval Manager */}
          <div className="lg:col-span-2 order-1 lg:order-2">
            <TipApprovalManager profileHandle={profile?.handle || ""} />
          </div>
        </div>
      </div>
    </div>
  );
}
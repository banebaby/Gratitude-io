import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, MessageSquare, TrendingUp, Clock, DollarSign, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AnimatedCurrency, AnimatedCounter } from "@/components/animated-counter";

interface RecentTip {
  id: string;
  amount: string;
  paymentMethod: string;
  customerName: string | null;
  note: string;
  rating?: number;
  reviewText?: string;
  createdAt: string;
  status: string;
}

interface RecentActivityProps {
  profileHandle: string;
  className?: string;
}

interface PaginatedResponse {
  tips: RecentTip[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export default function RecentActivity({ profileHandle, className = "" }: RecentActivityProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // Optimal for dashboard view

  // Fetch recent tips with pagination for production-ready 1000+ users
  const { data: paginatedData, isLoading, refetch, isFetching } = useQuery<PaginatedResponse>({
    queryKey: ['/api/tips/recent', profileHandle, currentPage, itemsPerPage],
    enabled: !!profileHandle,
    refetchInterval: 30000, // Reduced to 30 seconds for production efficiency
    staleTime: 15000, // Cache for 15 seconds to reduce server load
  });

  const recentTips = paginatedData?.tips || [];
  const totalPages = paginatedData?.totalPages || 1;
  const totalCount = paginatedData?.totalCount || 0;

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? 'text-amber-500 fill-amber-500'
                : 'text-slate-300 dark:text-slate-600'
            }`}
          />
        ))}
      </div>
    );
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <Card className={`border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg ${className}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-slate-700 dark:text-slate-300 text-sm sm:text-base">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500" />
            Dashboard Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-100 dark:bg-slate-700">
                  <div className="w-10 h-10 bg-slate-300 dark:bg-slate-600 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-300 dark:bg-slate-600 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-300 dark:bg-slate-600 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (recentTips.length === 0) {
    return (
      <Card className={`border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg ${className}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-slate-700 dark:text-slate-300 text-sm sm:text-base">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500" />
            Dashboard Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 dark:text-slate-400">No recent activity yet</p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
              Recent tips and reviews will appear here
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleRefresh = () => {
    refetch();
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <div className={`relative overflow-hidden transition-all duration-500 ${className}`}>
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/40 to-emerald-900/20 backdrop-blur-xl" />
      <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-400/5 rounded-full -translate-x-48 -translate-y-48" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-slate-400/5 rounded-full translate-x-32 translate-y-32" />
      
      {/* Content */}
      <div className="relative border border-emerald-400/20 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8">
        {/* Header - Mobile Optimized */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4 sm:gap-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-400/30 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-light text-white tracking-tight">Recent Activity</h3>
              <p className="text-emerald-200/60 text-xs sm:text-sm font-light">Incoming tips with pagination history</p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-500/10 border border-emerald-400/20 rounded-xl flex items-center gap-2">
              <span className="text-xs sm:text-sm font-medium text-emerald-300">
                <AnimatedCounter value={totalCount} className="text-emerald-300" /> records
              </span>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isFetching}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-500/10 border border-slate-400/20 hover:bg-slate-500/20 transition-all duration-300 flex items-center justify-center group"
            >
              <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 text-slate-300 group-hover:text-white transition-colors ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tips List - Mobile Optimized */}
        <div className="space-y-3 sm:space-y-4">
          {recentTips.map((tip, index) => (
            <div 
              key={tip.id} 
              className="group relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 backdrop-blur-sm hover:from-slate-800/60 hover:to-slate-900/60 transition-all duration-500 sm:hover:scale-[1.02]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-500/30 border border-emerald-400/30 flex items-center justify-center flex-shrink-0 self-start sm:self-auto">
                  <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-300" />
                </div>
                
                <div className="flex-1 min-w-0">
                  {/* Mobile: Stack vertically, Desktop: Side by side */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 mb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <span className="text-xl sm:text-2xl font-light text-white">
                        <AnimatedCurrency amount={parseFloat(tip.amount)} />
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="px-2 py-1 sm:px-3 sm:py-1 bg-emerald-500/20 border border-emerald-400/30 rounded-lg text-xs font-medium text-emerald-300 capitalize">
                          {tip.paymentMethod === 'cashapp' ? 'Cash App' : tip.paymentMethod}
                        </div>
                        {tip.status === 'approved' && (
                          <div className="px-2 py-1 sm:px-3 sm:py-1 bg-green-500/20 border border-green-400/30 rounded-lg text-xs font-medium text-green-300">
                            Approved
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400">
                      <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                      {formatTimeAgo(tip.createdAt)}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-sm text-slate-300">
                      From {tip.customerName || 'Anonymous'}
                    </p>
                    
                    {tip.rating && (
                      <div className="flex items-center gap-2">
                        {renderStars(tip.rating)}
                        <span className="text-sm text-slate-400">
                          ({tip.rating}/5 stars)
                        </span>
                      </div>
                    )}
                    
                    {tip.note && (
                      <div className="bg-slate-700/50 border border-slate-600/50 rounded-xl p-4">
                        <p className="text-sm text-slate-200 italic">
                          "{tip.note}"
                        </p>
                      </div>
                    )}
                    
                    {tip.reviewText && (
                      <div className="bg-amber-500/10 border border-amber-400/20 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <MessageSquare className="w-4 h-4 text-amber-400" />
                          <span className="text-sm font-medium text-amber-300">
                            Review
                          </span>
                        </div>
                        <p className="text-sm text-amber-200">
                          "{tip.reviewText}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Beautiful Pagination Controls - Mobile Optimized */}
        {totalPages > 1 && (
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center justify-between border-t border-emerald-400/20 pt-4 sm:pt-6 gap-3 sm:gap-0">
            <div className="text-xs sm:text-sm text-emerald-200/60 text-center sm:text-left">
              Page <span className="text-emerald-300 font-medium">{currentPage}</span> of <span className="text-emerald-300 font-medium">{totalPages}</span> • <AnimatedCounter value={totalCount} className="text-emerald-300" /> total records
            </div>
            <div className="flex items-center justify-center gap-2 sm:gap-3">
              <button
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || isLoading}
                className="px-3 py-2 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl bg-slate-500/20 border border-slate-400/30 text-slate-300 hover:bg-slate-500/30 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
              >
                <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Previous</span>
                <span className="sm:hidden">Prev</span>
              </button>
              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages || isLoading}
                className="px-3 py-2 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/30 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
              >
                <span className="hidden sm:inline">Next</span>
                <span className="sm:hidden">Next</span>
                <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
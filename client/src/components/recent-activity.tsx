import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, MessageSquare, TrendingUp, Clock, DollarSign, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AnimatedCurrency } from "@/components/animated-counter";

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
    <Card className={`border-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-slate-700 dark:text-slate-300 text-sm sm:text-base">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500" />
            Dashboard Overview
            <Badge variant="outline" className="text-xs sm:text-sm">
              {totalCount} Total Records
            </Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRefresh}
              disabled={isFetching}
              className="h-8 w-8 p-0"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 sm:space-y-4">
          {recentTips.map((tip, index) => (
            <div 
              key={tip.id} 
              className="group p-3 sm:p-4 rounded-xl bg-gradient-to-r from-slate-50 to-white dark:from-slate-700 dark:to-slate-800 border border-slate-200 dark:border-slate-600 hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-start gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-r from-cyan-500 to-teal-500 flex items-center justify-center shadow-md flex-shrink-0">
                  <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        <AnimatedCurrency amount={parseFloat(tip.amount)} />
                      </span>
                      <Badge variant="outline" className="text-xs capitalize">
                        {tip.paymentMethod === 'cashapp' ? 'Cash App' : tip.paymentMethod}
                      </Badge>
                      {tip.status === 'approved' && (
                        <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          Approved
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(tip.createdAt)}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      From {tip.customerName || 'Anonymous'}
                    </p>
                    
                    {tip.rating && (
                      <div className="flex items-center gap-2">
                        {renderStars(tip.rating)}
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          ({tip.rating}/5 stars)
                        </span>
                      </div>
                    )}
                    
                    {tip.note && (
                      <div className="bg-slate-100 dark:bg-slate-600 rounded-lg p-3">
                        <p className="text-sm text-slate-700 dark:text-slate-300 italic">
                          "{tip.note}"
                        </p>
                      </div>
                    )}
                    
                    {tip.reviewText && (
                      <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 border-l-4 border-amber-400">
                        <div className="flex items-center gap-2 mb-1">
                          <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                            Review
                          </span>
                        </div>
                        <p className="text-sm text-amber-800 dark:text-amber-200">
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
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-4">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Page {currentPage} of {totalPages} • {totalCount} total records
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || isLoading}
                className="h-8 px-3"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={currentPage === totalPages || isLoading}
                className="h-8 px-3"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
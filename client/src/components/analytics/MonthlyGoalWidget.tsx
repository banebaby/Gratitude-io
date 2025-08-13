import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Target, Edit3, Check, X, TrendingUp, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

interface MonthlyGoal {
  id: string;
  goalAmount: number;
  currentAmount: number;
  month: number;
  year: number;
  isActive: boolean;
  achievedAt?: string;
}

interface MonthlyGoalWidgetProps {
  totalEarnings: number;
  className?: string;
}

export function MonthlyGoalWidget({ totalEarnings, className }: MonthlyGoalWidgetProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [goalAmount, setGoalAmount] = useState<string>('');

  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  // Get current month's goal
  const { data: currentGoal, isLoading } = useQuery<MonthlyGoal>({
    queryKey: ['/api/monthly-goals/current'],
    enabled: !!user,
  });

  // Set goal mutation
  const setGoalMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest('POST', '/api/monthly-goals', {
        goalAmount: amount,
        month: currentMonth,
        year: currentYear,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/monthly-goals/current'] });
      setIsEditing(false);
      setGoalAmount('');
      toast({
        title: "Goal Set!",
        description: `Your monthly goal of $${goalAmount} has been set.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to set monthly goal. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest('PATCH', `/api/monthly-goals/${currentGoal?.id}`, {
        goalAmount: amount,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/monthly-goals/current'] });
      setIsEditing(false);
      setGoalAmount('');
      toast({
        title: "Goal Updated!",
        description: `Your monthly goal has been updated to $${goalAmount}.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update monthly goal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    const amount = parseFloat(goalAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid goal amount.",
        variant: "destructive",
      });
      return;
    }

    if (currentGoal) {
      updateGoalMutation.mutate(amount);
    } else {
      setGoalMutation.mutate(amount);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setGoalAmount('');
  };

  const startEditing = () => {
    setIsEditing(true);
    setGoalAmount(currentGoal?.goalAmount?.toString() || '');
  };

  if (isLoading) {
    return (
      <Card className={cn("glass-smooth p-6", className)}>
        <div className="animate-pulse">
          <div className="h-6 bg-white/10 rounded mb-4"></div>
          <div className="h-8 bg-white/10 rounded mb-2"></div>
          <div className="h-4 bg-white/10 rounded"></div>
        </div>
      </Card>
    );
  }

  const progressPercentage = currentGoal ? Math.min((totalEarnings / Number(currentGoal.goalAmount || 0)) * 100, 100) : 0;
  const isAchieved = currentGoal && totalEarnings >= Number(currentGoal.goalAmount || 0);
  const monthName = new Date(currentYear, currentMonth - 1).toLocaleString('default', { month: 'long' });

  return (
    <Card className={cn("glass-smooth p-6", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-400" />
          <h3 className="font-semibold text-white">Monthly Goal</h3>
        </div>
        
        {!isEditing && (
          <Button
            onClick={startEditing}
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:text-white hover:bg-white/10"
          >
            <Edit3 className="w-4 h-4" />
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-sm">$</span>
            <Input
              type="number"
              value={goalAmount}
              onChange={(e) => setGoalAmount(e.target.value)}
              placeholder="Enter goal amount"
              className="bg-white/10 border-white/20 text-white placeholder:text-slate-400"
              autoFocus
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleSubmit}
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-600 text-white"
              disabled={setGoalMutation.isPending || updateGoalMutation.isPending}
            >
              <Check className="w-4 h-4" />
            </Button>
            <Button
              onClick={handleCancel}
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : currentGoal ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Progress for {monthName}</span>
            <span className="font-medium text-white">{progressPercentage.toFixed(0)}%</span>
          </div>
          
          <div className="w-full bg-slate-700/50 rounded-full h-3 overflow-hidden">
            <div 
              className={cn(
                "h-full rounded-full transition-all duration-500 relative",
                isAchieved 
                  ? "bg-gradient-to-r from-green-500 to-emerald-500" 
                  : "bg-gradient-to-r from-emerald-500 to-teal-500"
              )}
              style={{ width: `${progressPercentage}%` }}
            >
              {isAchieved && (
                <div className="absolute inset-0 bg-gradient-to-r from-green-400 to-emerald-400 animate-pulse"></div>
              )}
            </div>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-emerald-300 font-medium">
              ${totalEarnings.toFixed(2)} earned
            </span>
            <span className="text-slate-400">
              Goal: ${Number(currentGoal.goalAmount || 0).toFixed(2)}
            </span>
          </div>
          
          {isAchieved && (
            <div className="flex items-center gap-2 text-green-400 text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              Goal achieved! 🎉
            </div>
          )}
          
          {!isAchieved && currentGoal.goalAmount > totalEarnings && (
            <div className="text-xs text-slate-400">
              ${(currentGoal.goalAmount - totalEarnings).toFixed(2)} to go
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 text-center">
          <div className="text-slate-400 text-sm">
            Set a monthly earning goal to track your progress
          </div>
          <Button
            onClick={startEditing}
            variant="outline"
            size="sm"
            className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10"
          >
            <Target className="w-4 h-4 mr-2" />
            Set Goal
          </Button>
        </div>
      )}
    </Card>
  );
}
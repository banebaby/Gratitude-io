import { ReactNode } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Crown, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { useEntitlements } from "@/hooks/useEntitlements";

interface SubscriptionManagerProps {
  children?: ReactNode;
  feature?: string;
  showUpgradeCard?: boolean;
  placement?: 'sidebar' | 'banner' | 'modal' | 'inline';
}

export function SubscriptionManager({ 
  children, 
  feature, 
  showUpgradeCard = false,
  placement = 'inline' 
}: SubscriptionManagerProps) {
  const { isPro, isLoading } = useEntitlements();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="w-6 h-6 border-2 border-cyan-500/30 rounded-full" />
      </div>
    );
  }

  // Don't show upgrade prompts if user has Pro
  if (isPro) {
    return <>{children}</>;
  }

  // Show upgrade card when requested
  if (showUpgradeCard) {
    return <UpgradeCard placement={placement} feature={feature} />;
  }

  return <>{children}</>;
}

function UpgradeCard({ placement, feature }: { placement: string; feature?: string }) {
  const getCardClasses = () => {
    switch (placement) {
      case 'sidebar':
        return "bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-500/20 p-4";
      case 'banner':
        return "bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-cyan-500/20 p-3 rounded-lg mb-4";
      case 'modal':
        return "bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border-cyan-500/30 p-6";
      default:
        return "bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-500/20 p-4 rounded-lg";
    }
  };

  return (
    <Card className={getCardClasses()}>
      <CardContent>
        <div className="text-center">
          <Crown className="w-8 h-8 text-amber-500 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
            {feature ? `Unlock ${feature}` : "Upgrade to Pro"}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Get access to professional features and advanced analytics
          </p>
          <Link href="/subscribe">
            <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white">
              <Crown className="w-4 h-4 mr-2" />
              Upgrade Now
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

// FeatureGate component for conditional rendering based on subscription
interface FeatureGateProps {
  feature: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export function FeatureGate({ feature, fallback, children }: FeatureGateProps) {
  // For now, make all features available to all users as requested
  return <>{children}</>;
}

// Subscription status badge
export function SubscriptionBadge() {
  const { isPro, isLoading } = useEntitlements();
  
  if (isLoading) return null;
  
  if (isPro) {
    return (
      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
        <Crown className="w-3 h-3 mr-1" />
        Pro
      </Badge>
    );
  }
  
  return (
    <Link href="/subscribe">
      <Badge variant="outline" className="hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
        Free
      </Badge>
    </Link>
  );
}
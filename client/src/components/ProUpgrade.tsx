import { Crown, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { useSubscription } from "@/hooks/useSubscription";

interface ProUpgradeProps {
  feature?: string;
  compact?: boolean;
  className?: string;
}

export function ProUpgrade({ feature, compact = false, className = "" }: ProUpgradeProps) {
  const [, setLocation] = useLocation();
  const { isPro, shouldShowUpgrade, isInTrial, trialDaysRemaining } = useSubscription();

  // Don't show upgrade prompt if user has Pro or shouldn't see upgrades
  if (isPro || !shouldShowUpgrade) {
    return null;
  }

  const handleUpgrade = () => {
    setLocation('/checkout?plan=pro_monthly&amount=4.99');
  };

  if (compact) {
    return (
      <div className={`text-center py-4 ${className}`}>
        <p className="text-sm text-gray-400 mb-2">
          {isInTrial && trialDaysRemaining === 0 
            ? "Trial expired - continue with Pro" 
            : feature ? `${feature} is a Pro feature` : "Upgrade to unlock all features"
          }
        </p>
        <Button
          onClick={handleUpgrade}
          size="sm"
          className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white"
        >
          <Crown className="h-4 w-4 mr-1" />
          {isInTrial && trialDaysRemaining === 0 ? "Continue Pro" : "Upgrade to Pro"}
        </Button>
      </div>
    );
  }

  return (
    <Card className={`bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border-yellow-500/30 ${className}`}>
      <CardHeader className="text-center">
        <CardTitle className="text-white flex items-center justify-center gap-2">
          <Crown className="h-6 w-6 text-yellow-500" />
          Upgrade to Pro
          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
            $4.99/mo
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        <p className="text-gray-300 text-sm">
          {isInTrial && trialDaysRemaining === 0
            ? "Your trial has ended. Continue enjoying Pro features."
            : feature 
              ? `${feature} requires a Pro subscription` 
              : "Unlock advanced analytics, custom branding, and priority support"
          }
        </p>
        
        <div className="flex flex-wrap justify-center gap-2 text-xs text-gray-400">
          <div className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Advanced Analytics
          </div>
          <div className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Custom Branding
          </div>
          <div className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Priority Support
          </div>
        </div>

        <Button
          onClick={handleUpgrade}
          className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white font-light"
        >
          {isInTrial && trialDaysRemaining === 0 ? "Continue with Pro" : "Start Free Trial"}
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}
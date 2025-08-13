import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = stripePublicKey ? loadStripe(stripePublicKey) : null;

const SubscribeForm = ({ intentType }: { intentType?: string }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!stripe || !elements) {
      setIsLoading(false);
      return;
    }

    let error;
    
    // Use payment confirmation for all cases
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/dashboard?upgraded=true`,
      },
    });
    error = result.error;

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Subscription Successful",
        description: "Welcome to Gratitude.io Pro! You now have access to all premium features.",
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Crown className="h-8 w-8 text-emerald-400" />
          <h1 className="text-3xl font-light bg-gradient-to-r from-emerald-400 via-teal-400 to-orange-400 bg-clip-text text-transparent">
            Upgrade to Pro
          </h1>
        </div>
        <p className="text-gray-400">
          Unlock advanced analytics, custom branding, and priority support
        </p>
      </div>

      <Card className="bg-gray-900/30 backdrop-blur-xl border border-emerald-500/20 shadow-2xl shadow-emerald-500/10">
        <CardHeader className="text-center">
          <CardTitle className="text-white flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Pro Plan
            </span>
            <Badge variant="secondary" className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-400 border-emerald-500/30">
              $4.99/month
            </Badge>
          </CardTitle>
          <div className="space-y-2 text-sm text-gray-300">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              Advanced analytics & insights
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              Custom branding & themes
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              Priority customer support
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              Unlimited QR code generation
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="p-4 bg-gray-800/30 backdrop-blur-sm rounded-lg border border-emerald-500/20">
              <PaymentElement />
            </div>
            <Button 
              type="submit" 
              disabled={!stripe || isLoading}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-emerald-500/40 hover:scale-[1.02]"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 rounded-full" />
                  Processing...
                </div>
              ) : (
                "Subscribe to Pro - $4.99/month"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default function Subscribe() {
  const [clientSecret, setClientSecret] = useState("");
  const [intentType, setIntentType] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!stripePromise) {
      setIsLoading(false);
      return;
    }

    // Create subscription as soon as the page loads
    apiRequest("POST", "/api/get-or-create-subscription")
      .then((res) => res.json())
      .then((data) => {
        console.log("Subscription response:", data);
        setClientSecret(data.clientSecret);
        setIntentType(data.intentType || 'payment');
        setIsLoading(false);
      })
      .catch((error) => {
        console.error('Subscription creation failed:', error);
        toast({
          title: "Unable to Process Subscription",
          description: "Please try logging in again or contact support.",
          variant: "destructive",
        });
        setIsLoading(false);
      });
  }, [toast]);

  if (!stripePromise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="bg-gray-900/30 backdrop-blur-xl border border-emerald-500/20 shadow-2xl shadow-emerald-500/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Crown className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
            <h2 className="text-xl font-light text-white mb-4">Stripe Configuration Required</h2>
            <p className="text-gray-400 mb-6">
              Please configure your Stripe public key to enable Pro subscriptions.
            </p>
            <Button 
              onClick={() => window.location.href = '/dashboard'}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/25"
            >
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-cyan-500/30 rounded-full mx-auto mb-4" />
          <p className="text-gray-400">Setting up your subscription...</p>
        </div>
      </div>
    );
  }

  if (!clientSecret && intentType !== 'complete') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="bg-gray-900/30 backdrop-blur-xl border border-red-500/20 shadow-2xl shadow-red-500/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Crown className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-light text-white mb-4">Subscription Setup Failed</h2>
            <p className="text-gray-400 mb-6">
              Unable to initialize payment processing. Please try again or contact support.
            </p>
            <Button 
              onClick={() => window.location.reload()}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white mr-2"
            >
              Try Again
            </Button>
            <Button 
              onClick={() => window.location.href = '/dashboard'}
              variant="outline"
              className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
            >
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (intentType === 'complete') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
        <Card className="bg-gray-900/30 backdrop-blur-xl border border-emerald-500/20 shadow-2xl shadow-emerald-500/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Crown className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
            <h2 className="text-xl font-light bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-4">Already Subscribed</h2>
            <p className="text-gray-400 mb-6">
              You're already a Pro subscriber! Enjoy all premium features.
            </p>
            <Button 
              onClick={() => window.location.href = '/dashboard'}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/25"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="container mx-auto py-12">
        <Elements stripe={stripePromise} options={{ 
          clientSecret,
          appearance: {
            theme: 'night',
            variables: {
              colorPrimary: '#10b981', // emerald-500
              colorBackground: '#111827',
              colorText: '#f9fafb',
              colorDanger: '#ef4444',
              fontFamily: 'Inter, system-ui, sans-serif',
              borderRadius: '8px',
              colorPrimaryText: '#ffffff',
            },
          },
        }}>
          <SubscribeForm intentType={intentType || 'payment'} />
        </Elements>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  DollarSign, ArrowLeft, Smartphone, CreditCard, Mail, 
  CheckCircle, ExternalLink, Copy, Check, Crown
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ProBadge } from "@/components/ProBadge";
import { useEntitlements } from "@/hooks/useEntitlements";

export default function PaymentSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user: authUser, isLoading } = useAuth();
  const { isPro } = useEntitlements();
  
  const [paymentData, setPaymentData] = useState({
    venmoHandle: '',
    cashappHandle: '',
    zelleInfo: '',
    paypalEmail: ''
  });

  // Fetch current profile data
  const { data: profile } = useQuery({
    queryKey: ['/api/profiles/me'],
    enabled: !!authUser,
  });

  // Update mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => apiRequest('PUT', '/api/profiles/me', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/profiles/me'] });
      toast({
        title: "Payment methods saved!",
        description: "Your payment information has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update payment methods. Please try again.",
        variant: "destructive",
      });
    }
  });

  useEffect(() => {
    if (profile) {
      setPaymentData({
        venmoHandle: (profile as any).venmoHandle || '',
        cashappHandle: (profile as any).cashappHandle || '',
        zelleInfo: (profile as any).zelleInfo || '',
        paypalEmail: (profile as any).paypalEmail || ''
      });
    }
  }, [profile]);

  const handleSave = () => {
    const activeMethods = Object.values(paymentData).filter(value => value && value.trim() !== '');
    
    if (activeMethods.length === 0) {
      toast({
        title: "Payment Method Required",
        description: "Please add at least one payment method to receive tips.",
        variant: "destructive",
      });
      return;
    }
    
    updateProfileMutation.mutate(paymentData);
  };

  if (isLoading || !authUser) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-md" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => setLocation('/dashboard')}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">Payment Setup</h1>
            <p className="text-gray-300">Configure your payment methods for receiving tips</p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Payment Methods */}
          <div className="space-y-6">
            {/* Venmo */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Venmo</h3>
                  <p className="text-sm text-gray-400">@username format</p>
                </div>
              </div>
              <input
                type="text"
                placeholder="@your-venmo-username"
                value={paymentData.venmoHandle}
                onChange={(e) => setPaymentData({...paymentData, venmoHandle: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            {/* CashApp */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">CashApp</h3>
                  <p className="text-sm text-gray-400">$cashtag format</p>
                </div>
              </div>
              <input
                type="text"
                placeholder="$your-cashtag"
                value={paymentData.cashappHandle}
                onChange={(e) => setPaymentData({...paymentData, cashappHandle: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            {/* Zelle */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Zelle</h3>
                  <p className="text-sm text-gray-400">Email or phone number</p>
                </div>
              </div>
              <input
                type="text"
                placeholder="your-email@example.com"
                value={paymentData.zelleInfo}
                onChange={(e) => setPaymentData({...paymentData, zelleInfo: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            {/* PayPal */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">PayPal</h3>
                  <p className="text-sm text-gray-400">PayPal email address</p>
                </div>
              </div>
              <input
                type="email"
                placeholder="your-paypal@email.com"
                value={paymentData.paypalEmail}
                onChange={(e) => setPaymentData({...paymentData, paypalEmail: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
          </div>

          {/* Info Panel */}
          <div className="space-y-6">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle className="w-6 h-6 text-green-500" />
                <h3 className="text-lg font-semibold text-white">Payment Method Setup</h3>
              </div>
              <div className="space-y-3 text-gray-300">
                <p className="text-sm">
                  Configure multiple payment methods to give your customers flexibility when tipping.
                </p>
                <p className="text-sm">
                  All payment methods are processed securely through their respective platforms.
                </p>
                <p className="text-sm">
                  You can update these settings anytime from your dashboard.
                </p>
              </div>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSave}
              disabled={updateProfileMutation.isPending}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-4 px-6 rounded-lg transition-all duration-300 transform hover:scale-[1.02] disabled:scale-100"
            >
              {updateProfileMutation.isPending ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white/30 rounded-full mr-2" />
                  Saving...
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Save Payment Methods
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
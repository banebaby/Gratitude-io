import React, { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

// Import new modular components
import { ProgressIndicator } from '@/components/tip-page/ProgressIndicator';
import { CompactHeader } from '@/components/tip-page/CompactHeader';
import { ProfileHeader } from '@/components/tip-page/ProfileHeader';
import { StreamlinedAmountSelector } from '@/components/tip-page/StreamlinedAmountSelector';
import { TipperInfo } from '@/components/tip-page/TipperInfo';
import { PaymentMethods } from '@/components/tip-page/PaymentMethods';
import { ConfirmationScreen } from '@/components/tip-page/ConfirmationScreen';

export default function TipPage() {
  const [match, params] = useRoute('/u/:handle');
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  
  // Streamlined tip flow states
  const [currentStep, setCurrentStep] = useState<'select' | 'info' | 'payment' | 'success'>('select');
  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [selectedPayment, setSelectedPayment] = useState<string>('');
  const [tipperInfo, setTipperInfo] = useState<{name: string; contact: string; contactType: 'email' | 'phone'; optIn: boolean} | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [showProUpgrade, setShowProUpgrade] = useState<boolean>(false);
  // Generate consistent session ID for tip attempt persistence (B1)
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [currentTipId, setCurrentTipId] = useState<string | null>(null);

  
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['/api/profiles', params?.handle],
    queryFn: () => fetch(`/api/profiles/${params?.handle}`).then(res => {
      if (!res.ok) throw new Error('Profile not found');
      return res.json();
    }),
    enabled: !!params?.handle
  });

  // Get the profile owner's entitlements to determine which payment methods to show
  const { data: entitlements } = useQuery({
    queryKey: ['/api/entitlements/profile', profile?.userId],
    queryFn: () => fetch(`/api/entitlements/profile/${profile.userId}`).then(res => {
      if (!res.ok) throw new Error('Entitlements not found');
      return res.json();
    }),
    enabled: !!profile?.userId,
    retry: false
  });

  const predefinedAmounts = [5, 10, 15, 20, 25, 50];



  useEffect(() => {
    // 5-minute session window for QR scan tracking
    if (profile) {
      const sessionKey = `qr-session-${profile.id}`;
      const lastScanTime = sessionStorage.getItem(sessionKey);
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;
      
      // Only track if no scan in last 5 minutes
      if (!lastScanTime || (now - parseInt(lastScanTime)) > fiveMinutes) {
        fetch('/api/analytics/page-view', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            profileId: profile.id,
            timestamp: new Date().toISOString()
          })
        }).catch(() => {}); // Silent fail for analytics
        
        // Store timestamp for 5-minute window
        sessionStorage.setItem(sessionKey, now.toString());
      }
    }
  }, [profile]);

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
    setCurrentStep('info');
  };

  const handleCustomAmount = () => {
    const amount = parseFloat(customAmount);
    if (amount && amount > 0) {
      setSelectedAmount(amount);
      setCurrentStep('info');
    }
  };

  const handleTipperInfo = async (info: {name: string; contact: string; contactType: 'email' | 'phone'; optIn: boolean}) => {
    setTipperInfo(info);
    
    try {
      // B3) Create tip attempt in database (idempotent)
      const response = await fetch('/api/tips/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id,
          amount: selectedAmount,
          paymentMethod: 'pending', // Will be updated when payment method is selected
          sessionId,
          tipperName: info.optIn ? info.name : null,
          tipperContactMethod: info.optIn ? info.contactType : null,
          tipperEmail: info.optIn && info.contactType === 'email' ? info.contact : null,
          tipperPhone: info.optIn && info.contactType === 'phone' ? info.contact : null,
          tipperOptIn: info.optIn,
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        setCurrentTipId(result.tip?.id);
        toast({
          title: "Information saved",
          description: "Your tip details have been saved. You can safely refresh the page.",
        });
      }
    } catch (error) {
      console.error('Failed to save tip attempt:', error);
      // Continue anyway - the app should still work without persistence
    }
    
    // Small delay to prevent UI crashes when transitioning
    setTimeout(() => {
      setCurrentStep('payment');
    }, 100);
  };

  const handlePayment = async (method: string) => {
    setSelectedPayment(method);
    
    try {
      // Update existing tip attempt with payment method (B4)
      if (currentTipId) {
        await fetch(`/api/tips/${currentTipId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentMethod: method,
            status: 'pending'
          })
        });
      } else {
        // Fallback: create new tip if attempt not found
        const tipData = {
          profileId: profile.id,
          amount: selectedAmount,
          paymentMethod: method,
          customerName: tipperInfo?.name,
          customerEmail: tipperInfo?.contactType === 'email' ? tipperInfo?.contact : undefined,
          customerPhone: tipperInfo?.contactType === 'phone' ? tipperInfo?.contact : undefined,
          customerContactType: tipperInfo?.contactType,
          rating: 5, // Default rating
          status: 'pending',
          verificationStatus: 'pending',
          deviceInfo: { userAgent: navigator.userAgent },
          sessionId
        };

        const response = await fetch('/api/tips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tipData)
        });

        if (!response.ok) {
          throw new Error('Failed to create tip record');
        }
        
        const result = await response.json();
        setCurrentTipId(result.id);
      }

      // Then open payment app
      let paymentUrl = '';
      const amount = selectedAmount;
      const note = `Tip for ${profile.displayName}`;
      
      switch (method) {
        case 'venmo':
          if (profile.venmoHandle) {
            paymentUrl = `venmo://paycharge?txn=pay&recipients=${profile.venmoHandle}&amount=${amount}&note=${encodeURIComponent(note)}`;
            window.open(`https://venmo.com/u/${profile.venmoHandle}`, '_blank');
          }
          break;
        case 'cashapp':
          if (profile.cashappHandle) {
            paymentUrl = `https://cash.app/$${profile.cashappHandle}/${amount}`;
            window.open(paymentUrl, '_blank');
          }
          break;
        case 'zelle':
          if (profile.zelleInfo) {
            navigator.clipboard.writeText(profile.zelleInfo);
            toast({
              title: "Zelle Email Copied!",
              description: `Send $${amount} to ${profile.zelleInfo} via your bank's Zelle`,
            });
          }
          break;
        case 'paypal':
          if (profile.paypalEmail) {
            paymentUrl = `https://paypal.me/${profile.paypalEmail.replace('@', '')}/${amount}`;
            window.open(paymentUrl, '_blank');
          }
          break;
      }
      
      // Move to confirmation screen
      setTimeout(() => {
        setCurrentStep('success');
      }, 800);
      
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Error",
        description: "Failed to process tip. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleSimpleRating = async (customerRating: number) => {
    try {
      // Create tip record with simple rating
      const tipData = {
        profileId: profile.id,
        amount: selectedAmount,
        paymentMethod: selectedPayment,
        rating: customerRating,
        paymentIntentId: selectedPayment === 'stripe' ? `pi_real_${Date.now()}` : null,
        deviceInfo: { userAgent: navigator.userAgent },
        sessionId: `session_${Date.now()}`,
        status: 'pending', // Start as pending for approval workflow
        verificationStatus: 'pending'
      };

      const response = await fetch('/api/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tipData)
      });

      if (!response.ok) {
        throw new Error('Failed to create tip record');
      }

      const createdTip = await response.json();
      
      // Clear QR scan session after tip completion
      const sessionKey = `qr-session-${profile?.id}`;
      sessionStorage.removeItem(sessionKey);
      
      setCurrentStep('success');
      
    } catch (error) {
      console.error('Tip submission error:', error);
      toast({
        title: "Error",
        description: "Failed to save tip record. Please try again.",
        variant: "destructive"
      });
    }
  };



  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <div className="w-16 h-16 border-4 border-emerald-500/30 rounded-full mx-auto" />
          <p className="text-emerald-100/70">Loading tip page...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-6 max-w-md"
        >
          <div className="text-6xl mb-4">🕵️</div>
          <h1 className="text-3xl font-bold text-white">Profile Not Found</h1>
          <p className="text-emerald-100/70 text-lg">
            This tip page doesn't exist or has been deactivated.
          </p>
          <Button 
            onClick={() => window.history.back()}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </motion.div>
      </div>
    );
  }

  // Check if the current user owns this profile
  const isOwner = isAuthenticated && user && typeof user === 'object' && user !== null && 'id' in user && profile && profile.userId && user.id === profile.userId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      {/* Compact header */}
      <CompactHeader
        isOwner={isOwner}
        isAuthenticated={isAuthenticated}
        onNavigate={setLocation}
        onBack={() => {
          if (currentStep === 'info') setCurrentStep('select');
          else if (currentStep === 'payment') setCurrentStep('info');
          else if (currentStep === 'success') setCurrentStep('payment');
        }}
        showBackButton={currentStep !== 'select'}
      />

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Progress indicator for better UX */}
        <ProgressIndicator currentStep={currentStep} />
        
        <AnimatePresence mode="wait">
          {currentStep === 'select' && (
            <motion.div
              key="select"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <ProfileHeader profile={profile} />
              <StreamlinedAmountSelector
                onAmountSelect={handleAmountSelect}
                predefinedAmounts={predefinedAmounts}
              />
            </motion.div>
          )}

          {currentStep === 'info' && (
            <motion.div
              key="info"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <TipperInfo
                selectedAmount={selectedAmount}
                onInfoSubmit={handleTipperInfo}
                onBack={() => setCurrentStep('select')}
                sessionId={sessionId}
                profileId={profile?.id}
              />
            </motion.div>
          )}

          {currentStep === 'payment' && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Amount confirmation */}
              <div className="text-center">
                <div className="bg-slate-800/60 backdrop-blur-lg border border-emerald-500/30 rounded-2xl p-6 mb-6">
                  <div className="text-4xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                    ${selectedAmount.toFixed(2)}
                  </div>
                  <p className="text-slate-300 mt-2">
                    for <span className="text-emerald-300 font-semibold">{profile?.displayName}</span>
                  </p>
                </div>
              </div>
              
              <PaymentMethods
                profile={profile}
                selectedAmount={selectedAmount}
                onPaymentSelect={handlePayment}
                entitlements={entitlements}
              />
            </motion.div>
          )}

          {currentStep === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ConfirmationScreen
                profile={profile}
                amount={selectedAmount}
                tipperName={tipperInfo?.name || 'Anonymous'}
                onGoogleReview={() => {
                  if (profile.googleReviewUrl) {
                    window.open(profile.googleReviewUrl, '_blank');
                  }
                }}
                onQuickRating={(rating) => {
                  setRating(rating);
                  // Optionally send rating to backend
                }}
                onFinish={() => setLocation('/')}
              />
            </motion.div>
          )}
        
        {/* Upgrade Call-to-Action for non-owners */}
        {!isOwner && profile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-12 mb-8"
          >
            <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 backdrop-blur-lg rounded-2xl p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">Create Your Own Tip Page</h3>
                    <p className="text-white/70 text-sm">Join thousands of professionals earning more with Gratitude.io Pro</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    window.location.href = '/checkout?plan=pro_monthly&amount=4.99';
                  }}
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3l14 9-14 9V3z" />
                  </svg>
                  Upgrade to Pro - $4.99/mo
                </button>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Heart, Sparkles, StarIcon, Send, CheckCircle, ArrowLeft, Gift,
  User, Building, BriefcaseIcon, Shield, Home, Settings, Zap,
  CreditCard, Crown, Wallet, Smartphone, ExternalLink, Banknote, TrendingUp,
  Globe
} from 'lucide-react';
import { processGoogleMapsUrl } from '@/lib/googleMapsHelper';
import { useToast } from '@/hooks/use-toast';

import { useEntitlements } from '@/hooks/useEntitlements';
import { useAuth } from '@/hooks/useAuth';

export default function TipPage() {
  const [match, params] = useRoute('/u/:handle');
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  
  // Multi-step tip flow states
  const [currentStep, setCurrentStep] = useState<'select' | 'payment' | 'review' | 'success'>('select');
  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [selectedPayment, setSelectedPayment] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [review, setReview] = useState<string>('');
  const [tipperName, setTipperName] = useState<string>('');
  const [showProUpgrade, setShowProUpgrade] = useState<boolean>(false);

  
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
    setCurrentStep('payment');
  };

  const handleCustomAmount = () => {
    const amount = parseFloat(customAmount);
    if (amount && amount > 0) {
      setSelectedAmount(amount);
      setCurrentStep('payment');
    }
  };

  const handlePayment = async (method: string) => {
    setSelectedPayment(method);
    
    let paymentUrl = '';
    const amount = selectedAmount;
    const note = `Tip for ${profile.displayName}`;
    
    switch (method) {
      case 'venmo':
        if (profile.venmoHandle) {
          paymentUrl = `venmo://paycharge?txn=pay&recipients=${profile.venmoHandle}&amount=${amount}&note=${encodeURIComponent(note)}`;
          // Fallback for web
          if (!window.location.href.includes('venmo://')) {
            window.open(`https://venmo.com/u/${profile.venmoHandle}`, '_blank');
          } else {
            window.location.href = paymentUrl;
          }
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
          // Copy email to clipboard and show instructions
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
    
    // Go directly to review after payment method selection
    setTimeout(() => {
      setCurrentStep('review');
    }, 1500);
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
  const isOwner = isAuthenticated && user && profile && 'userId' in profile && user.id === (profile as any).userId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      {/* Minimalist Header */}
      <div className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md flex items-center justify-center">
                <Heart className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Gratitude.io</span>
            </div>
            
            {/* Navigation - Show different options based on auth state */}
            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  {isOwner && (
                    <Button
                      variant="ghost" 
                      size="sm"
                      onClick={() => setLocation('/dashboard')}
                      className="text-slate-300 hover:text-white hover:bg-slate-700"
                    >
                      <Settings className="w-4 h-4 mr-1" />
                      Dashboard
                    </Button>
                  )}
                  <Button
                    variant="ghost" 
                    size="sm"
                    onClick={() => setLocation('/')}
                    className="text-slate-300 hover:text-white hover:bg-slate-700"
                  >
                    <Home className="w-4 h-4 mr-1" />
                    Home
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost" 
                  size="sm"
                  onClick={() => setLocation('/')}
                  className="text-slate-300 hover:text-white hover:bg-slate-700"
                >
                  <Home className="w-4 h-4 mr-1" />
                  Home
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <AnimatePresence mode="wait">
          {currentStep === 'select' && (
            <motion.div
              key="select"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8 stagger-container"
            >
              {/* Minimalist Profile Header */}
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className="relative">
                    <Avatar className="w-16 h-16">
                      <AvatarImage 
                        src={profile.avatarUrl || undefined} 
                        alt={profile.displayName || 'Service Professional'}
                        className="object-cover"
                      />
                      <AvatarFallback className="text-lg font-bold bg-emerald-600 text-white">
                        {profile.displayName?.split(' ').map((n: string) => n[0]).join('') || 'SP'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-slate-800 flex items-center justify-center">
                      <CheckCircle className="w-2 h-2 text-white" />
                    </div>
                  </div>
                  
                  {/* Profile Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h1 className="text-xl font-bold text-white">
                        {profile.displayName || `${profile.user?.firstName || ''} ${profile.user?.lastName || ''}`.trim()}
                      </h1>
                      <div className="flex items-center gap-1">
                        {[1,2,3,4,5].map((star) => (
                          <StarIcon key={star} className="w-3 h-3 fill-emerald-400 text-emerald-400" />
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-slate-400 mb-2">
                      <BriefcaseIcon className="w-3 h-3" />
                      <span>{profile.jobTitle || 'Service Professional'}</span>
                      {profile.businessName && (
                        <>
                          <span>at</span>
                          <span className="text-slate-300">{profile.businessName}</span>
                        </>
                      )}
                    </div>
                    
                    {profile.description && (
                      <p className="text-slate-300 text-sm leading-relaxed mb-3">
                        {profile.description}
                      </p>
                    )}
                    
                    {/* Review Links Integration */}
                    {(profile.googleReviewUrl || profile.yelpReviewUrl) && (
                      <div className="flex items-center gap-2 mt-3">
                        <span className="text-xs text-slate-500">Leave a review:</span>
                        {profile.googleReviewUrl && (
                          <button
                            onClick={() => window.open(profile.googleReviewUrl, '_blank')}
                            className="flex items-center gap-1 px-2 py-1 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-600/30 rounded text-xs text-blue-300 transition-colors"
                          >
                            <Globe className="w-3 h-3" />
                            Google
                          </button>
                        )}
                        {profile.yelpReviewUrl && (
                          <button
                            onClick={() => window.open(profile.yelpReviewUrl, '_blank')}
                            className="flex items-center gap-1 px-2 py-1 bg-red-600/20 hover:bg-red-600/30 border border-red-600/30 rounded text-xs text-red-300 transition-colors"
                          >
                            <StarIcon className="w-3 h-3 fill-current" />
                            Yelp
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Minimalist Amount Selection */}
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
                <div className="text-center mb-6">
                  <h2 className="text-lg font-semibold text-white mb-1">Show Your Appreciation</h2>
                  <p className="text-slate-400 text-sm">Choose an amount</p>
                </div>
                
                {/* Clean Tip Amount Grid */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                      {predefinedAmounts.map((amount) => (
                        <motion.button
                          key={amount}
                          onClick={() => handleAmountSelect(amount)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="bg-slate-700 hover:bg-emerald-600 border border-slate-600 hover:border-emerald-500 rounded-lg p-4 transition-all duration-200 group"
                        >
                          <div className="text-center">
                            <div className="text-xl font-bold text-white">
                              ${amount}
                            </div>
                          </div>
                        </motion.button>
                      ))}
                    </div>

                {/* Clean Custom Amount */}
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder="Custom amount"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 h-11 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <Button
                    onClick={handleCustomAmount}
                    disabled={!customAmount || parseFloat(customAmount) <= 0}
                    className="bg-emerald-600 hover:bg-emerald-700 h-11 px-6"
                  >
                    Continue
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {currentStep === 'payment' && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8 stagger-container"
            >
              {/* Animated Amount Confirmation - Responsive Design */}
              <div className="relative">
                {/* Landscape Navigation - Horizontal Layout */}
                <div className="hidden lg:flex items-center justify-between mb-10">
                  <motion.button
                    onClick={() => setCurrentStep('select')}
                    whileHover={{ scale: 1.02, x: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-slate-800/60 via-slate-700/60 to-slate-800/60 hover:from-emerald-600/10 hover:via-teal-600/10 hover:to-emerald-600/10 border border-slate-600/40 hover:border-emerald-400/40 rounded-2xl backdrop-blur-md transition-all duration-400 group shadow-lg hover:shadow-emerald-500/10"
                  >
                    <ArrowLeft className="w-5 h-5 text-slate-300 group-hover:text-emerald-300 transition-colors duration-300" />
                    <span className="text-slate-200 group-hover:text-emerald-100 font-medium tracking-wide text-lg">Change Amount</span>
                  </motion.button>

                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.15, type: "spring", stiffness: 250, damping: 25 }}
                    className="relative"
                  >
                    {/* Beautiful Outer Glow */}
                    <div className="absolute -inset-6 bg-gradient-to-r from-emerald-500/15 via-teal-400/20 to-cyan-400/15 rounded-3xl blur-2xl animate-pulse" />
                    <div className="absolute -inset-3 bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-cyan-400/20 rounded-2xl blur-xl" />
                    
                    {/* Sophisticated Amount Display */}
                    <div className="relative bg-gradient-to-br from-slate-800/95 via-slate-850/95 to-slate-900/95 backdrop-blur-xl border-2 border-emerald-400/20 rounded-2xl px-10 py-8 shadow-2xl shadow-emerald-900/20">
                      {/* Top Highlight */}
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-px bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" />
                      
                      <motion.div
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4, duration: 0.6, ease: "easeOut" }}
                        className="text-center relative"
                      >
                        {/* Main Amount */}
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 via-teal-300/30 to-cyan-400/20 blur-md rounded-xl scale-110" />
                          <div className="relative text-5xl font-black bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent mb-3 tracking-tight">
                            ${selectedAmount.toFixed(2)}
                          </div>
                        </div>
                        
                        {/* Elegant Divider */}
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: "70%" }}
                          transition={{ delay: 0.6, duration: 0.5 }}
                          className="h-px bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent mx-auto mb-3"
                        />
                        
                        {/* Recipient */}
                        <div className="text-slate-300 text-lg font-medium tracking-wide">
                          for <span className="text-emerald-200 font-semibold">{profile?.displayName}</span>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>

                {/* Portrait Navigation - Vertical Layout */}
                <div className="lg:hidden text-center mb-8">
                  <motion.button
                    onClick={() => setCurrentStep('select')}
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-slate-800/60 via-slate-700/60 to-slate-800/60 hover:from-emerald-600/10 hover:via-teal-600/10 hover:to-emerald-600/10 border border-slate-600/40 hover:border-emerald-400/40 rounded-2xl backdrop-blur-md transition-all duration-400 group mb-8 shadow-lg hover:shadow-emerald-500/10"
                  >
                    <ArrowLeft className="w-4 h-4 text-slate-300 group-hover:text-emerald-300 transition-colors duration-300" />
                    <span className="text-slate-200 group-hover:text-emerald-100 font-medium tracking-wide">Change Amount</span>
                  </motion.button>
                  
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, type: "spring", stiffness: 250, damping: 25 }}
                    className="relative inline-block"
                  >
                    {/* Stunning Outer Glow Ring */}
                    <div className="absolute -inset-8 bg-gradient-to-r from-emerald-500/15 via-teal-400/20 via-cyan-400/15 to-emerald-500/15 rounded-[3rem] blur-2xl animate-pulse" />
                    <div className="absolute -inset-4 bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-cyan-400/20 rounded-3xl blur-xl" />
                    
                    {/* Beautiful Amount Display Card */}
                    <div className="relative bg-gradient-to-br from-slate-800/95 via-slate-850/95 to-slate-900/95 backdrop-blur-xl border-2 border-emerald-400/20 rounded-3xl px-12 py-10 shadow-2xl shadow-emerald-900/20">
                      {/* Subtle Inner Highlights */}
                      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-px bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" />
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-16 h-px bg-gradient-to-r from-transparent via-teal-300/30 to-transparent" />
                      
                      <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.4, type: "spring", stiffness: 300, damping: 20 }}
                        className="text-center relative"
                      >
                        {/* Main Amount Display */}
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.6, duration: 0.8, ease: "easeOut" }}
                          className="relative"
                        >
                          {/* Amount Background Glow */}
                          <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 via-teal-300/30 to-cyan-400/20 blur-lg rounded-2xl scale-110" />
                          
                          {/* The Main Amount */}
                          <div className="relative text-6xl sm:text-7xl font-black bg-gradient-to-r from-emerald-300 via-teal-200 via-cyan-300 to-emerald-200 bg-clip-text text-transparent mb-4 tracking-tight">
                            ${selectedAmount.toFixed(2)}
                          </div>
                        </motion.div>
                        
                        {/* Elegant Separator */}
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: "60%" }}
                          transition={{ delay: 0.8, duration: 0.6 }}
                          className="h-px bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent mx-auto mb-4"
                        />
                        
                        {/* Recipient Name */}
                        <motion.div
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 1.0, duration: 0.7 }}
                          className="text-slate-300 text-lg font-medium tracking-wide"
                        >
                          for <span className="text-emerald-200 font-semibold">{profile?.displayName}</span>
                        </motion.div>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Unified Payment Methods - Consistent Responsive Design */}
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-xl border border-slate-700/60 rounded-3xl p-6 lg:p-8 shadow-2xl"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8, duration: 0.6 }}
                  className="text-center mb-8"
                >
                  <h2 className="text-2xl lg:text-3xl font-bold text-white mb-3">Choose Payment Method</h2>
                  <p className="text-slate-400 text-lg">Tap to send your tip securely</p>
                </motion.div>
                
                {/* Unified Payment Grid - Consistent Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                  {profile?.venmoHandle && (
                    <motion.button
                      onClick={() => handlePayment('venmo')}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.0, duration: 0.6 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-300" />
                      <div className="relative bg-gradient-to-br from-slate-800/90 to-slate-900/90 hover:from-slate-700/90 hover:to-slate-800/90 border border-slate-600/60 hover:border-emerald-500/50 rounded-2xl p-6 backdrop-blur-sm transition-all duration-300 shadow-lg group-hover:shadow-xl group-hover:shadow-emerald-500/5">
                        <div className="flex items-center gap-5">
                          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                            <Smartphone className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-white font-bold text-xl mb-1 tracking-wide">Venmo</div>
                            <div className="text-emerald-300 font-semibold text-base tracking-wider opacity-90">@{profile.venmoHandle}</div>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-slate-700/50 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                            <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  )}

                  {profile?.cashappHandle && (
                    <motion.button
                      onClick={() => handlePayment('cashapp')}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.2, duration: 0.6 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-teal-500/10 to-cyan-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-300" />
                      <div className="relative bg-gradient-to-br from-slate-800/90 to-slate-900/90 hover:from-slate-700/90 hover:to-slate-800/90 border border-slate-600/60 hover:border-teal-500/50 rounded-2xl p-6 backdrop-blur-sm transition-all duration-300 shadow-lg group-hover:shadow-xl group-hover:shadow-teal-500/5">
                        <div className="flex items-center gap-5">
                          <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                            <Banknote className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-white font-bold text-xl mb-1 tracking-wide">Cash App</div>
                            <div className="text-teal-300 font-semibold text-base tracking-wider opacity-90">${profile.cashappHandle}</div>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-slate-700/50 flex items-center justify-center group-hover:bg-teal-500/20 transition-colors">
                            <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-teal-400 transition-colors" />
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  )}

                  {profile?.zelleInfo && (
                    <motion.button
                      onClick={() => handlePayment('zelle')}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.4, duration: 0.6 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="group relative overflow-hidden sm:col-span-2 lg:col-span-1 xl:col-span-2"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-300" />
                      <div className="relative bg-gradient-to-br from-slate-800/90 to-slate-900/90 hover:from-slate-700/90 hover:to-slate-800/90 border border-slate-600/60 hover:border-cyan-500/50 rounded-2xl p-6 backdrop-blur-sm transition-all duration-300 shadow-lg group-hover:shadow-xl group-hover:shadow-cyan-500/5">
                        <div className="flex items-center gap-5">
                          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
                            <CreditCard className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1 text-left">
                            <div className="text-white font-bold text-xl mb-1 tracking-wide">Zelle</div>
                            <div className="text-cyan-300 font-semibold text-base tracking-wider opacity-90">{profile.zelleInfo}</div>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-slate-700/50 flex items-center justify-center group-hover:bg-cyan-500/20 transition-colors">
                            <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  )}
                  
                  {/* Always show Stripe option */}
                  <motion.button
                    onClick={() => handlePayment('stripe')}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.6, duration: 0.6 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="group relative overflow-hidden sm:col-span-2 lg:col-span-1 xl:col-span-2"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-300" />
                    <div className="relative bg-gradient-to-br from-slate-800/90 to-slate-900/90 hover:from-slate-700/90 hover:to-slate-800/90 border border-slate-600/60 hover:border-emerald-500/50 rounded-2xl p-6 backdrop-blur-sm transition-all duration-300 shadow-lg group-hover:shadow-xl group-hover:shadow-emerald-500/5">
                      <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                          <CreditCard className="w-8 h-8 text-white" />
                        </div>
                        <div className="flex-1 text-left">
                          <div className="text-white font-bold text-xl mb-1 tracking-wide">Credit/Debit Card</div>
                          <div className="text-emerald-300 font-semibold text-base tracking-wider opacity-90">Secure payment via Stripe</div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-700/50 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                          <CreditCard className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                        </div>
                      </div>
                    </div>
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {currentStep === 'review' && (
            <motion.div
              key="review"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                <div className="text-6xl mb-4">🎉</div>
                <h1 className="text-3xl font-bold text-white mb-2">Payment Initiated!</h1>
                <p className="text-white/70 text-lg mb-4">
                  Your ${selectedAmount} tip is being sent to {profile?.displayName}
                </p>
                
                {/* Enhanced Review Call-to-Action */}
                {(profile?.googleReviewUrl || profile?.yelpReviewUrl) && (
                  <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-xl p-4 mb-6">
                    <p className="text-white text-sm mb-3">
                      Help others find great service - leave a review!
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      {profile.googleReviewUrl && (
                        <Button
                          onClick={() => {
                            // CRITICAL FIX: Process Google Maps URL through helper to get direct review URL
                            const result = processGoogleMapsUrl(profile.googleReviewUrl);
                            const reviewUrl = result.isValid ? result.reviewUrl : profile.googleReviewUrl;
                            window.open(reviewUrl, '_blank');
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                        >
                          <Globe className="w-4 h-4" />
                          Review on Google
                        </Button>
                      )}
                      {profile.yelpReviewUrl && (
                        <Button
                          onClick={() => window.open(profile.yelpReviewUrl, '_blank')}
                          className="bg-red-600 hover:bg-red-700 text-white flex items-center gap-2"
                        >
                          <StarIcon className="w-4 h-4 fill-current" />
                          Review on Yelp
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Simple Star Rating System */}
              <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8">
                <div className="text-center space-y-6">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Rate Your Experience</h3>
                    <p className="text-slate-400">How was your service from {profile?.displayName}?</p>
                  </div>
                  
                  {/* Star Rating */}
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setRating(star)}
                        className="transition-all duration-200"
                      >
                        <StarIcon 
                          className={`w-12 h-12 ${
                            star <= rating 
                              ? 'text-yellow-400 fill-yellow-400' 
                              : 'text-slate-400 hover:text-yellow-300'
                          }`} 
                        />
                      </button>
                    ))}
                  </div>
                  
                  {rating > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <p className="text-slate-300">
                        {rating === 5 ? 'Excellent!' : rating === 4 ? 'Great!' : rating === 3 ? 'Good' : rating === 2 ? 'Fair' : 'Poor'}
                      </p>
                      
                      <div className="flex gap-4 justify-center">
                        <Button
                          onClick={() => handleSimpleRating(rating)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Submit Tip
                        </Button>
                        
                        <Button
                          onClick={() => handleSimpleRating(0)}
                          variant="outline"
                          className="border-slate-600 text-slate-300 hover:bg-slate-700"
                        >
                          Skip Rating
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {currentStep === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center space-y-8"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-cyan-600/20 rounded-3xl blur-2xl" />
                <Card className="relative backdrop-blur-xl bg-black/40 border border-white/20 rounded-3xl overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-cyan-600" />
                  <CardContent className="p-12 text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 10 }}
                      className="w-20 h-20 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6"
                    >
                      <CheckCircle className="w-10 h-10 text-white" />
                    </motion.div>
                    
                    <h1 className="text-3xl font-bold text-white mb-4">
                      Thank You!
                    </h1>
                    <p className="text-white/70 text-lg mb-8">
                      Your ${selectedAmount} tip has been submitted for approval and will appear in {profile.displayName}'s dashboard.
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                      <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-xl p-4">
                        <TrendingUp className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                        <p className="text-sm text-white/80">Tip sent to approval system</p>
                      </div>
                      <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-xl p-4">
                        <Heart className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                        <p className="text-sm text-white/80">Every tip makes a difference</p>
                      </div>
                      <div className="bg-gradient-to-r from-cyan-600/10 to-blue-600/10 border border-cyan-600/30 rounded-xl p-4">
                        <Crown className="w-6 h-6 text-cyan-500 mx-auto mb-2" />
                        <p className="text-sm text-white/80">You're encouraging great service</p>
                      </div>
                    </div>

                    <div className="flex gap-4 justify-center">
                      <Button
                        onClick={() => {
                          setCurrentStep('select');
                          setSelectedAmount(0);
                          setCustomAmount('');
                          setRating(5);
                          setReview('');
                          setTipperName('');

                        }}
                        variant="outline"
                        className="border-white/20 text-white hover:bg-white/10 px-8"
                      >
                        <Gift className="w-4 h-4 mr-2" />
                        Tip Again
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pro Upgrade Banner */}
        {(!profile?.user?.plan || profile?.user?.plan === 'free') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-12 mb-8"
          >
            <Card className="backdrop-blur-xl bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                      <Zap className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">Create Your Own Tip Page</h3>
                      <p className="text-white/70 text-sm">Join thousands of professionals earning more with Gratitude.io Pro</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => {
                      window.location.href = '/checkout?plan=pro_monthly&amount=4.99';
                    }}
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                  >
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade to Pro - $4.99/mo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}


      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, Star, Coffee, Zap, DollarSign, Heart, Sparkles, 
  MessageSquare, StarIcon, Send, CheckCircle, Wallet, 
  Smartphone, Copy, ExternalLink, ArrowLeft, Gift, Crown,
  TrendingUp, Target, Users, Banknote, CreditCard, 
  User, Building, MapPinIcon, BriefcaseIcon, Phone
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { StreamlinedReview } from '@/components/review-system/StreamlinedReview';
import { AvatarUpload } from '@/components/AvatarUpload';

export default function TipPageRedesigned() {
  const [match, params] = useRoute('/u/:handle');
  const { toast } = useToast();
  
  // Multi-step tip flow states
  const [currentStep, setCurrentStep] = useState<'select' | 'payment' | 'review' | 'success'>('select');
  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [selectedPayment, setSelectedPayment] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [review, setReview] = useState<string>('');
  const [tipperName, setTipperName] = useState<string>('');
  
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['/api/profiles', params?.handle],
    queryFn: () => fetch(`/api/profiles/${params?.handle}`).then(res => {
      if (!res.ok) throw new Error('Profile not found');
      return res.json();
    }),
    enabled: !!params?.handle
  });

  const predefinedAmounts = [5, 10, 15, 20, 25, 50];

  useEffect(() => {
    // Track QR scan and page view analytics
    if (profile && params?.handle) {
      // Track QR scan if user came from QR code (detect via referrer or URL params)
      const urlParams = new URLSearchParams(window.location.search);
      const fromQR = urlParams.get('from') === 'qr' || document.referrer === '';
      
      if (fromQR) {
        // Track QR scan for analytics
        fetch('/api/qr/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            userHandle: params.handle,
            metadata: {
              userAgent: navigator.userAgent,
              timestamp: new Date().toISOString(),
              referrer: document.referrer || 'qr_code'
            }
          })
        }).catch(() => {}); // Silent fail for analytics
      }
      
      // Track general page view
      fetch('/api/analytics/page-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          profileId: profile.id,
          timestamp: new Date().toISOString()
        })
      }).catch(() => {}); // Silent fail for analytics
    }
  }, [profile, params?.handle]);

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
          window.location.href = paymentUrl;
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
    }
    
    // Go directly to review after payment method selection
    setTimeout(() => {
      setCurrentStep('review');
    }, 1500);
  };

  const handleReviewComplete = async (reviewData: any) => {
    try {
      // Create tip record with review data included
      const tipData = {
        profileId: profile.id,
        amount: selectedAmount,
        paymentMethod: selectedPayment,
        customerName: reviewData.customerName || null,
        reviewText: reviewData.textFinal || null,
        rating: reviewData.rating || 5,
        timestamp: new Date().toISOString()
      };

      const response = await fetch('/api/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tipData)
      });

      if (response.ok) {
        setCurrentStep('success');
      } else {
        throw new Error('Failed to record tip');
      }
    } catch (error) {
      console.error('Error recording tip:', error);
      // Still show success to user - this is just for analytics
      setCurrentStep('success');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="relative flex items-center justify-center min-h-screen p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md text-center neo-card border border-white/10 bg-black/30 backdrop-blur-xl p-8"
          >
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Profile Not Found</h2>
            <p className="text-gray-300 mb-6">
              The tip page you're looking for doesn't exist or has been removed.
            </p>
            <button 
              onClick={() => window.location.href = '/'}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium py-3 px-6 rounded-lg transition-all"
            >
              Go to Homepage
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  // Get available payment methods
  const paymentMethods = [];
  if (profile.venmoHandle) paymentMethods.push({ id: 'venmo', name: 'Venmo', icon: Phone, color: 'from-blue-500 to-blue-600' });
  if (profile.cashappHandle) paymentMethods.push({ id: 'cashapp', name: 'Cash App', icon: DollarSign, color: 'from-green-500 to-green-600' });
  if (profile.zelleInfo) paymentMethods.push({ id: 'zelle', name: 'Zelle', icon: Banknote, color: 'from-purple-500 to-purple-600' });

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background with floating elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-full blur-xl"
          animate={{
            x: [0, 30, 0],
            y: [0, -20, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute top-3/4 right-1/4 w-24 h-24 bg-gradient-to-r from-orange-500/10 to-amber-500/10 rounded-full blur-xl"
          animate={{
            x: [0, -20, 0],
            y: [0, 15, 0],
            scale: [1, 0.8, 1],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen">
        <div className="max-w-md mx-auto px-4 py-6 sm:px-6 sm:py-8">
          
          {/* Profile Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="relative inline-block mb-4">
              <AvatarUpload
                currentAvatar={profile.profileImageUrl}
                userId={profile.id}
                displayName={profile.displayName}
                onAvatarUpdate={() => {}}
                size="xl"
                showUploadButton={false}
                className="mx-auto border-2 border-emerald-500/30"
              />
              <motion.div
                className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full flex items-center justify-center"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Heart className="w-3 h-3 text-white" />
              </motion.div>
            </div>
            
            <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-emerald-100 bg-clip-text text-transparent mb-2">
              {profile.displayName}
            </h1>
            
            {profile.bio && (
              <p className="text-gray-300 text-sm leading-relaxed mb-4 px-2">
                {profile.bio}
              </p>
            )}
            
            <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <Coffee className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300 text-xs font-medium">Tips Appreciated</span>
            </div>
          </motion.div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            {currentStep === 'select' && (
              <motion.div
                key="select"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* Quick Amounts */}
                <div className="neo-card border border-white/10 bg-black/30 backdrop-blur-xl p-6 rounded-2xl">
                  <h2 className="text-xl font-semibold text-white mb-6 text-center">Choose Amount</h2>
                  
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    {predefinedAmounts.map((amount) => (
                      <motion.button
                        key={amount}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleAmountSelect(amount)}
                        className="relative p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 hover:border-emerald-400/40 transition-all group min-h-[80px] flex flex-col justify-center"
                      >
                        <div className="text-center">
                          <div className="text-lg font-bold text-white mb-1">${amount}</div>
                          <div className="text-xs text-emerald-300">Quick tip</div>
                        </div>
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-br from-emerald-400/0 to-teal-400/0 group-hover:from-emerald-400/5 group-hover:to-teal-400/5 rounded-xl transition-all duration-300"
                        />
                      </motion.button>
                    ))}
                  </div>

                  {/* Custom Amount */}
                  <div className="space-y-3">
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg">$</span>
                      <input
                        type="number"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full pl-8 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white text-center text-xl placeholder-gray-500 focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleCustomAmount}
                      disabled={!customAmount || parseFloat(customAmount) <= 0}
                      className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold rounded-2xl transition-all disabled:cursor-not-allowed text-lg"
                    >
                      Continue with ${customAmount || '0'}
                    </motion.button>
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
                className="space-y-6"
              >
                <div className="neo-card border border-white/10 bg-black/30 backdrop-blur-xl p-6">
                  <div className="text-center mb-6">
                    <h2 className="text-lg font-semibold text-white mb-2">Send ${selectedAmount}</h2>
                    <p className="text-gray-400 text-sm">Choose your payment method</p>
                  </div>

                  <div className="space-y-3">
                    {paymentMethods.map((method) => {
                      const Icon = method.icon;
                      return (
                        <motion.button
                          key={method.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handlePayment(method.id)}
                          className={`w-full p-4 rounded-xl bg-gradient-to-r ${method.color} text-white font-medium transition-all flex items-center justify-center gap-3`}
                        >
                          <Icon className="w-5 h-5" />
                          Pay with {method.name}
                        </motion.button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setCurrentStep('select')}
                    className="w-full mt-4 py-3 text-gray-400 hover:text-white transition-colors"
                  >
                    ← Back to amount
                  </button>
                </div>
              </motion.div>
            )}

            {currentStep === 'review' && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <StreamlinedReview
                  onComplete={handleReviewComplete}
                  tipAmount={selectedAmount}
                  workerName={profile.displayName}
                />
              </motion.div>
            )}

            {currentStep === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-6"
              >
                <div className="neo-card border border-emerald-500/20 bg-black/30 backdrop-blur-xl p-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                    className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4"
                  >
                    <CheckCircle className="w-8 h-8 text-emerald-400" />
                  </motion.div>
                  
                  <h2 className="text-2xl font-bold text-white mb-2">Thank You!</h2>
                  <p className="text-gray-300 mb-6">
                    Your ${selectedAmount} tip means a lot to {profile.displayName}
                  </p>
                  
                  <div className="space-y-3">
                    <motion.div
                      className="flex items-center justify-center gap-2 text-emerald-300"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Heart className="w-4 h-4" />
                      <span className="text-sm">Your kindness makes a difference</span>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
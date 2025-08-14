import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, Share2, Home, Heart, Copy, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SuccessScreenProps {
  profile: any;
  selectedAmount: number;
  selectedPayment: string;
  onHome: () => void;
}

export function SuccessScreen({ profile, selectedAmount, selectedPayment, onHome }: SuccessScreenProps) {
  const { toast } = useToast();

  const copyTipLink = () => {
    const tipLink = `${window.location.origin}/u/${profile.handle}`;
    navigator.clipboard.writeText(tipLink);
    toast({
      title: "Tip link copied!",
      description: "Share this link so others can tip this service provider",
    });
  };

  const shareTipLink = () => {
    const tipLink = `${window.location.origin}/u/${profile.handle}`;
    const text = `Just tipped ${profile.displayName} - they provide amazing service! 💰`;
    
    if (navigator.share) {
      navigator.share({
        title: `Tip ${profile.displayName}`,
        text: text,
        url: tipLink
      });
    } else {
      // Fallback for desktop
      const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(tipLink)}`;
      window.open(twitterUrl, '_blank');
    }
  };

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'venmo': return 'Venmo';
      case 'cashapp': return 'Cash App';
      case 'zelle': return 'Zelle';
      case 'paypal': return 'PayPal';
      case 'stripe': return 'Card';
      default: return method;
    }
  };

  return (
    <motion.div
      key="success"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="text-center space-y-8 max-w-md mx-auto"
    >
      {/* Main success card with confetti effect */}
      <div className="relative">
        {/* Animated background glow */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-teal-500/20 to-cyan-500/20 rounded-3xl blur-2xl animate-pulse" />
        
        <Card className="relative backdrop-blur-xl bg-slate-800/80 border border-emerald-500/30 rounded-3xl overflow-hidden shadow-2xl">
          {/* Top accent line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
          
          <CardContent className="p-8 text-center">
            {/* Success icon with animation */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/50"
            >
              <CheckCircle className="w-10 h-10 text-white" />
            </motion.div>

            {/* Success message */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h1 className="text-3xl font-bold text-white mb-3">
                Tip Sent Successfully! 🎉
              </h1>
              <p className="text-slate-300 text-lg mb-6">
                Your generosity makes a difference
              </p>
            </motion.div>

            {/* Tip summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-slate-700/50 border border-slate-600/50 rounded-xl p-4 mb-6"
            >
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Amount:</span>
                  <span className="text-emerald-400 font-bold text-lg">
                    ${selectedAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">To:</span>
                  <span className="text-white font-medium">{profile?.displayName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Via:</span>
                  <span className="text-slate-300">{getPaymentMethodName(selectedPayment)}</span>
                </div>
              </div>
            </motion.div>

            {/* Call to action */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-slate-400 text-sm mb-6"
            >
              Help others discover great service by sharing this tip page
            </motion.p>
          </CardContent>
        </Card>
      </div>

      {/* Action buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0 }}
        className="space-y-3"
      >
        <div className="flex gap-3">
          <Button
            onClick={copyTipLink}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3"
          >
            <Copy className="w-4 h-4 mr-2" />
            Copy Tip Link
          </Button>
          
          <Button
            onClick={shareTipLink}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-3"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>

        <Button
          onClick={onHome}
          variant="outline"
          className="w-full border-slate-600 text-slate-300 hover:bg-slate-700 py-3"
        >
          <Home className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
      </motion.div>

      {/* Gratitude message */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="text-center"
      >
        <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Heart className="w-4 h-4 text-emerald-500 fill-emerald-500" />
          <span>Powered by Gratitude.io</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
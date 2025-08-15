import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CheckCircle, Star, ExternalLink, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmationScreenProps {
  profile: any;
  amount: number;
  tipperName: string;
  onGoogleReview?: () => void;
  onQuickRating?: (rating: number) => void;
  onFinish: () => void;
}

export function ConfirmationScreen({ 
  profile, 
  amount, 
  tipperName, 
  onGoogleReview, 
  onQuickRating,
  onFinish 
}: ConfirmationScreenProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [showRating, setShowRating] = useState(false);

  const handleRatingSubmit = (selectedRating: number) => {
    setRating(selectedRating);
    onQuickRating?.(selectedRating);
    setTimeout(() => {
      setShowRating(false);
    }, 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center space-y-6"
    >
      {/* Success message */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: "spring" }}
        className="bg-emerald-600/20 border border-emerald-500/30 rounded-2xl p-8 backdrop-blur-lg"
      >
        <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-white" />
        </div>
        
        <h2 className="text-2xl font-bold text-white mb-2">
          Tip Sent Successfully! 🎉
        </h2>
        
        <div className="text-lg text-emerald-100">
          <span className="font-semibold text-emerald-300">${amount.toFixed(2)}</span> sent to{' '}
          <span className="font-semibold text-emerald-300">{profile.displayName}</span>
        </div>
        
        <p className="text-emerald-200/80 text-sm mt-2">
          Thanks {tipperName}! Your generosity is appreciated.
        </p>
      </motion.div>

      {/* Google Review Invitation */}
      {profile.googleReviewUrl && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-blue-600/20 border border-blue-500/30 rounded-2xl p-6 backdrop-blur-lg"
        >
          <h3 className="text-lg font-semibold text-white mb-2">
            Help others find great service
          </h3>
          <p className="text-blue-100 text-sm mb-4">
            Share your experience on Google to help {profile.displayName} grow their business
          </p>
          
          <div className="flex gap-3 justify-center">
            <Button
              onClick={onGoogleReview}
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              Leave Google Review
            </Button>
            <Button
              onClick={() => setShowRating(true)}
              variant="outline"
              className="border-blue-500 text-blue-300 hover:bg-blue-600/20"
            >
              Quick Rating Instead
            </Button>
          </div>
        </motion.div>
      )}

      {/* Quick Rating Section */}
      {showRating && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-6 backdrop-blur-lg"
        >
          <h3 className="text-lg font-semibold text-white mb-3">
            How was your experience?
          </h3>
          <div className="flex justify-center gap-2 mb-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleRatingSubmit(star)}
                className={cn(
                  "transition-all duration-200 hover:scale-110",
                  rating && star <= rating ? "text-emerald-400" : "text-slate-600 hover:text-slate-400"
                )}
              >
                <Star 
                  className={cn(
                    "w-8 h-8",
                    rating && star <= rating ? "fill-current" : ""
                  )}
                />
              </button>
            ))}
          </div>
          {rating && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-emerald-300 text-sm"
            >
              Thanks for the {rating}-star rating!
            </motion.p>
          )}
        </motion.div>
      )}

      {/* Finish Button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <Button
          onClick={onFinish}
          className="bg-slate-700 hover:bg-slate-600 text-white px-8 py-3 flex items-center gap-2 mx-auto"
        >
          <Home className="w-4 h-4" />
          Finish
        </Button>
      </motion.div>

      {/* Footer message */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-slate-400 text-sm"
      >
        Thank you for supporting local service professionals! 💚
      </motion.p>
    </motion.div>
  );
}
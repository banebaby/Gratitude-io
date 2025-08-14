import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { StarIcon, Send, Globe, ArrowLeft, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReviewStepProps {
  profile: any;
  selectedAmount: number;
  selectedPayment: string;
  onSubmitRating: (rating: number) => void;
  onBack: () => void;
}

type ReviewSubStep = 'rating' | 'google-review' | 'completed';

export function ReviewStep({ 
  profile, 
  selectedAmount, 
  selectedPayment, 
  onSubmitRating, 
  onBack 
}: ReviewStepProps) {
  const [currentSubStep, setCurrentSubStep] = useState<ReviewSubStep>('rating');
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);

  const getRatingText = (rating: number) => {
    if (rating === 5) return { text: 'Excellent!', color: 'text-emerald-400' };
    if (rating === 4) return { text: 'Great!', color: 'text-emerald-300' };
    if (rating === 3) return { text: 'Good', color: 'text-yellow-400' };
    if (rating === 2) return { text: 'Fair', color: 'text-orange-400' };
    return { text: 'Poor', color: 'text-red-400' };
  };

  const handleSubmitRating = (rating: number) => {
    // Move to the Google review step if available, otherwise complete
    if (profile?.googleReviewUrl) {
      setCurrentSubStep('google-review');
    } else {
      setCurrentSubStep('completed');
    }
  };

  const handleSkipGoogleReview = () => {
    setCurrentSubStep('completed');
  };

  const handleGoogleReview = () => {
    window.open(profile.googleReviewUrl, '_blank');
    setCurrentSubStep('completed');
  };

  // If completed, proceed to success automatically
  React.useEffect(() => {
    if (currentSubStep === 'completed') {
      // Short delay to show transition, then proceed to success
      const timer = setTimeout(() => {
        onSubmitRating(rating);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentSubStep, rating, onSubmitRating]);

  return (
    <motion.div
      key="review"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      {/* Back button - only show on first step */}
      {currentSubStep === 'rating' && (
        <motion.button
          onClick={onBack}
          whileHover={{ scale: 1.02, x: -2 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-emerald-300 transition-colors duration-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to payment</span>
        </motion.button>
      )}

      <AnimatePresence mode="wait">
        {/* Step 1: Rating Submission */}
        {currentSubStep === 'rating' && (
          <motion.div
            key="rating-step"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Success message */}
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="text-6xl mb-4"
              >
                🎉
              </motion.div>
              <h1 className="text-3xl font-bold text-white mb-2">Payment Initiated!</h1>
              <p className="text-slate-300 text-lg mb-4">
                Your ${selectedAmount.toFixed(2)} tip is being sent to {profile?.displayName}
              </p>
            </div>

            {/* Interactive star rating */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-8 shadow-xl"
            >
              <div className="text-center space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">Rate Your Experience</h3>
                  <p className="text-slate-400">How was your service from {profile?.displayName}?</p>
                </div>
                
                {/* Enhanced star rating with hover effects */}
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.button
                      key={star}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      className="transition-all duration-200 relative"
                    >
                      <StarIcon 
                        className={cn(
                          "w-10 h-10 sm:w-12 sm:h-12 transition-all duration-200",
                          star <= (hoveredRating || rating)
                            ? 'text-yellow-400 fill-yellow-400 drop-shadow-lg' 
                            : 'text-slate-500 hover:text-yellow-300'
                        )}
                      />
                      {star <= (hoveredRating || rating) && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute inset-0 bg-yellow-400/20 rounded-full blur-md -z-10"
                        />
                      )}
                    </motion.button>
                  ))}
                </div>
                
                {/* Rating feedback */}
                {rating > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <p className={cn("text-lg font-semibold", getRatingText(rating).color)}>
                      {getRatingText(rating).text}
                    </p>
                    
                    <div className="flex gap-3 justify-center flex-wrap">
                      <Button
                        onClick={() => handleSubmitRating(rating)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 font-medium"
                        size="lg"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Submit Tip & Rating
                      </Button>
                      
                      <Button
                        onClick={() => handleSubmitRating(0)}
                        variant="outline"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700 px-6 py-3"
                        size="lg"
                      >
                        Skip Rating
                      </Button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Step 2: Google Review Request */}
        {currentSubStep === 'google-review' && (
          <motion.div
            key="google-review-step"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="text-6xl mb-4"
              >
                ⭐
              </motion.div>
              <h1 className="text-3xl font-bold text-white mb-2">Thank you!</h1>
              <p className="text-slate-300 text-lg mb-6">
                Your tip and rating have been submitted. One more quick favor...
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-8 shadow-xl"
            >
              <div className="text-center space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">Help others find {profile?.displayName}</h3>
                  <p className="text-slate-400">
                    Would you like to leave a Google review to help future customers?
                  </p>
                </div>
                
                <div className="flex gap-3 justify-center flex-wrap">
                  <Button
                    onClick={handleGoogleReview}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 font-medium"
                    size="lg"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Review on Google
                  </Button>
                  
                  <Button
                    onClick={handleSkipGoogleReview}
                    variant="outline"
                    className="border-slate-600 text-slate-300 hover:bg-slate-700 px-6 py-3"
                    size="lg"
                  >
                    Skip Review
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Step 3: Completion (transitional) */}
        {currentSubStep === 'completed' && (
          <motion.div
            key="completed-step"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5 }}
            className="text-center space-y-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
              className="text-8xl mb-4"
            >
              ✨
            </motion.div>
            <h1 className="text-3xl font-bold text-white mb-2">All Done!</h1>
            <p className="text-slate-300 text-lg">
              Redirecting to success page...
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
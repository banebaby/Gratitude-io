import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Star, MessageSquare, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OptionalReviewProps {
  profile: any;
  onReviewSubmit: (rating: number, review?: string) => void;
  onSkip: () => void;
}

export function OptionalReview({ profile, onReviewSubmit, onSkip }: OptionalReviewProps) {
  const [rating, setRating] = useState<number>(5);
  const [review, setReview] = useState<string>('');

  const handleSubmit = () => {
    onReviewSubmit(rating, review);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl space-y-6"
    >
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">
          How was your experience?
        </h2>
        <p className="text-slate-400">
          Help {profile.displayName} by leaving a quick review
        </p>
      </div>

      {/* Star rating */}
      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => setRating(star)}
            className={cn(
              "transition-all duration-200 hover:scale-110",
              star <= rating ? "text-emerald-400" : "text-slate-600"
            )}
          >
            <Star 
              className={cn(
                "w-8 h-8",
                star <= rating ? "fill-current" : ""
              )}
            />
          </button>
        ))}
      </div>

      {/* Optional comment */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          Leave a comment (optional)
        </label>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder={`Tell others about your experience with ${profile.displayName}...`}
          className="w-full h-20 bg-slate-700/80 border-slate-600 text-white placeholder:text-slate-400 rounded-lg p-3 resize-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200"
          maxLength={200}
        />
        <div className="text-xs text-slate-500 text-right">
          {review.length}/200
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          onClick={onSkip}
          variant="outline"
          className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
        >
          Skip
        </Button>
        <Button
          onClick={handleSubmit}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700"
        >
          Submit Review
        </Button>
      </div>

      {/* Google review prompt for 4+ stars */}
      {rating >= 4 && profile.googleReviewUrl && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-blue-600/20 border border-blue-500/30 rounded-lg p-4 text-center"
        >
          <p className="text-blue-100 text-sm mb-3">
            Love to share your experience on Google?
          </p>
          <Button
            onClick={() => window.open(profile.googleReviewUrl, '_blank')}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Leave Google Review
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
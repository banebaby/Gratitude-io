import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Send, Edit, ArrowLeft, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface StreamlinedReviewProps {
  profileId: string;
  sessionId: string;
  tipId?: string;
  staffName?: string;
  onComplete?: (reviewData: any) => void;
  tipAmount?: number;
  paymentMethod?: string;
  onSkip?: () => void;
  onClose?: () => void;
}

interface ReviewChip {
  id: string;
  label: string;
  selected: boolean;
}

interface ReviewSuggestion {
  id: string;
  text: string;
  templateId: string;
  chips: string[];
}

export function StreamlinedReview({ 
  profileId, 
  sessionId, 
  tipId, 
  staffName, 
  onComplete, 
  tipAmount,
  paymentMethod,
  onSkip,
  onClose 
}: StreamlinedReviewProps) {
  const [step, setStep] = useState<'stars' | 'quick-review' | 'low-rating' | 'custom' | 'success'>('stars');
  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [suggestion, setSuggestion] = useState<ReviewSuggestion | null>(null);
  const [customText, setCustomText] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [chips, setChips] = useState<ReviewChip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const { toast } = useToast();

  // Available chips based on rating
  const getAvailableChips = (rating: number): ReviewChip[] => {
    if (rating >= 4) {
      return [
        { id: 'friendly', label: 'Friendly', selected: false },
        { id: 'fast', label: 'Fast', selected: false },
        { id: 'careful', label: 'Handled with care', selected: false },
        { id: 'clean', label: 'Clean service', selected: false },
        { id: 'polite', label: 'Polite', selected: false },
        { id: 'above-beyond', label: 'Went above & beyond', selected: false },
      ];
    } else {
      return [
        { id: 'wait-time', label: 'Wait time', selected: false },
        { id: 'attitude', label: 'Attitude', selected: false },
        { id: 'care', label: 'Care handling', selected: false },
        { id: 'payment', label: 'Payment issues', selected: false },
        { id: 'other', label: 'Other', selected: false },
      ];
    }
  };

  // Generate review suggestion
  const generateSuggestion = async (rating: number) => {
    try {
      const response = await fetch('/api/review/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          rating,
          staff_name: staffName,
          context: 'service',
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setSuggestion(data);
      }
    } catch (error) {
      console.error('Failed to generate suggestion:', error);
    }
  };

  // Handle star selection
  const handleStarClick = async (selectedRating: number) => {
    setRating(selectedRating);
    setStartTime(Date.now());
    
    // Track analytics event
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId,
          sessionId,
          eventType: 'review_rating_selected',
          eventData: { rating: selectedRating },
        }),
      });
    } catch (error) {
      console.error('Failed to track rating event:', error);
    }

    // Set available chips
    setChips(getAvailableChips(selectedRating));

    if (selectedRating >= 4) {
      // High rating - go to quick review
      await generateSuggestion(selectedRating);
      setStep('quick-review');
    } else {
      // Low rating - go to feedback flow
      setStep('low-rating');
    }
  };

  // Handle chip toggle
  const toggleChip = async (chipId: string) => {
    setChips(prev => prev.map(chip => 
      chip.id === chipId ? { ...chip, selected: !chip.selected } : chip
    ));
    
    // Track analytics event
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId,
          sessionId,
          eventType: 'review_chip_toggled',
          eventData: { chip: chipId, on_off: !chips.find(c => c.id === chipId)?.selected },
        }),
      });
    } catch (error) {
      console.error('Failed to track chip event:', error);
    }
  };

  // Submit review
  const submitReview = async (finalText: string, usedGenerated: boolean = false) => {
    setIsLoading(true);
    
    const selectedChips = chips.filter(c => c.selected).map(c => c.id);
    const timeToSubmit = Date.now() - startTime;
    
    try {
      const response = await fetch('/api/review/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId,
          sessionId,
          tipId,
          rating,
          textFinal: finalText,
          textGenerated: suggestion?.text,
          templateId: suggestion?.templateId,
          chipsSelected: selectedChips,
          customerName: customerName || null,
          isPublic,
          usedGenerated,
          timeToSubmitMs: timeToSubmit,
        }),
      });

      if (response.ok) {
        const reviewData = await response.json();
        
        // Track success event
        await fetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profileId,
            sessionId,
            eventType: 'review_submitted',
            eventData: { 
              reviewId: reviewData.reviewId, 
              rating, 
              isPublic, 
              usedGenerated, 
              timeToSubmitMs: timeToSubmit 
            },
          }),
        });

        setStep('success');
        setTimeout(() => {
          onComplete?.(reviewData);
        }, 2000);
      } else {
        throw new Error('Failed to submit review');
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
      toast({
        title: "Submission failed",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Submit low rating feedback
  const submitFeedback = async () => {
    setIsLoading(true);
    
    const selectedIssues = chips.filter(c => c.selected).map(c => c.id);
    
    try {
      const response = await fetch('/api/review/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId,
          sessionId,
          rating,
          issues: selectedIssues,
          notes: customText,
        }),
      });

      if (response.ok) {
        // Track feedback event
        await fetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profileId,
            sessionId,
            eventType: 'review_feedback_submitted',
            eventData: { rating, issues: selectedIssues },
          }),
        });

        setStep('success');
        setTimeout(() => {
          onComplete?.({ type: 'feedback', rating, issues: selectedIssues });
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      toast({
        title: "Submission failed",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-black/80 backdrop-blur-xl rounded-2xl overflow-hidden">
      <AnimatePresence mode="wait">
        {step === 'stars' && (
          <motion.div
            key="stars"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-8"
          >
            <h2 className="text-2xl font-bold text-white text-center mb-2">
              Rate Your Experience
            </h2>
            <p className="text-white/70 text-center mb-8">
              How was your service today?
            </p>
            
            <div className="flex justify-center gap-3 mb-8">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleStarClick(star)}
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(0)}
                  className="p-2 transition-transform hover:scale-110"
                  aria-label={`${star} star${star !== 1 ? 's' : ''}`}
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoveredStar || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-white/30 hover:text-white/50'
                    }`}
                  />
                </button>
              ))}
            </div>

            {(onClose || onSkip) && (
              <Button 
                variant="ghost" 
                onClick={onSkip || onClose} 
                className="w-full text-white/70 hover:text-white hover:bg-white/10"
              >
                Skip Review
              </Button>
            )}
          </motion.div>
        )}

        {step === 'quick-review' && (
          <motion.div
            key="quick-review"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-8"
          >
            <div className="flex items-center gap-2 mb-6">
              <button
                onClick={() => setStep('stars')}
                className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold text-white">Leave a Review</h2>
            </div>

            {suggestion && (
              <div className="space-y-4">
                <div className="p-4 bg-white/10 rounded-lg">
                  <p className="text-white italic">"{suggestion.text}"</p>
                </div>
                
                <Button
                  onClick={() => submitReview(suggestion.text, true)}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isLoading ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            )}
          </motion.div>
        )}

        {step === 'low-rating' && (
          <motion.div
            key="low-rating"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <button
                onClick={() => setStep('stars')}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold text-gray-900">Help Us Improve</h2>
            </div>

            <p className="text-gray-600 mb-4">
              What went wrong? Your feedback helps us serve you better.
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => toggleChip(chip.id)}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    chip.selected
                      ? 'bg-red-500 text-white border-red-500'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-red-500'
                  }`}
                  aria-pressed={chip.selected}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <Textarea
              placeholder="Tell us more (optional)"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="mb-4"
              rows={3}
            />

            <div className="flex gap-2">
              <Button
                onClick={submitFeedback}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? 'Sending...' : 'Send Privately'}
              </Button>
              <Button
                variant="outline"
                onClick={() => setStep('custom')}
                className="flex-1"
              >
                Post Publicly Anyway
              </Button>
            </div>
          </motion.div>
        )}

        {step === 'custom' && (
          <motion.div
            key="custom"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <button
                onClick={() => setStep(rating >= 4 ? 'quick-review' : 'low-rating')}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold text-gray-900">Write Review</h2>
            </div>

            <Textarea
              placeholder="Share your experience..."
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="mb-4"
              rows={4}
            />

            <div className="flex flex-wrap gap-2 mb-4">
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => toggleChip(chip.id)}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    chip.selected
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-blue-500'
                  }`}
                  aria-pressed={chip.selected}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <Input
              placeholder="Your name (optional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mb-4"
            />

            <label className="flex items-center gap-2 text-sm text-gray-600 mb-4">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded"
              />
              Post publicly
            </label>

            <Button
              onClick={() => submitReview(customText, false)}
              disabled={isLoading || !customText.trim()}
              className="w-full"
            >
              <Send className="w-4 h-4 mr-2" />
              {isLoading ? 'Submitting...' : 'Submit Review'}
            </Button>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 text-center"
          >
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
            <p className="text-gray-600">
              Your {rating < 4 ? 'feedback has been sent' : 'review has been posted'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default StreamlinedReview;
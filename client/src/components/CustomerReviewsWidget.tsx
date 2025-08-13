import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import GlassCard from "./glass-card";
import { AnimatedCounter } from "./animated-counter";

interface ReviewStats {
  totalReviews: number;
  averageRating: number;
  ratingBreakdown: Array<{
    rating: number;
    count: number;
    percentage: number;
  }>;
  recentReviews: Array<{
    id: string;
    rating: number;
    textFinal: string;
    customerName: string;
    createdAt: string;
  }>;
}

interface CustomerReviewsWidgetProps {
  profileId?: string;
}

export default function CustomerReviewsWidget({ profileId }: CustomerReviewsWidgetProps) {
  const { data: reviewStats } = useQuery<ReviewStats>({
    queryKey: [`/api/reviews/stats/${profileId}`],
    enabled: !!profileId,
  });

  if (!reviewStats || reviewStats.totalReviews === 0) {
    return (
      <GlassCard className="p-6">
        <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-400" />
          Customer Reviews
        </h3>
        <div className="text-gray-400 text-center py-8">
          No reviews yet. Encourage customers to leave feedback after tipping!
        </div>
      </GlassCard>
    );
  }

  const renderStars = (rating: number, size: "sm" | "lg" = "sm") => {
    const starSize = size === "lg" ? "w-6 h-6" : "w-4 h-4";
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-400"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <GlassCard className="p-6">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
        <Star className="w-5 h-5 text-yellow-400" />
        Customer Reviews
      </h3>

      {/* Overall Rating */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="text-center">
          <div className="text-4xl font-bold text-white mb-2">
            {reviewStats.averageRating.toFixed(1)}
          </div>
          {renderStars(Math.round(reviewStats.averageRating), "lg")}
          <div className="text-gray-400 mt-2">
            Based on <AnimatedCounter value={reviewStats.totalReviews} /> reviews
          </div>
        </div>

        {/* Rating Breakdown */}
        <div className="space-y-2">
          {reviewStats.ratingBreakdown.map((breakdown) => (
            <div key={breakdown.rating} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-12">
                <span className="text-white text-sm">{breakdown.rating}</span>
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              </div>
              <div className="flex-1 bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-yellow-400 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${breakdown.percentage}%` }}
                />
              </div>
              <span className="text-gray-400 text-xs w-8">{breakdown.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Reviews */}
      {reviewStats.recentReviews.length > 0 && (
        <div>
          <h4 className="text-lg font-semibold text-white mb-4">Recent Reviews</h4>
          <div className="space-y-4 max-h-80 overflow-y-auto">
            {reviewStats.recentReviews.map((review) => (
              <div key={review.id} className="p-4 bg-gray-800/50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {renderStars(review.rating)}
                    <span className="text-white font-medium">
                      {review.customerName || "Anonymous"}
                    </span>
                  </div>
                  <span className="text-gray-400 text-xs">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {review.textFinal && (
                  <p className="text-gray-300 text-sm italic">"{review.textFinal}"</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
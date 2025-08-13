import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import StreamlinedReview from '@/components/review-system/StreamlinedReview';
import GlassCard from '@/components/glass-card';

export default function ReviewDemo() {
  const handleReviewComplete = (reviewData: any) => {
    console.log('Review completed:', reviewData);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard">
            <button className="p-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <h1 className="text-3xl font-bold text-white">Review System Demo</h1>
        </div>

        <div className="grid gap-6">
          <GlassCard className="p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Streamlined Review Experience</h2>
            <p className="text-gray-300 mb-6">
              Experience our new intelligent review system with:
            </p>
            <ul className="space-y-2 text-gray-300 mb-6">
              <li>• Animated star rating with smooth interactions</li>
              <li>• AI-powered review suggestions for 4+ star ratings</li>
              <li>• Smart chips for quick feedback selection</li>
              <li>• Dedicated feedback flow for improvement areas</li>
              <li>• Real-time analytics tracking</li>
              <li>• Anti-redundancy system for unique suggestions</li>
            </ul>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Try the Review System</h3>
            <StreamlinedReview
              profileId="7e9fb1be-aeba-4b51-9581-88ec4bb51205"
              sessionId={`demo_${Date.now()}`}
              staffName="Demo Staff"
              onComplete={handleReviewComplete}
            />
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Key Features</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg"
                >
                  <h4 className="text-green-400 font-semibold mb-2">High Rating Flow (4-5 stars)</h4>
                  <p className="text-gray-300 text-sm">
                    Quick review with AI suggestions, customizable chips, and one-click submission
                  </p>
                </motion.div>
                
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg"
                >
                  <h4 className="text-blue-400 font-semibold mb-2">Analytics Tracking</h4>
                  <p className="text-gray-300 text-sm">
                    Comprehensive event tracking for optimization insights
                  </p>
                </motion.div>
              </div>
              
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg"
                >
                  <h4 className="text-orange-400 font-semibold mb-2">Low Rating Flow (1-3 stars)</h4>
                  <p className="text-gray-300 text-sm">
                    Private feedback collection with issue categorization
                  </p>
                </motion.div>
                
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg"
                >
                  <h4 className="text-purple-400 font-semibold mb-2">Smart Suggestions</h4>
                  <p className="text-gray-300 text-sm">
                    Template-based unique review generation with similarity checks
                  </p>
                </motion.div>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
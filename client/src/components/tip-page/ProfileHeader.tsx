import React from 'react';
import { motion } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { StarIcon, CheckCircle, BriefcaseIcon, Globe } from 'lucide-react';

interface ProfileHeaderProps {
  profile: any;
}

export function ProfileHeader({ profile }: ProfileHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl"
    >
      <div className="flex items-center gap-4">
        {/* Avatar with verification badge */}
        <div className="relative">
          <Avatar className="w-16 h-16 border-2 border-slate-600">
            <AvatarImage 
              src={profile.avatarUrl || undefined} 
              alt={profile.displayName || 'Service Professional'}
              className="object-cover"
            />
            <AvatarFallback className="text-lg font-bold bg-emerald-600 text-white">
              {profile.displayName?.split(' ').map((n: string) => n[0]).join('') || 'SP'}
            </AvatarFallback>
          </Avatar>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
            className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-slate-800 flex items-center justify-center"
          >
            <CheckCircle className="w-2.5 h-2.5 text-white" />
          </motion.div>
        </div>
        
        {/* Profile information */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-xl font-bold text-white">
              {profile.displayName || `${profile.user?.firstName || ''} ${profile.user?.lastName || ''}`.trim()}
            </h1>
            <div className="flex items-center gap-0.5">
              {[1,2,3,4,5].map((star) => (
                <StarIcon key={star} className="w-3 h-3 fill-emerald-400 text-emerald-400" />
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-slate-400 mb-2">
            <BriefcaseIcon className="w-3.5 h-3.5" />
            <span>{profile.jobTitle || 'Service Professional'}</span>
            {profile.businessName && (
              <>
                <span className="text-slate-500">at</span>
                <span className="text-slate-300 font-medium">{profile.businessName}</span>
              </>
            )}
          </div>
          
          {profile.description && (
            <p className="text-slate-300 text-sm leading-relaxed mb-3 max-w-md">
              {profile.description}
            </p>
          )}
          
          {/* Review links with improved styling */}
          {(profile.googleReviewUrl || profile.yelpReviewUrl) && (
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs text-slate-500">Leave a review:</span>
              {profile.googleReviewUrl && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => window.open(profile.googleReviewUrl, '_blank')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-600/30 hover:border-blue-500/50 rounded-lg text-xs text-blue-300 transition-all duration-200"
                >
                  <Globe className="w-3 h-3" />
                  Google
                </motion.button>
              )}
              {profile.yelpReviewUrl && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => window.open(profile.yelpReviewUrl, '_blank')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 border border-red-600/30 hover:border-red-500/50 rounded-lg text-xs text-red-300 transition-all duration-200"
                >
                  <StarIcon className="w-3 h-3 fill-current" />
                  Yelp
                </motion.button>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
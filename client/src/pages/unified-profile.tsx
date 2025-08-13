import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { AvatarUpload } from "@/components/AvatarUploadSimple";
import SpiralLoader from "@/components/SpiralLoader";
import { processGoogleMapsUrl, processYelpReviewUrl } from "@/lib/googleMapsHelper";
import { 
  User, 
  ChevronRight, 
  CheckCircle, 
  Clock, 
  Save, 
  ExternalLink, 
  AlertCircle,
  Camera,
  Briefcase,
  CreditCard,
  Star,
  Globe,
  Shield,
  Sparkles
} from "lucide-react";

export default function UnifiedProfile() {
  const [, setLocation] = useLocation();
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get existing profile
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['/api/profiles/me'],
    retry: false,
  });

  const [formData, setFormData] = useState({
    displayName: '',
    handle: '',
    jobTitle: '',
    bio: '',
    venmoHandle: '',
    cashappHandle: '',
    zelleInfo: '',
    paypalEmail: '',
    googleReviewUrl: '',
    yelpReviewUrl: '',
    avatarUrl: ''
  });

  const [googleMapsValidation, setGoogleMapsValidation] = useState<{
    isValid: boolean;
    reviewUrl?: string;
    businessName?: string | null;
    error?: string;
  } | null>(null);

  const [yelpValidation, setYelpValidation] = useState<{
    isValid: boolean;
    reviewUrl?: string;
    error?: string;
  } | null>(null);

  // Update form when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        displayName: (profile as any).displayName || '',
        handle: (profile as any).handle || '',
        jobTitle: (profile as any).jobTitle || '',
        bio: (profile as any).bio || '',
        venmoHandle: (profile as any).venmoHandle || '',
        cashappHandle: (profile as any).cashappHandle || '',
        zelleInfo: (profile as any).zelleInfo || '',
        paypalEmail: (profile as any).paypalEmail || '',
        googleReviewUrl: (profile as any).googleReviewUrl || '',
        yelpReviewUrl: (profile as any).yelpReviewUrl || '',
        avatarUrl: (profile as any).avatarUrl || ''
      });
    }
  }, [profile]);

  const saveProfileMutation = useMutation({
    mutationFn: (data: any) => {
      if (profile) {
        return apiRequest('PUT', '/api/profiles', data);
      } else {
        return apiRequest('POST', '/api/profiles', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/profiles/me'] });
      toast({
        title: "Profile saved!",
        description: "Your changes have been saved successfully.",
      });
      
      // If this was initial setup, redirect to QR setup as per the flow
      if (!profile) {
        setTimeout(() => {
          setLocation('/qr-links');
        }, 1000); // Brief delay to show success message
      }
    },
    onError: (error: any) => {
      toast({
        title: "Save failed",
        description: error.message || "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    }
  });

  const deleteProfileMutation = useMutation({
    mutationFn: () => apiRequest('DELETE', '/api/profiles'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/profiles/me'] });
      toast({
        title: "Profile deleted",
        description: "Your profile has been deleted successfully.",
      });
      setLocation('/dashboard');
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete profile. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Special handling for Google Maps URL
    if (field === 'googleReviewUrl' && value.trim()) {
      const result = processGoogleMapsUrl(value.trim());
      setGoogleMapsValidation(result);
      
      // If valid, automatically use the converted review URL
      if (result.isValid && result.reviewUrl) {
        setFormData(prev => ({
          ...prev,
          googleReviewUrl: result.reviewUrl
        }));
      }
    } else if (field === 'googleReviewUrl' && !value.trim()) {
      setGoogleMapsValidation(null);
    }

    // Special handling for Yelp URL
    if (field === 'yelpReviewUrl' && value.trim()) {
      const result = processYelpReviewUrl(value.trim());
      setYelpValidation(result);
      
      // If valid, automatically use the converted review URL
      if (result.isValid && result.reviewUrl) {
        setFormData(prev => ({
          ...prev,
          yelpReviewUrl: result.reviewUrl
        }));
      }
    } else if (field === 'yelpReviewUrl' && !value.trim()) {
      setYelpValidation(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.displayName || !formData.handle) {
      toast({
        title: "Missing information",
        description: "Please complete display name and handle",
        variant: "destructive",
      });
      return;
    }

    saveProfileMutation.mutate(formData);
  };

  // Show overlay loading instead of separate page
  const showProfileLoader = profileLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 relative">
      {/* Blur overlay during loading */}
      {showProfileLoader && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-md" />
      )}
      {/* Header - Clean and Consistent */}
      <div className="relative bg-gradient-to-br from-slate-900/60 via-slate-800/90 to-slate-900/60 backdrop-blur-xl border-b border-slate-700/30">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/8 via-transparent to-teal-500/6" />
        
        <div className="relative max-w-4xl mx-auto px-8 py-16">
          <div className="text-center space-y-6">
            
            {/* Avatar display for existing profiles */}
            {(profile as any)?.avatarUrl && (
              <div className="flex justify-center mb-8">
                <div className="relative w-24 h-24 rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600 p-0.5 shadow-xl">
                  <img 
                    src={(profile as any).avatarUrl} 
                    alt={(profile as any).displayName || "Profile"} 
                    className="w-full h-full object-cover rounded-full bg-slate-900"
                  />
                </div>
              </div>
            )}

            {/* Title */}
            <h1 className="text-4xl md:text-5xl font-light text-white tracking-tight">
              {profile ? "Edit Profile" : "Setup Profile"}
            </h1>
            
            {/* Subtitle */}
            <p className="text-xl text-slate-300/90 font-light max-w-2xl mx-auto">
              {profile 
                ? "Update your professional details" 
                : "Create your professional presence"
              }
            </p>

            {/* Progress indicator */}
            {!profile && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <span className="text-sm text-emerald-400/80 font-medium">STEP 1 OF 2</span>
                <div className="flex gap-2">
                  <div className="w-8 h-1.5 bg-emerald-400/80 rounded-full"></div>
                  <div className="w-8 h-1.5 bg-slate-600/40 rounded-full"></div>
                </div>
              </div>
            )}
          </div>

          {/* Cancel button */}
          <div className="absolute top-8 right-8">
            <button
              onClick={() => setLocation('/dashboard')}
              className="px-6 py-3 bg-slate-800/60 hover:bg-slate-700/80 border border-slate-600/30 hover:border-slate-500/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 backdrop-blur-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="space-y-8">

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Avatar Section - Premium Aesthetic Design */}
            <div className="relative group">
              {/* Outer glow effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-emerald-600/20 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
              
              <div className="relative bg-gradient-to-br from-slate-900/80 via-slate-800/90 to-slate-900/80 backdrop-blur-2xl border border-slate-700/40 hover:border-slate-600/60 rounded-3xl p-10 transition-all duration-300 shadow-2xl">
                
                {/* Enhanced section header */}
                <div className="text-center mb-8">
                  <div className="flex items-center justify-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
                      <Camera className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h3 className="text-2xl font-light text-white tracking-wide">Profile Photo</h3>
                  </div>
                  <p className="text-slate-400/80 text-sm font-light">Upload a professional image that represents you</p>
                </div>

                {/* Enhanced avatar upload container */}
                <div className="flex justify-center">
                  <div className="relative">
                    <AvatarUpload 
                      userId={(authUser as any)?.id || ''}
                      currentAvatar={formData.avatarUrl}
                      displayName={formData.displayName || 'User'}
                      onAvatarUpdate={(url: string) => setFormData(prev => ({ ...prev, avatarUrl: url }))}
                      size="xl"
                    />
                  </div>
                </div>

                {/* Upload guidelines */}
                <div className="mt-6 text-center">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700/30">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                    <span className="text-xs text-slate-400">Recommended: Square image, 400x400px minimum</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Basic Information Section */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/30 rounded-2xl p-8">
              <h3 className="text-xl font-medium text-white mb-6">Basic Information</h3>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Display Name *</label>
                    <input
                      type="text"
                      value={formData.displayName}
                      onChange={(e) => handleInputChange('displayName', e.target.value)}
                      placeholder="John Doe"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Handle *</label>
                    <input
                      type="text"
                      value={formData.handle}
                      onChange={(e) => handleInputChange('handle', e.target.value.toLowerCase())}
                      placeholder="johndoe"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                      required
                    />
                    <p className="text-sm text-emerald-400/80">
                      gratitude.io/u/{formData.handle || 'yourhandle'}
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Job Title</label>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={(e) => handleInputChange('jobTitle', e.target.value)}
                    placeholder="Barista at Coffee Shop"
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Bio</label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    placeholder="Tell customers about yourself..."
                    rows={4}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 resize-none transition-all duration-200"
                  />
                </div>
              </div>
            </div>

            {/* Payment Methods Section */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/30 rounded-2xl p-8">
              <h3 className="text-xl font-medium text-white mb-6">Payment Methods</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Venmo Handle</label>
                  <input
                    type="text"
                    value={formData.venmoHandle}
                    onChange={(e) => handleInputChange('venmoHandle', e.target.value)}
                    placeholder="@username"
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                  />
                </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Cash App Handle</label>
                    <input
                      type="text"
                      value={formData.cashappHandle}
                      onChange={(e) => handleInputChange('cashappHandle', e.target.value)}
                      placeholder="$username"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Zelle Info</label>
                    <input
                      type="text"
                      value={formData.zelleInfo}
                      onChange={(e) => handleInputChange('zelleInfo', e.target.value)}
                      placeholder="Email or phone"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">PayPal Email</label>
                    <input
                      type="email"
                      value={formData.paypalEmail}
                      onChange={(e) => handleInputChange('paypalEmail', e.target.value)}
                      placeholder="email@example.com"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                    />
                  </div>
                </div>
              </div>
            {/* Review Links Section */}
            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/30 rounded-2xl p-8">
              <h3 className="text-xl font-medium text-white mb-6">Customer Reviews</h3>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Google Review Link</label>
                  <input
                    type="text"
                    value={formData.googleReviewUrl}
                    onChange={(e) => handleInputChange('googleReviewUrl', e.target.value)}
                    placeholder="https://g.page/r/..."
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                  />
                  <p className="text-sm text-slate-400">Paste your Google Maps review link</p>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Yelp Review Link</label>
                  <input
                    type="text"
                    value={formData.yelpReviewUrl}
                    onChange={(e) => handleInputChange('yelpReviewUrl', e.target.value)}
                    placeholder="https://www.yelp.com/writeareview/biz/..."
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 focus:bg-slate-800/70 transition-all duration-200"
                  />
                  <p className="text-sm text-slate-400">Paste your Yelp review link</p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-6">
              <button
                type="submit"
                disabled={saveProfileMutation.isPending || !formData.displayName || !formData.handle}
                className="px-8 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold rounded-xl transition-all duration-200 disabled:cursor-not-allowed"
              >
                {saveProfileMutation.isPending ? 'Saving...' : profile ? 'Update Profile' : 'Create Profile'}
              </button>
            </div>
          </form>

          {/* Delete Profile Button (if editing existing profile) */}
          {Boolean(profile) && (
            <div className="flex justify-center pt-6">
              <button
                onClick={() => deleteProfileMutation.mutate()}
                disabled={deleteProfileMutation.isPending}
                className="px-6 py-3 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 hover:text-red-300 font-medium rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
              >
                {deleteProfileMutation.isPending ? 'Deleting...' : 'Delete Profile'}
              </button>
            </div>
          )}

          {deleteProfileMutation.isPending && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
                <div className="text-white mb-4">Deleting profile...</div>
                <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
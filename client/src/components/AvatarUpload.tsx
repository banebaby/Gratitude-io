import { useState, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Camera, Upload, Check, User, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";


interface AvatarUploadProps {
  currentAvatar?: string | null;
  userId: string;
  displayName?: string;
  onAvatarUpdate?: (avatarUrl: string) => void;
  size?: "sm" | "md" | "lg" | "xl";
  showUploadButton?: boolean;
  className?: string;
}

export function AvatarUpload({
  currentAvatar,
  userId,
  displayName = "User",
  onAvatarUpdate,
  size = "lg",
  showUploadButton = true,
  className = "",
}: AvatarUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-12 w-12", 
    lg: "h-16 w-16",
    xl: "h-24 w-24",
  };

  const fallbackIconSizes = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8", 
    xl: "h-12 w-12",
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please choose a photo smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please choose an image file",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    
    // Create preview URL
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Handle photo upload and save
  const handleUploadAndSave = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);

      // Step 1: Upload file directly using FormData
      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const uploadResponse = await fetch('/api/avatars/direct-upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!uploadResponse.ok) {
        throw new Error('File upload failed');
      }

      const uploadData = await uploadResponse.json();
      const avatarUrl = uploadData.avatarUrl;

      // Step 2: Save avatar URL to user profile
      const saveResponse = await fetch('/api/profiles/avatar', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          avatarUrl: avatarUrl,
        }),
        credentials: 'include',
      });

      if (!saveResponse.ok) {
        const errorText = await saveResponse.text();
        console.error('Save avatar error:', errorText);
        throw new Error('Save avatar failed');
      }

      const saveData = await saveResponse.json();
      
      // Update avatar immediately with smooth transition
      onAvatarUpdate?.(saveData.avatarUrl);
      
      // Keep preview visible for a moment to show success
      setUploadSuccess(true);
      
      // Clear preview and input after a brief delay for smooth UX
      setTimeout(() => {
        setPreviewImage(null);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setUploadSuccess(false);
      }, 1000);
      
      // Gently invalidate caches to refresh user data
      queryClient.setQueryData(['/api/auth/user'], (oldData: any) => ({
        ...oldData,
        profileImageUrl: saveData.avatarUrl
      }));
      
      toast({
        title: "Photo updated!",
        description: "Your profile picture has been saved.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "Failed to upload photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Cancel photo selection
  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Display the current avatar or preview
  const displayAvatar = previewImage || currentAvatar;

  return (
    <div className={`relative ${className}`}>
      {/* Avatar Display Container with Enhanced Styling */}
      <div className="relative inline-block group">
        
        {/* Outer Glow Ring for Enhanced Visual Appeal */}
        <div className={cn(
          "absolute inset-0 rounded-full transition-all duration-500",
          previewImage ? "bg-gradient-to-r from-orange-400/40 via-orange-500/30 to-orange-600/40 blur-xl scale-110" :
          displayAvatar ? "bg-gradient-to-r from-emerald-400/30 via-teal-500/20 to-emerald-600/30 blur-lg scale-105" :
          "bg-gradient-to-r from-slate-400/20 via-slate-500/10 to-slate-600/20 blur-md scale-100 group-hover:scale-105 group-hover:from-emerald-400/20 group-hover:to-teal-500/20"
        )} />
        
        {/* Main Avatar Container */}
        <div className={cn(
          "relative rounded-full transition-all duration-300 hover:scale-105 active:scale-95",
          sizeClasses[size]
        )}>
          
          {/* Gradient Border Ring */}
          <div className={cn(
            "absolute inset-0 rounded-full p-0.5 transition-all duration-500",
            previewImage ? "bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600" :
            displayAvatar ? "bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600" :
            "bg-gradient-to-r from-slate-600 via-slate-500 to-slate-600 group-hover:from-emerald-400/80 group-hover:via-teal-500/80 group-hover:to-emerald-600/80"
          )}>
            
            {/* Inner Avatar Circle */}
            <div className="w-full h-full rounded-full overflow-hidden bg-slate-900">
              <Avatar className="w-full h-full border-0">
                <AvatarImage 
                  src={displayAvatar || undefined} 
                  alt={displayName}
                  className={cn(
                    "object-cover transition-all duration-300",
                    isUploading ? "opacity-50 scale-110" : "opacity-100 scale-100"
                  )}
                />
                <AvatarFallback className={cn(
                  "bg-gradient-to-br from-slate-800 via-slate-700 to-slate-800 text-slate-300 font-semibold border-0 transition-all duration-300",
                  !displayAvatar && "group-hover:from-emerald-900/50 group-hover:to-teal-900/50 group-hover:text-emerald-300"
                )}>
                  {displayName ? displayName.charAt(0).toUpperCase() : <Camera className="w-8 h-8 opacity-50" />}
                </AvatarFallback>
              </Avatar>

              {/* Upload Progress Overlay */}
              {isUploading && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs text-white font-medium">Uploading...</span>
                  </div>
                </div>
              )}

              {/* Success Flash Effect */}
              {uploadSuccess && (
                <div className="absolute inset-0 bg-emerald-400/20 backdrop-blur-sm flex items-center justify-center animate-pulse">
                  <Check className="w-8 h-8 text-emerald-300" />
                </div>
              )}
            </div>
          </div>

          {/* Status Indicators */}
          {previewImage && !isUploading && (
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r from-orange-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
              <span className="text-white text-xs font-bold">!</span>
            </div>
          )}

          {uploadSuccess && (
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
              <Check className="w-3 h-3 text-white" />
            </div>
          )}
        </div>

        {/* Upload Hint for Empty State */}
        {!displayAvatar && !isUploading && showUploadButton && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Camera className="w-6 h-6 text-emerald-400/60 mx-auto mb-1" />
              <span className="text-xs text-slate-400 font-medium">Upload Photo</span>
            </div>
          </div>
        )}
      </div>

      {/* Upload and Save Buttons */}
      {showUploadButton && (
        <div className="mt-3 flex flex-col gap-2 items-center opacity-0 animate-[fadeInUp_0.3s_ease-out_forwards] [animation-delay:100ms]">
          {!isUploading && (
            <>
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* Upload Button or Save/Cancel for preview */}
              {!previewImage ? (
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400 text-sm px-4 py-2 transition-all duration-200"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Choose Photo
                </Button>
              ) : (
                <div className="flex gap-2 w-full">
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    className="flex-1 bg-slate-600 border-slate-500 text-slate-300 hover:bg-slate-500 text-sm px-4 py-2 transition-all duration-200"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUploadAndSave}
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold text-sm px-4 py-2 transition-all duration-200"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Photo
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Upload progress indicator */}
          {isUploading && (
            <div className="w-full">
              <div className="flex items-center justify-center py-3 text-emerald-300">
                <div className="mr-2 animate-spin">
                  <Upload className="w-4 h-4" />
                </div>
                <span className="text-sm">Uploading photo...</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
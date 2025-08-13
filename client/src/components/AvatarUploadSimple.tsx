import { useState, useRef } from "react";
import { Camera, Upload, Check, User, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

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
  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);

      // Step 1: Upload file directly using FormData
      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const uploadResponse = await apiRequest('POST', '/api/avatars/direct-upload', formData);

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.text();
        console.error('Upload error response:', errorData);
        throw new Error(`File upload failed: ${uploadResponse.status}`);
      }

      const uploadData = await uploadResponse.json();
      const avatarUrl = uploadData.avatarUrl;

      // Step 2: Save avatar URL to profile
      const saveResponse = await apiRequest("PUT", "/api/profiles/avatar", {
        avatarUrl: avatarUrl,
        userId: userId,
      });

      if (!saveResponse.ok) {
        throw new Error('Save avatar failed');
      }

      const data = await saveResponse.json();
      
      // Update avatar immediately
      onAvatarUpdate?.(data.avatarUrl);
      
      // Show success
      setUploadSuccess(true);
      
      // Clear preview after delay
      setTimeout(() => {
        setPreviewImage(null);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setUploadSuccess(false);
      }, 1000);
      
      // Update cache
      queryClient.setQueryData(['/api/auth/user'], (oldData: any) => ({
        ...oldData,
        profileImageUrl: data.avatarUrl
      }));
      
      toast({
        title: "Photo updated!",
        description: "Your profile picture has been saved.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload photo. Please try again.",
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

  return (
    <div className={`relative ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        id={`avatar-upload-${userId}`}
      />

      <div className="flex flex-col items-center">
        {/* Image Preview with Cropping */}
        {previewImage && (
          <div className="mb-6">
            <div className="relative">
              <div className="w-48 h-48 mx-auto mb-4 relative overflow-hidden rounded-2xl bg-slate-800 border border-slate-600 group">
                <img 
                  src={previewImage} 
                  alt="Preview" 
                  className="w-full h-full object-cover cursor-move"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-black/10 rounded-2xl group-hover:bg-black/5 transition-colors"></div>
                <div className="absolute inset-4 border-2 border-white/90 rounded-full shadow-lg"></div>
                
                {/* Positioning Guide */}
                <div className="absolute top-2 left-2 right-2 text-center">
                  <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-1 inline-block">
                    <span className="text-white text-xs font-medium">Drag to reposition</span>
                  </div>
                </div>
              </div>
              
              <div className="text-center mb-4">
                <p className="text-slate-300 text-sm mb-2">Position your photo within the circle</p>
                <div className="flex gap-3 justify-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleUpload();
                    }}
                    disabled={isUploading}
                    className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-6 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center space-x-2 shadow-lg shadow-emerald-500/25"
                  >
                    {isUploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 rounded-full animate-spin"></div>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Photo</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCancel();
                    }}
                    disabled={isUploading}
                    className="bg-slate-600 hover:bg-slate-700 disabled:opacity-50 text-white px-6 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center space-x-2"
                  >
                    <X className="w-4 h-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Prominent Choose Photo Button */}
        {!previewImage && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            disabled={isUploading}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50 text-white px-8 py-3 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center space-x-3 shadow-xl shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-105 transform border border-emerald-400/20"
          >
            {isUploading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 rounded-full animate-spin"></div>
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Camera className="w-5 h-5" />
                <span>{currentAvatar ? 'Change Photo' : 'Choose Photo'}</span>
              </>
            )}
          </button>
        )}

        {uploadSuccess && !previewImage && (
          <div className="mt-2 bg-emerald-500/10 border border-emerald-400/20 rounded-lg px-3 py-1">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-300 text-sm font-medium">Photo updated!</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
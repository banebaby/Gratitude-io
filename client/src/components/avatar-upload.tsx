import { useState, useRef } from 'react';
import { Camera, Upload, User, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AvatarUploadProps {
  currentAvatar?: string;
  onAvatarChange: (avatarUrl: string) => void;
  className?: string;
}

export function AvatarUpload({ currentAvatar, onAvatarChange, className = "" }: AvatarUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreview(result);
      
      // For now, we'll use the data URL directly
      // In production, you'd upload to cloud storage and get a URL
      onAvatarChange(result);
      
      toast({
        title: "Avatar updated!",
        description: "Your profile picture has been updated successfully.",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setPreview(null);
    onAvatarChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    toast({
      title: "Avatar removed",
      description: "Your profile picture has been removed.",
    });
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const displayAvatar = preview || currentAvatar;

  return (
    <div className={`relative ${className}`}>
      <div className="relative group">
        {/* Avatar display */}
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border-2 border-emerald-500/30 flex items-center justify-center overflow-hidden">
          {displayAvatar ? (
            <img
              src={displayAvatar}
              alt="Profile avatar"
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-8 h-8 text-emerald-400" />
          )}
        </div>

        {/* Upload overlay */}
        <div 
          className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center"
          onClick={triggerFileSelect}
        >
          <Camera className="w-6 h-6 text-white" />
        </div>

        {/* Remove button */}
        {displayAvatar && (
          <button
            onClick={handleRemoveAvatar}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        )}
      </div>

      {/* Upload button */}
      <button
        onClick={triggerFileSelect}
        disabled={isUploading}
        className="mt-3 flex items-center gap-2 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Upload className="w-4 h-4" />
        {isUploading ? 'Uploading...' : displayAvatar ? 'Change Photo' : 'Upload Photo'}
      </button>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  );
}

export default AvatarUpload;
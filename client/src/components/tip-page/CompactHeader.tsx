import React from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Home, Settings, ArrowLeft } from 'lucide-react';

interface CompactHeaderProps {
  isOwner: boolean;
  isAuthenticated: boolean;
  onNavigate: (path: string) => void;
  onBack?: () => void;
  showBackButton?: boolean;
}

export function CompactHeader({ 
  isOwner, 
  isAuthenticated, 
  onNavigate, 
  onBack,
  showBackButton = false
}: CompactHeaderProps) {
  return (
    <div className="bg-slate-900/90 backdrop-blur-lg border-b border-slate-700/50 sticky top-0 z-40">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            {showBackButton && onBack && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="text-slate-400 hover:text-white hover:bg-slate-700 mr-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <div className="w-6 h-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white">Gratitude.io</span>
          </div>
          
          {/* Minimal navigation */}
          <div className="flex items-center gap-1">
            {isAuthenticated ? (
              <>
                {isOwner && (
                  <Button
                    variant="ghost" 
                    size="sm"
                    onClick={() => onNavigate('/dashboard')}
                    className="text-slate-400 hover:text-emerald-300 hover:bg-slate-700/50 transition-colors duration-200"
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </Button>
                )}
                <Button
                  variant="ghost" 
                  size="sm"
                  onClick={() => onNavigate('/')}
                  className="text-slate-400 hover:text-emerald-300 hover:bg-slate-700/50 transition-colors duration-200"
                >
                  <Home className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Home</span>
                </Button>
              </>
            ) : (
              <Button
                variant="ghost" 
                size="sm"
                onClick={() => onNavigate('/')}
                className="text-slate-400 hover:text-emerald-300 hover:bg-slate-700/50 transition-colors duration-200"
              >
                <Home className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Home</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
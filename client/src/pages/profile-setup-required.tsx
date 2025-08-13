import { useLocation } from "wouter";
import { Settings, QrCode, BarChart3, TrendingUp, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ProfileSetupRequired() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Centered Content Container - Responsive across landscape/portrait */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-sm sm:max-w-md mx-auto">
          
          {/* Subtle Notification Card - Smaller and More Centered */}
          <Card className="border-slate-700/50 bg-slate-800/70 backdrop-blur-xl shadow-2xl">
            <CardContent className="p-6 sm:p-8 text-center space-y-4 sm:space-y-6">
              
              {/* Icon */}
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                  <Settings className="w-8 h-8 text-white" />
                </div>
              </div>
              
              {/* Title - More Subtle and Responsive */}
              <div className="space-y-2">
                <h1 className="text-lg sm:text-xl font-medium text-white">
                  Complete Your Profile
                </h1>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-xs mx-auto">
                  Set up your profile to start receiving tips and generate QR codes
                </p>
              </div>
              
              {/* Features Preview */}
              <div className="grid grid-cols-3 gap-4 py-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 bg-slate-700/50 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span className="text-xs text-slate-400">Dashboard</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 bg-slate-700/50 rounded-lg flex items-center justify-center">
                    <QrCode className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span className="text-xs text-slate-400">QR Codes</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 bg-slate-700/50 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span className="text-xs text-slate-400">Analytics</span>
                </div>
              </div>
              
              {/* Setup Button */}
              <Button
                onClick={() => setLocation('/profile')}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium transition-all duration-300 hover:scale-105 active:scale-95"
                size="lg"
              >
                Set Up Profile
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              
            </CardContent>
          </Card>
          
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { 
  QrCode, ArrowLeft, Copy, Check, Download, Share, 
  ExternalLink, Smartphone, Globe, Crown, BarChart3, 
  Settings, Palette, Zap
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { ProBadge } from "@/components/ProBadge";
import { useEntitlements, useProFeature } from "@/hooks/useEntitlements";
import { PersistentQRManager, type QRCodeData } from "@/lib/qr-persistent";

export default function QrLinks() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user: authUser, isLoading } = useAuth();
  const { isPro, features } = useEntitlements();
  const { canAccess: canUseUnlimitedQR } = useProFeature('unlimitedQRCodes');
  
  const [copied, setCopied] = useState('');
  const [setupStep, setSetupStep] = useState<'welcome' | 'size' | 'style' | 'preview' | 'complete'>('welcome');
  const [qrSize, setQrSize] = useState(256);
  const [qrData, setQrData] = useState<QRCodeData | null>(null);
  const [customOptions, setCustomOptions] = useState<any>({});
  const [hasGeneratedQR, setHasGeneratedQR] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrPreset, setQrPreset] = useState('digitalShare');

  // QR Preset options for styling
  const QR_PRESETS = {
    digitalShare: { name: 'Digital Share', color: '#14B8A6' },
    printFriendly: { name: 'Print Friendly', color: '#000000' },
    colorful: { name: 'Colorful', color: '#8B5CF6' },
    elegant: { name: 'Elegant', color: '#6366F1' }
  };

  // Fetch profile data
  const { data: profile } = useQuery({
    queryKey: ['/api/profiles/me'],
    enabled: !!authUser,
  });

  // Fetch saved QR codes
  const { data: savedQrCodes = [], refetch: refetchQrCodes } = useQuery({
    queryKey: ['/api/qr/codes'],
    enabled: !!authUser,
  });

  // Generate unique tip link for this user's profile
  const tipLink = (profile as any)?.handle ? PersistentQRManager.generateDeploymentUrl((profile as any).handle) : '';
  const qrCodeUrl = qrData?.qrImageUrl || '';
  
  // Generate preview QR code URL for the preview step
  const previewQrUrl = tipLink ? `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(tipLink)}` : '';

  // Load existing QR code on mount and when savedQrCodes change
  useEffect(() => {
    if ((profile as any)?.handle && !qrData) {
      loadOrCreateQRCode();
    }
  }, [(profile as any)?.handle]);

  // Set hasGeneratedQR based on saved QR codes
  useEffect(() => {
    if (savedQrCodes && savedQrCodes.length > 0) {
      setHasGeneratedQR(true);
      // Load the first saved QR code
      const firstQR = savedQrCodes[0];
      if (firstQR && !qrData) {
        setQrData({
          qrImageUrl: `https://api.qrserver.com/v1/create-qr-code/?size=${firstQR.size}x${firstQR.size}&data=${encodeURIComponent(tipLink)}`,
          tipUrl: tipLink,
          size: firstQR.size,
          style: firstQR.customOptions || {},
          downloadUrl: `https://api.qrserver.com/v1/create-qr-code/?size=${firstQR.size}x${firstQR.size}&data=${encodeURIComponent(tipLink)}&download=1`
        });
        setQrSize(firstQR.size);
      }
    }
  }, [savedQrCodes, tipLink]);

  const loadOrCreateQRCode = async () => {
    if (!(profile as any)?.handle) return;
    
    setIsGenerating(true);
    try {
      const existingQR = await PersistentQRManager.getOrCreateQRCode((profile as any).handle, {
        size: qrSize,
        style: customOptions,
        regenerate: false,
      });
      
      if (existingQR) {
        setQrData(existingQR);
        setHasGeneratedQR(true);
        setQrSize(existingQR.size);
      }
    } catch (error) {
      console.error('QR load error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(''), 2000);
    
    toast({
      title: "Copied!", 
      description: `${type} copied to clipboard`,
    });
  };

  const downloadQR = async () => {
    if (!qrData) return;
    
    try {
      await PersistentQRManager.downloadQRCode(qrData);
      toast({
        title: "Downloaded!",
        description: "QR code saved to your device",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download QR code",
        variant: "destructive",
      });
    }
  };

  const shareLink = () => {
    if (navigator.share) {
      navigator.share({
        title: `${(profile as any)?.displayName || 'My'} Tip Page`,
        text: 'Leave me a tip!',
        url: tipLink,
      });
    } else {
      copyToClipboard(tipLink, 'Link');
    }
  };

  // QR Setup flow step handlers
  const nextStep = () => {
    const steps: Array<typeof setupStep> = ['welcome', 'size', 'style', 'preview', 'complete'];
    const currentIndex = steps.indexOf(setupStep);
    if (currentIndex < steps.length - 1) {
      setSetupStep(steps[currentIndex + 1]);
    }
  };

  const prevStep = () => {
    const steps: Array<typeof setupStep> = ['welcome', 'size', 'style', 'preview', 'complete'];
    const currentIndex = steps.indexOf(setupStep);
    if (currentIndex > 0) {
      setSetupStep(steps[currentIndex - 1]);
    }
  };

  const generateQR = async () => {
    if (!(profile as any)?.handle) return;
    
    setIsGenerating(true);
    try {
      const newQR = await PersistentQRManager.getOrCreateQRCode((profile as any).handle, {
        size: qrSize,
        style: customOptions,
        regenerate: true, // Force regeneration for new settings
      });

      if (newQR) {
        setQrData(newQR);
        setHasGeneratedQR(true);
        setSetupStep('complete');
        refetchQrCodes(); // Refresh saved QR codes
        toast({
          title: "QR Code Generated!",
          description: "Your QR code has been created and saved",
        });
      } else {
        throw new Error('QR generation failed');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate QR code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Render step functions
  const renderWelcomeStep = () => (
    <div className="max-w-2xl mx-auto text-center stagger-container">
      <div className="neo-card glass-effect border border-white/10 p-8 stagger-item">
        <div className="mb-6">
          <QrCode className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-3">Create Your QR Code</h2>
          <p className="text-gray-300">Generate a custom QR code that links directly to your tip page</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="text-center p-4 bg-white/5 rounded-lg">
            <Smartphone className="w-8 h-8 text-teal-400 mx-auto mb-2" />
            <h3 className="font-medium text-white mb-1">Mobile Optimized</h3>
            <p className="text-sm text-gray-400">Perfect for smartphones and tablets</p>
          </div>
          <div className="text-center p-4 bg-white/5 rounded-lg">
            <Zap className="w-8 h-8 text-orange-400 mx-auto mb-2" />
            <h3 className="font-medium text-white mb-1">Instant Access</h3>
            <p className="text-sm text-gray-400">One scan to your tip page</p>
          </div>
          <div className="text-center p-4 bg-white/5 rounded-lg">
            <BarChart3 className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <h3 className="font-medium text-white mb-1">Track Scans</h3>
            <p className="text-sm text-gray-400">See who's using your QR</p>
          </div>
        </div>

        <button
          onClick={nextStep}
          className="btn-primary py-3 px-8 rounded-lg text-lg font-medium"
        >
          Get Started
        </button>
      </div>
    </div>
  );

  const renderSizeStep = () => (
    <div className="max-w-2xl mx-auto stagger-container">
      <div className="neo-card glass-effect border border-white/10 p-8 stagger-item">
        <h2 className="text-2xl font-bold text-white mb-3 text-center">Choose QR Size</h2>
        <p className="text-gray-300 text-center mb-8">Select the perfect size for your use case</p>

        <div className="space-y-4 mb-8">
          <button
            onClick={() => setQrSize(256)}
            className={`w-full p-4 text-left rounded-lg border ${
              qrSize === 256
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-white">Standard (256px)</div>
                <div className="text-sm text-gray-400">Perfect for digital sharing and social media</div>
              </div>
              {qrSize === 256 && <div className="w-4 h-4 bg-emerald-500 rounded-full" />}
            </div>
          </button>

          {isPro && (
            <>
              <button
                onClick={() => setQrSize(512)}
                className={`w-full p-4 text-left rounded-lg border ${
                  qrSize === 512
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-white flex items-center gap-2">
                      Large (512px) <ProBadge />
                    </div>
                    <div className="text-sm text-gray-400">Great for print materials and posters</div>
                  </div>
                  {qrSize === 512 && <div className="w-4 h-4 bg-emerald-500 rounded-full" />}
                </div>
              </button>

              <button
                onClick={() => setQrSize(1024)}
                className={`w-full p-4 text-left rounded-lg border ${
                  qrSize === 1024
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-white flex items-center gap-2">
                      Extra Large (1024px) <ProBadge />
                    </div>
                    <div className="text-sm text-gray-400">Professional quality for large displays</div>
                  </div>
                  {qrSize === 1024 && <div className="w-4 h-4 bg-emerald-500 rounded-full" />}
                </div>
              </button>
            </>
          )}

          {!isPro && (
            <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg blur-overlay">
              <div className="flex items-center gap-3 mb-3">
                <Crown className="w-6 h-6 text-orange-400" />
                <span className="font-medium text-orange-300">Pro Sizes Available</span>
              </div>
              <p className="text-sm text-gray-300 mb-3">Unlock larger QR sizes for professional use</p>
              <button
                onClick={() => setLocation('/subscribe')}
                className="btn-primary py-2 px-4 rounded-lg text-sm"
              >
                Upgrade to Pro
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={prevStep} className="btn-secondary py-3 px-6 rounded-lg">
            Back
          </button>
          <button onClick={nextStep} className="btn-primary py-3 px-6 rounded-lg flex-1">
            Continue
          </button>
        </div>
      </div>
    </div>
  );

  const renderStyleStep = () => (
    <div className="max-w-2xl mx-auto stagger-container">
      <div className="neo-card glass-effect border border-white/10 p-8 stagger-item">
        <h2 className="text-2xl font-bold text-white mb-3 text-center">Style Options</h2>
        <p className="text-gray-300 text-center mb-8">Choose how your QR code looks</p>

        <div className="space-y-3 mb-8">
          {Object.entries(QR_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => setQrPreset(key as keyof typeof QR_PRESETS)}
              className={`w-full p-4 text-left rounded-lg border ${
                qrPreset === key
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Standard Style</div>
                  <div className="text-sm text-gray-400">Classic black and white QR code</div>
                </div>
                {qrPreset === key && <div className="w-4 h-4 bg-emerald-500 rounded-full" />}
              </div>
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={prevStep} className="btn-secondary py-3 px-6 rounded-lg">
            Back
          </button>
          <button onClick={nextStep} className="btn-primary py-3 px-6 rounded-lg flex-1">
            Preview
          </button>
        </div>
      </div>
    </div>
  );

  const renderPreviewStep = () => (
    <div className="max-w-2xl mx-auto stagger-container">
      <div className="neo-card glass-effect border border-white/10 p-8 text-center stagger-item">
        <h2 className="text-2xl font-bold text-white mb-3">Preview Your QR Code</h2>
        <p className="text-gray-300 mb-8">This is how your QR code will look</p>

        <div className="bg-white p-6 rounded-lg inline-block mb-6">
          {previewQrUrl ? (
            <img 
              src={previewQrUrl} 
              alt="QR Code Preview"
              className="mx-auto"
              style={{ width: Math.min(qrSize, 200), height: Math.min(qrSize, 200) }}
            />
          ) : (
            <div className="w-48 h-48 bg-gray-100 rounded flex items-center justify-center">
              <QrCode className="w-12 h-12 text-gray-400" />
            </div>
          )}
        </div>

        <div className="text-sm text-gray-400 mb-6">
          <p>Size: {qrSize}px</p>
          <p className="break-all">Links to: {tipLink}</p>
        </div>

        <div className="flex gap-3">
          <button onClick={prevStep} className="btn-secondary py-3 px-6 rounded-lg">
            Back
          </button>
          <button onClick={generateQR} className="btn-primary py-3 px-6 rounded-lg flex-1">
            Create QR Code
          </button>
        </div>
      </div>
    </div>
  );

  // Show profile setup prompt if profile is incomplete
  if (!profile || !(profile as any)?.handle) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        
        <div className="relative z-10 container mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={() => setLocation('/dashboard')}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <h1 className="text-3xl font-bold text-white">QR & Links</h1>
          </div>
          
          <div className="max-w-md mx-auto text-center">
            <div className="neo-card border border-white/10 bg-black/20 backdrop-blur-xl p-8">
              <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Setup Required</h3>
              <p className="text-gray-300 mb-6">Complete your profile setup to generate QR codes and links</p>
              <button
                onClick={() => setLocation('/profile-settings')}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium py-3 px-6 rounded-lg transition-all"
              >
                Complete Profile Setup
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Floating background elements */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-teal-500/10 to-cyan-500/10 rounded-full blur-xl"
          animate={{
            x: [0, 30, 0],
            y: [0, -20, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => setLocation('/dashboard')}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">QR & Links</h1>
            <p className="text-gray-300">Share your tip page with QR codes and direct links</p>
          </div>
        </div>

        {/* Show existing QR codes if they exist, otherwise show setup flow */}
        {hasGeneratedQR && savedQrCodes && savedQrCodes.length > 0 ? (
          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* QR Code Display */}
            <div className="space-y-6 stagger-container">
              <div className="neo-card stagger-item glass-effect border border-white/10 p-6 text-center">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-white">Your QR Code</h2>
                  {isPro && <ProBadge />}
                </div>
                
                <div className="relative">
                  {qrData?.qrImageUrl ? (
                    <div className="inline-block p-4 bg-white rounded-lg mb-6">
                      <img 
                        src={qrData.qrImageUrl} 
                        alt="QR Code for your tip page"
                        className="mx-auto"
                        onError={(e) => {
                          // Fallback QR generation if image fails
                          const target = e.target as HTMLImageElement;
                          target.src = `https://api.qrserver.com/v1/create-qr-code/?size=${qrData.size || 256}x${qrData.size || 256}&data=${encodeURIComponent(tipLink)}`;
                        }}
                        style={{ 
                          width: Math.min(qrSize, 300), 
                          height: Math.min(qrSize, 300) 
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-64 h-64 bg-gray-800 rounded-lg flex items-center justify-center mx-auto mb-6">
                      <QrCode className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                </div>

                <div className="text-center mb-6">
                  <p className="text-sm text-gray-400 mb-2">
                    {qrSize}px • Standard Style
                  </p>
                  <p className="text-xs text-gray-500 break-all">
                    Scans to: {tipLink}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={downloadQR}
                    className="flex items-center justify-center gap-2 btn-primary py-3 rounded-lg"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  <button
                    onClick={() => copyToClipboard(qrCodeUrl, 'QR URL')}
                    className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white py-3 rounded-lg"
                  >
                    {copied === 'QR URL' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    Copy URL
                  </button>
                </div>

                <button
                  onClick={() => setSetupStep('welcome')}
                  className="w-full mt-4 bg-white/5 hover:bg-white/10 text-white py-2 rounded-lg text-sm"
                >
                  Recreate QR Code
                </button>
              </div>

              {/* QR Customization (Pro Feature) */}
              {isPro && (
                <div className="neo-card stagger-item glass-effect border border-white/10 p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Settings className="w-6 h-6 text-emerald-400" />
                    <h3 className="text-lg font-semibold text-white">Customize QR Code</h3>
                    <ProBadge />
                  </div>

                  <div className="space-y-6">
                    {/* Size Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-3">Size</label>
                      <div className="grid grid-cols-3 gap-3">
                        {[256, 512, 1024].map((size) => (
                          <button
                            key={size}
                            onClick={() => setQrSize(size)}
                            className={`p-3 text-center rounded-lg border ${
                              qrSize === size
                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                                : 'border-white/10 hover:border-white/20 text-white'
                            }`}
                          >
                            <div className="font-medium">{size}px</div>
                            <div className="text-xs opacity-75">
                              {size === 256 ? 'Small' : size === 512 ? 'Medium' : 'Large'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Style Presets */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-3">Style</label>
                      <div className="space-y-2">
                        {Object.entries(QR_PRESETS).map(([key, preset]) => (
                          <button
                            key={key}
                            onClick={() => setQrPreset(key as keyof typeof QR_PRESETS)}
                            className={`w-full p-3 text-left rounded-lg border ${
                              qrPreset === key
                                ? 'border-emerald-500 bg-emerald-500/10'
                                : 'border-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium text-white">Standard Style</div>
                                <div className="text-sm text-gray-400">Classic black and white QR code</div>
                              </div>
                              {qrPreset === key && (
                                <div className="w-4 h-4 bg-emerald-500 rounded-full" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Links Section */}
            <div className="space-y-6 stagger-container">
              <div className="neo-card stagger-item glass-effect border border-white/10 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Globe className="w-6 h-6 text-emerald-400" />
                  <h3 className="text-xl font-semibold text-white">Direct Link</h3>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Your Tip Page URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tipLink}
                        readOnly
                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none"
                      />
                      <button
                        onClick={() => copyToClipboard(tipLink, 'Link')}
                        className="btn-primary px-4 py-3 rounded-lg"
                      >
                        {copied === 'Link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={shareLink}
                      className="bg-white/10 hover:bg-white/20 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2"
                    >
                      <Share className="w-4 h-4" />
                      Share
                    </button>
                    <button
                      onClick={() => window.open(tipLink, '_blank')}
                      className="bg-white/10 hover:bg-white/20 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Preview
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* QR Setup Flow */}
            {setupStep === 'welcome' && renderWelcomeStep()}
            {setupStep === 'size' && renderSizeStep()}
            {setupStep === 'style' && renderStyleStep()}
            {setupStep === 'preview' && renderPreviewStep()}
          </div>
        )}
      </div>
    </div>
  );
}
import React, { useState } from "react";
import { QrCode, Download, RefreshCw, Copy, Check, Palette, Grid, Printer, Settings, Share2, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useQRSystem } from "@/hooks/useQRSystem";
import { useToast } from "@/hooks/use-toast";
import { useEntitlements } from "@/hooks/useEntitlements";
import { QRCodeConfig } from "@/lib/url-manager";
import GlassCard from "./glass-card";
import GradientButton from "./gradient-button";

interface QRCodeManagerProps {
  handle: string;
  workerName?: string;
  onQRGenerated?: (qrCode: string) => void;
}

export default function QRCodeManager({ handle, workerName, onQRGenerated }: QRCodeManagerProps) {
  const [showCustomization, setShowCustomization] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSharePanel, setShowSharePanel] = useState(false);
  const { toast } = useToast();
  const { isPro } = useEntitlements();
  
  const {
    activeQRCode,
    currentConfig,
    isLoading,
    qrCodes,
    generateQRCode,
    updateQRCode,
    downloadQRCode,
    copyQRCode,
    generatePrintableSheet,
    getTipPageURL
  } = useQRSystem(handle);

  const [customization, setCustomization] = useState<Partial<QRCodeConfig>>({
    style: {
      foregroundColor: '#10b981',
      backgroundColor: '#ffffff',
      cornerRadius: 8,
      margin: 4
    },
    size: 512,
    errorCorrectionLevel: 'M'
  });

  // Trigger callback when QR code changes
  React.useEffect(() => {
    if (activeQRCode) {
      onQRGenerated?.(activeQRCode);
    }
  }, [activeQRCode, onQRGenerated]);

  const handleGenerateQR = () => {
    generateQRCode(customization);
  };

  const handleApplyCustomization = () => {
    if (currentConfig?.id) {
      updateQRCode(currentConfig.id, customization);
    } else {
      generateQRCode(customization, true);
    }
  };

  const handleCopyToClipboard = async () => {
    await copyQRCode();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const presetColors = [
    { name: 'Green', fg: '#10b981', bg: '#ffffff' },
    { name: 'Blue', fg: '#3b82f6', bg: '#ffffff' },
    { name: 'Purple', fg: '#8b5cf6', bg: '#ffffff' },
    { name: 'Black', fg: '#000000', bg: '#ffffff' },
    { name: 'Dark Mode', fg: '#ffffff', bg: '#1f2937' },
  ];

  return (
    <GlassCard className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <QrCode className="w-6 h-6 text-green-400" />
            <div>
              <h3 className="text-xl font-bold text-white">QR Code Manager</h3>
              <p className="text-gray-400">Generate and customize your tip QR code</p>
            </div>
          </div>
          <button
            onClick={() => setShowCustomization(!showCustomization)}
            className="p-2 rounded-lg bg-gray-700/50 hover:bg-gray-600/50 transition-colors"
          >
            <Settings className="w-5 h-5 text-gray-300" />
          </button>
        </div>

        {/* QR Code Display */}
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-1/2">
            <div className="aspect-square bg-white rounded-2xl p-4 flex items-center justify-center">
              {isLoading ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-4 border-green-500/30 rounded-full" />
                  <p className="text-gray-600">Generating QR code...</p>
                </div>
              ) : activeQRCode ? (
                <motion.img
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  src={activeQRCode}
                  alt="QR Code"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-gray-500">
                  <QrCode className="w-16 h-16 mx-auto mb-4" />
                  <p>Click "Generate QR Code" to create your tip QR code</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 mt-4">
              <GradientButton
                onClick={handleGenerateQR}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                {activeQRCode ? 'Regenerate' : 'Generate'} QR Code
              </GradientButton>

              {activeQRCode && (
                <>
                  <button
                    onClick={handleCopyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors text-sm"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>

                  <button
                    onClick={() => downloadQRCode('single')}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>

                  <button
                    onClick={() => downloadQRCode('sheet')}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors text-sm"
                  >
                    <Printer className="w-4 h-4" />
                    Print Sheet
                  </button>

                  <button
                    onClick={() => setShowSharePanel(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-lg transition-colors text-sm border border-emerald-500/30"
                  >
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Customization Panel */}
          {showCustomization && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:w-1/2 space-y-4"
            >
              <h4 className="text-lg font-semibold text-white mb-4">Customization</h4>

              {/* Color Presets */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">Color Presets</label>
                <div className="flex flex-wrap gap-2">
                  {presetColors.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => {
                        setCustomization(prev => ({
                          ...prev,
                          foregroundColor: preset.fg,
                          backgroundColor: preset.bg
                        }));
                      }}
                      className="flex items-center gap-2 px-3 py-2 bg-gray-700/50 hover:bg-gray-600/50 rounded-lg transition-colors text-sm text-white"
                    >
                      <div 
                        className="w-4 h-4 rounded border"
                        style={{ 
                          backgroundColor: preset.bg,
                          border: `2px solid ${preset.fg}`
                        }}
                      />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Foreground Color</label>
                  <input
                    type="color"
                    value={customization.style?.foregroundColor || '#10b981'}
                    onChange={(e) => setCustomization(prev => ({ 
                      ...prev, 
                      style: { ...prev.style, foregroundColor: e.target.value } 
                    }))}
                    className="w-full h-10 rounded-lg border border-gray-600 bg-gray-700"
                    disabled={!isPro}
                  />
                  {!isPro && <p className="text-xs text-gray-500 mt-1">Pro feature</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Background Color</label>
                  <input
                    type="color"
                    value={customization.style?.backgroundColor || '#ffffff'}
                    onChange={(e) => setCustomization(prev => ({ 
                      ...prev, 
                      style: { ...prev.style, backgroundColor: e.target.value } 
                    }))}
                    className="w-full h-10 rounded-lg border border-gray-600 bg-gray-700"
                    disabled={!isPro}
                  />
                  {!isPro && <p className="text-xs text-gray-500 mt-1">Pro feature</p>}
                </div>
              </div>

              {/* Size Slider */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">
                  Size: {customization.size || 512}px {!isPro && customization.size && customization.size > 256 && '(Limited to 256px for Free users)'}
                </label>
                <input
                  type="range"
                  min="256"
                  max={isPro ? "2048" : "256"}
                  step="128"
                  value={customization.size || 512}
                  onChange={(e) => setCustomization(prev => ({ ...prev, size: parseInt(e.target.value) as any }))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>256px</span>
                  <span>{isPro ? '2048px' : '256px (Pro: up to 2048px)'}</span>
                </div>
              </div>

              {/* Error Correction Level */}
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">Error Correction</label>
                <select
                  value={customization.errorCorrectionLevel}
                  onChange={(e) => setCustomization(prev => ({ ...prev, errorCorrectionLevel: e.target.value as any }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                >
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </div>

              {/* Apply Button */}
              <GradientButton
                onClick={handleApplyCustomization}
                disabled={isLoading}
                className="w-full py-3"
              >
                {isLoading ? 'Applying...' : 'Apply Customization'}
              </GradientButton>
            </motion.div>
          )}
        </div>

        {/* QR Code Info */}
        {activeQRCode && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <QrCode className="w-5 h-5 text-emerald-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold text-emerald-400">QR Code Ready!</h4>
                <p className="text-sm text-gray-300 mt-1">
                  Your QR code links to: <button 
                    onClick={() => {
                      const url = getTipPageURL();
                      navigator.clipboard.writeText(url);
                      toast({ title: "URL copied!", description: "Tip page URL copied to clipboard" });
                    }}
                    className="inline-flex items-center gap-1 bg-gray-700/50 px-2 py-1 rounded text-emerald-400 hover:bg-gray-600/50 transition-colors text-sm"
                  >
                    <code>{getTipPageURL()}</code>
                    <Copy className="w-3 h-3" />
                  </button>
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  Print it, share it, or display it anywhere customers can scan it!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Share Panel Modal */}
        <AnimatePresence>
          {showSharePanel && activeQRCode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
              onClick={() => setShowSharePanel(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-gray-900 rounded-xl p-6 max-w-md w-full border border-gray-700"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Share Your Tip Page</h3>
                  <button
                    onClick={() => setShowSharePanel(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  {/* URL Share */}
                  <div>
                    <label className="text-sm font-medium text-gray-300 mb-2 block">Direct Link</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={getTipPageURL()}
                        readOnly
                        className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(getTipPageURL());
                          toast({ title: "Copied!", description: "URL copied to clipboard" });
                        }}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors text-sm"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Social Media Share */}
                  <div>
                    <label className="text-sm font-medium text-gray-300 mb-2 block">Social Media</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          const text = `Tip me easily with this link!`;
                          const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(getTipPageURL({ source: 'twitter' }))}`;
                          window.open(url, '_blank');
                        }}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Twitter
                      </button>
                      <button
                        onClick={() => {
                          const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getTipPageURL({ source: 'facebook' }))}`;
                          window.open(url, '_blank');
                        }}
                        className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-800 hover:bg-blue-900 text-white rounded-lg transition-colors text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Facebook
                      </button>
                    </div>
                  </div>

                  {/* QR Code Preview */}
                  <div>
                    <label className="text-sm font-medium text-gray-300 mb-2 block">QR Code</label>
                    <div className="bg-white rounded-lg p-2 inline-block">
                      <img src={activeQRCode} alt="QR Code" className="w-24 h-24 object-contain" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GlassCard>
  );
}
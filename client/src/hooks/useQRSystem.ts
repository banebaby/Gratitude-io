import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { QRCodeGenerator } from '@/lib/qr-generator';
import { URLManager, QRCodeConfig, QRCodeManager } from '@/lib/url-manager';
import { useAuth } from './useAuth';
import { useEntitlements } from './useEntitlements';

export interface SavedQRCode {
  id: string;
  name: string;
  url: string;
  size: number;
  style: any;
  qrCodeDataUrl?: string;
  createdAt: string;
  isActive: boolean;
}

export interface QRGenerationResult {
  success: boolean;
  qrCode?: SavedQRCode;
  qrConfig?: any;
  restrictions?: {
    isPro: boolean;
    maxSize: number;
    allowCustomization: boolean;
    message?: string;
  };
  error?: string;
}

export function useQRSystem(handle: string) {
  const { user } = useAuth();
  const { isPro } = useEntitlements();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [activeQRCode, setActiveQRCode] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<QRCodeConfig | null>(null);

  // Fetch existing QR codes
  const { 
    data: qrCodes = [], 
    isLoading: isLoadingCodes,
    refetch: refetchCodes 
  } = useQuery({
    queryKey: ['/api/qr/codes'],
    enabled: !!user,
    retry: 3,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Load existing QR code on mount
  useEffect(() => {
    if (qrCodes.length > 0) {
      const latestQR = qrCodes[0];
      if (latestQR && latestQR.qrCodeDataUrl) {
        setActiveQRCode(latestQR.qrCodeDataUrl);
        setCurrentConfig(QRCodeManager.createConfig(handle, {
          id: latestQR.id,
          name: latestQR.name,
          size: latestQR.size as any,
          style: latestQR.style || {}
        }));
      }
    }
  }, [qrCodes, handle]);

  // Generate QR code mutation
  const generateMutation = useMutation({
    mutationFn: async (config: Partial<QRCodeConfig> & { regenerate?: boolean }) => {
      const response = await apiRequest('POST', '/api/qr/generate', {
        name: config.name || `QR Code for @${handle}`,
        size: config.size || 512,
        preset: 'digitalShare',
        customOptions: config.style || {},
        regenerate: config.regenerate || false
      });
      return response.json() as Promise<QRGenerationResult>;
    },
    onSuccess: async (data) => {
      if (data.success && data.qrConfig) {
        try {
          // Generate actual QR code image
          const qrCodeImage = await QRCodeGenerator.generateQRCode(data.qrConfig.url, {
            size: data.qrConfig.size,
            style: {
              foregroundColor: data.qrConfig.customOptions?.foregroundColor || '#10b981',
              backgroundColor: data.qrConfig.customOptions?.backgroundColor || '#ffffff',
              margin: data.qrConfig.customOptions?.margin || 4,
              cornerRadius: data.qrConfig.customOptions?.cornerRadius || 8
            },
            errorCorrectionLevel: data.qrConfig.customOptions?.errorCorrectionLevel || 'M'
          });
          
          setActiveQRCode(qrCodeImage);
          setCurrentConfig(QRCodeManager.createConfig(handle, data.qrConfig));
          
          // Invalidate and refetch QR codes
          await queryClient.invalidateQueries({ queryKey: ['/api/qr/codes'] });
          
          toast({
            title: "QR Code Generated!",
            description: `Ready to share your tip page`,
          });
        } catch (error) {
          throw new Error('Failed to generate QR code image');
        }
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Could not generate QR code",
        variant: "destructive"
      });
    },
    onSettled: () => {
      setIsGenerating(false);
    }
  });

  // Update QR code mutation
  const updateMutation = useMutation({
    mutationFn: async ({ qrCodeId, config }: { qrCodeId: string; config: Partial<QRCodeConfig> }) => {
      const response = await apiRequest('PUT', `/api/qr/codes/${qrCodeId}`, {
        name: config.name,
        size: config.size,
        customOptions: config.style
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/qr/codes'] });
      toast({
        title: "QR Code Updated!",
        description: "Changes saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Could not update QR code",
        variant: "destructive"
      });
    }
  });

  // Delete QR code mutation
  const deleteMutation = useMutation({
    mutationFn: async (qrCodeId: string) => {
      await apiRequest('DELETE', `/api/qr/codes/${qrCodeId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/qr/codes'] });
      toast({
        title: "QR Code Deleted",
        description: "QR code removed successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Could not delete QR code",
        variant: "destructive"
      });
    }
  });

  // Generate new QR code
  const generateQRCode = useCallback(async (config: Partial<QRCodeConfig> = {}, forceRegenerate = false) => {
    if (!user) return;
    
    setIsGenerating(true);
    
    // Validate configuration based on user plan
    const fullConfig = QRCodeManager.createConfig(handle, config);
    const { adjustedConfig, restrictions } = QRCodeManager.validateConfig(fullConfig, isPro);
    
    if (restrictions.length > 0) {
      toast({
        title: "Configuration Adjusted",
        description: restrictions.join(', '),
        variant: "default"
      });
    }
    
    generateMutation.mutate({ ...adjustedConfig, regenerate: forceRegenerate });
  }, [user, handle, isPro, generateMutation, toast]);

  // Update existing QR code
  const updateQRCode = useCallback(async (qrCodeId: string, config: Partial<QRCodeConfig>) => {
    if (!user) return;
    
    const { adjustedConfig, restrictions } = QRCodeManager.validateConfig(
      QRCodeManager.createConfig(handle, config), 
      isPro
    );
    
    if (restrictions.length > 0) {
      toast({
        title: "Configuration Adjusted",
        description: restrictions.join(', '),
        variant: "default"
      });
    }
    
    updateMutation.mutate({ qrCodeId, config: adjustedConfig });
  }, [user, handle, isPro, updateMutation, toast]);

  // Delete QR code
  const deleteQRCode = useCallback(async (qrCodeId: string) => {
    if (!user) return;
    deleteMutation.mutate(qrCodeId);
  }, [user, deleteMutation]);

  // Download QR code
  const downloadQRCode = useCallback((format: 'single' | 'sheet' = 'single', filename?: string) => {
    if (!activeQRCode) return;

    if (format === 'single') {
      QRCodeGenerator.downloadQRCode(activeQRCode, filename || `gratitude-${handle}-qr`);
      toast({
        title: "Downloaded!",
        description: "QR code saved to downloads",
      });
    } else {
      generatePrintableSheet();
    }
  }, [activeQRCode, handle, toast]);

  // Generate printable sheet
  const generatePrintableSheet = useCallback(async () => {
    if (!currentConfig) return;
    
    try {
      setIsGenerating(true);
      const sheet = await QRCodeGenerator.generatePrintableQRSheet(handle, 6, {
        primaryColor: currentConfig.style.foregroundColor,
        backgroundColor: currentConfig.style.backgroundColor,
        includeText: true,
        businessName: `Tip ${handle}`
      });

      const link = document.createElement('a');
      link.download = `gratitude-${handle}-sheet.png`;
      link.href = sheet;
      link.click();

      toast({
        title: "Print Sheet Ready!",
        description: "Printable QR sheet downloaded",
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Could not create print sheet",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [currentConfig, handle, toast]);

  // Copy QR code to clipboard
  const copyQRCode = useCallback(async () => {
    if (!activeQRCode) return;
    
    try {
      const response = await fetch(activeQRCode);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      
      toast({
        title: "Copied!",
        description: "QR code copied to clipboard",
      });
    } catch (error) {
      // Fallback to copying URL
      const tipUrl = URLManager.generateTipPageURL({ handle });
      await navigator.clipboard.writeText(tipUrl);
      
      toast({
        title: "URL Copied!",
        description: "Tip page URL copied to clipboard",
      });
    }
  }, [activeQRCode, handle, toast]);

  // Get tip page URL for current handle
  const getTipPageURL = useCallback((options: { source?: string; amount?: number; message?: string } = {}) => {
    return URLManager.generateTipPageURL({
      handle,
      source: options.source as any,
      amount: options.amount,
      message: options.message
    });
  }, [handle]);

  return {
    // State
    qrCodes,
    activeQRCode,
    currentConfig,
    isLoading: isLoadingCodes || isGenerating,
    isGenerating,
    
    // Actions
    generateQRCode,
    updateQRCode,
    deleteQRCode,
    downloadQRCode,
    copyQRCode,
    generatePrintableSheet,
    refetchCodes,
    getTipPageURL,
    
    // Mutations
    generateMutation,
    updateMutation,
    deleteMutation,
    
    // Utils
    URLManager,
    QRCodeManager
  };
}
// Enhanced QR Code generation and management
export interface QRCodeOptions {
  size: number;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  margin: number;
  format: 'png' | 'svg';
  foregroundColor: string;
  backgroundColor: string;
  logoUrl?: string;
  logoSize?: number;
}

export interface QRCodeAnalytics {
  scans: number;
  lastScanned: string | null;
  locations: Array<{ country: string; count: number }>;
  devices: Array<{ type: string; count: number }>;
}

export class EnhancedQRGenerator {
  private baseUrl = 'https://api.qrserver.com/v1/create-qr-code/';
  
  constructor(private apiEndpoint?: string) {}

  generateQRUrl(data: string, options: Partial<QRCodeOptions> = {}): string {
    const defaultOptions: QRCodeOptions = {
      size: 256,
      errorCorrectionLevel: 'M',
      margin: 1,
      format: 'png',
      foregroundColor: '000000',
      backgroundColor: 'FFFFFF',
    };

    const config = { ...defaultOptions, ...options };
    
    const params = new URLSearchParams({
      size: `${config.size}x${config.size}`,
      data: encodeURIComponent(data),
      format: config.format,
      ecc: config.errorCorrectionLevel,
      margin: config.margin.toString(),
      color: config.foregroundColor,
      bgcolor: config.backgroundColor,
    });

    return `${this.baseUrl}?${params.toString()}`;
  }

  async generateCustomQR(data: string, options: Partial<QRCodeOptions> = {}): Promise<string> {
    // For production, this would call our backend API to generate custom QR codes
    // For now, return the standard QR URL with enhanced parameters
    return this.generateQRUrl(data, options);
  }

  async trackQRScan(userHandle: string, metadata: any = {}): Promise<void> {
    try {
      await fetch('/api/qr/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userHandle, 
          metadata: {
            ...metadata,
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
            referrer: document.referrer || 'direct'
          }
        }),
      });
    } catch (error) {
      console.warn('QR tracking failed:', error);
    }
  }

  async getQRAnalytics(userHandle: string): Promise<QRCodeAnalytics | null> {
    try {
      const response = await fetch(`/api/qr/analytics/${userHandle}`);
      if (response.ok) {
        return response.json();
      }
    } catch (error) {
      console.warn('QR analytics failed:', error);
    }
    return null;
  }

  validateQRData(data: string): { valid: boolean; error?: string } {
    if (!data || data.trim().length === 0) {
      return { valid: false, error: 'QR data cannot be empty' };
    }

    if (data.length > 2048) {
      return { valid: false, error: 'QR data too long (max 2048 characters)' };
    }

    try {
      new URL(data);
      return { valid: true };
    } catch {
      return { valid: false, error: 'Invalid URL format' };
    }
  }

  getRecommendedSize(usage: 'print' | 'digital' | 'business-card' | 'poster'): number {
    const sizeMap = {
      'business-card': 128,
      'digital': 256,
      'print': 512,
      'poster': 1024,
    };
    return sizeMap[usage] || 256;
  }

  calculatePrintDimensions(pixels: number, dpi: number = 300): string {
    const inches = pixels / dpi;
    const cm = inches * 2.54;
    return `${inches.toFixed(1)}" (${cm.toFixed(1)} cm)`;
  }

  getOptimalErrorCorrection(usage: 'clean' | 'normal' | 'damaged'): QRCodeOptions['errorCorrectionLevel'] {
    const correctionMap = {
      'clean': 'L' as const,      // 7% recovery
      'normal': 'M' as const,     // 15% recovery
      'damaged': 'H' as const,    // 30% recovery
    };
    return correctionMap[usage] || 'M';
  }
}

// Singleton instance
export const qrGenerator = new EnhancedQRGenerator(
  typeof window !== 'undefined' ? window.location.origin : undefined
);

// QR Code presets for different use cases
export const QR_PRESETS = {
  businessCard: {
    size: 128,
    errorCorrectionLevel: 'M' as const,
    margin: 1,
    format: 'png' as const,
    foregroundColor: '000000',
    backgroundColor: 'FFFFFF',
  },
  printFlyer: {
    size: 512,
    errorCorrectionLevel: 'M' as const,
    margin: 2,
    format: 'png' as const,
    foregroundColor: '000000',
    backgroundColor: 'FFFFFF',
  },
  digitalShare: {
    size: 256,
    errorCorrectionLevel: 'L' as const,
    margin: 1,
    format: 'png' as const,
    foregroundColor: '000000',
    backgroundColor: 'FFFFFF',
  },
  posterLarge: {
    size: 1024,
    errorCorrectionLevel: 'H' as const,
    margin: 3,
    format: 'png' as const,
    foregroundColor: '000000',
    backgroundColor: 'FFFFFF',
  },
} as const;
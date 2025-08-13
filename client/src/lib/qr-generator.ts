// QR Code generation using Google Charts API
// This provides a reliable QR code service without additional dependencies

export interface QRCodeStyle {
  foregroundColor: string;
  backgroundColor: string;
  logoUrl?: string;
  cornerRadius: number;
  margin: number;
}

export interface QRCodeOptions {
  size: number;
  style?: Partial<QRCodeStyle>;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

export interface QRGenerationOptions {
  size: number;
  style: QRCodeStyle;
  format: 'png' | 'svg';
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
}

export class QRCodeGenerator {
  private static defaultOptions: QRGenerationOptions = {
    size: 512,
    style: {
      foregroundColor: '#10b981',
      backgroundColor: '#ffffff',
      cornerRadius: 8,
      margin: 4
    },
    format: 'png',
    errorCorrectionLevel: 'M'
  };

  static async generateQRCode(url: string, options: QRCodeOptions): Promise<string> {
    try {
      const size = options.size || 512;
      const errorLevel = options.errorCorrectionLevel || 'M';
      const encodedUrl = encodeURIComponent(url);
      
      // Use Google Charts QR API
      const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=${size}x${size}&chl=${encodedUrl}&choe=UTF-8&chld=${errorLevel}|${options.style?.margin || 4}`;
      
      // If custom colors are needed, process the image
      if (options.style?.foregroundColor && options.style.foregroundColor !== '#000000') {
        return await this.applyCustomColors(qrUrl, options);
      }
      
      return qrUrl;
    } catch (error) {
      console.error('QR generation error:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  private static async applyCustomColors(googleUrl: string, options: QRCodeOptions): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas not supported'));
            return;
          }
          
          const size = options.size || 512;
          canvas.width = size;
          canvas.height = size;
          
          // Fill background
          ctx.fillStyle = options.style?.backgroundColor || '#ffffff';
          ctx.fillRect(0, 0, size, size);
          
          // Draw the QR code
          ctx.drawImage(img, 0, 0, size, size);
          
          // Apply custom foreground color if specified
          const fgColor = options.style?.foregroundColor;
          if (fgColor && fgColor !== '#000000') {
            const imageData = ctx.getImageData(0, 0, size, size);
            const data = imageData.data;
            
            // Parse hex color
            const hex = fgColor.replace('#', '');
            const r = parseInt(hex.substr(0, 2), 16);
            const g = parseInt(hex.substr(2, 2), 16);
            const b = parseInt(hex.substr(4, 2), 16);
            
            // Replace black/dark pixels with custom color
            for (let i = 0; i < data.length; i += 4) {
              // Check if pixel is dark (QR code pattern)
              if (data[i] < 128 && data[i + 1] < 128 && data[i + 2] < 128) {
                data[i] = r;     // Red
                data[i + 1] = g; // Green
                data[i + 2] = b; // Blue
                // Alpha stays the same
              }
            }
            
            ctx.putImageData(imageData, 0, 0);
          }
          
          resolve(canvas.toDataURL('image/png'));
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = () => reject(new Error('Failed to load QR image from Google Charts'));
      img.src = googleUrl;
    });
  }

  static async generateTipPageQR(
    handle: string,
    customization?: {
      primaryColor?: string;
      backgroundColor?: string;
      size?: number;
    }
  ): Promise<string> {
    const baseUrl = window.location.origin;
    const tipPageUrl = `${baseUrl}/u/${handle}?from=qr&utm_source=qr_code&utm_medium=scan`;
    
    const options: QRCodeOptions = {
      size: customization?.size || 512,
      style: {
        foregroundColor: customization?.primaryColor || '#10b981',
        backgroundColor: customization?.backgroundColor || '#ffffff',
        cornerRadius: 8,
        margin: 4
      },
      errorCorrectionLevel: 'M'
    };

    return this.generateQRCode(tipPageUrl, options);
  }

  static downloadQRCode(qrDataUrl: string, filename: string = 'qr-code'): void {
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = qrDataUrl;
    link.click();
  }

  static async generatePrintableQRSheet(
    handle: string,
    count: number = 6,
    options?: {
      primaryColor?: string;
      backgroundColor?: string;
      businessName?: string;
      includeText?: boolean;
    }
  ): Promise<string> {
    try {
      const qrSize = 200;
      const qrCode = await this.generateTipPageQR(handle, {
        primaryColor: options?.primaryColor,
        backgroundColor: options?.backgroundColor,
        size: qrSize
      });

      // Create a larger canvas for the sheet
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      // Calculate grid layout
      const cols = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      const margin = 40;
      const qrSpacing = 20;
      const textHeight = options?.includeText ? 30 : 0;
      
      canvas.width = cols * (qrSize + qrSpacing) + margin * 2;
      canvas.height = rows * (qrSize + qrSpacing + textHeight) + margin * 2;

      // Fill background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Load QR code image
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = qrCode;
      });

      // Draw QR codes in grid
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        
        const x = margin + col * (qrSize + qrSpacing);
        const y = margin + row * (qrSize + qrSpacing + textHeight);
        
        // Draw QR code
        ctx.drawImage(img, x, y, qrSize, qrSize);
        
        // Draw text if enabled
        if (options?.includeText && options?.businessName) {
          ctx.fillStyle = '#333333';
          ctx.font = '14px Arial';
          ctx.textAlign = 'center';
          ctx.fillText(options.businessName, x + qrSize / 2, y + qrSize + 20);
        }
      }

      return canvas.toDataURL('image/png');
    } catch (error) {
      console.error('Print sheet generation error:', error);
      throw new Error('Failed to generate printable QR sheet');
    }
  }

  static async copyQRToClipboard(qrDataUrl: string): Promise<void> {
    try {
      // Convert data URL to blob
      const response = await fetch(qrDataUrl);
      const blob = await response.blob();
      
      // Use Clipboard API if available
      if (navigator.clipboard && ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
      } else {
        throw new Error('Clipboard API not supported');
      }
    } catch (error) {
      console.error('Copy to clipboard error:', error);
      throw new Error('Failed to copy QR code to clipboard');
    }
  }

  // Generate QR code with tracking parameters
  static generateTrackingURL(handle: string, campaign?: string): string {
    const baseUrl = window.location.origin;
    const params = new URLSearchParams({
      from: 'qr',
      utm_source: 'qr_code',
      utm_medium: 'scan',
      utm_campaign: campaign || 'default'
    });
    
    return `${baseUrl}/u/${handle}?${params.toString()}`;
  }
}

// Export default instance for convenience
export const qrGenerator = QRCodeGenerator;
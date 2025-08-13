/**
 * Persistent QR Code Management System
 * Handles QR code generation with persistence and proper deployment URL handling
 */

export interface QRCodeData {
  id: string;
  url: string;
  qrImageUrl: string;
  size: number;
  style: any;
  createdAt: string;
  handle: string;
}

export class PersistentQRManager {
  private static API_BASE = '/api/qr';
  
  /**
   * Generate or retrieve existing QR code for a handle
   */
  static async getOrCreateQRCode(handle: string, options: {
    size?: number;
    style?: any;
    regenerate?: boolean;
  } = {}): Promise<QRCodeData | null> {
    try {
      const token = localStorage.getItem('gratitude-token');
      if (!token) {
        throw new Error('Authentication required');
      }

      // First, try to get existing QR codes
      if (!options.regenerate) {
        const existing = await this.getExistingQRCodes();
        if (existing.length > 0) {
          // Return the first existing QR code
          return existing[0];
        }
      }

      // Generate new QR code
      const response = await fetch(`${this.API_BASE}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: `QR Code for @${handle}`,
          size: options.size || 512,
          preset: 'digitalShare',
          customOptions: options.style || {},
          regenerate: options.regenerate || false,
        }),
      });

      if (!response.ok) {
        throw new Error(`QR generation failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        // Generate the actual QR image URL using Google Charts API
        const qrImageUrl = this.generateQRImageUrl(result.qrConfig.url, {
          size: result.qrConfig.size,
          ...result.qrConfig.customOptions
        });

        return {
          id: result.qrConfig.id,
          url: result.qrConfig.url,
          qrImageUrl,
          size: result.qrConfig.size,
          style: result.qrConfig.customOptions || {},
          createdAt: new Date().toISOString(),
          handle,
        };
      }

      throw new Error('QR code generation failed');
    } catch (error) {
      console.error('QR Code generation error:', error);
      return null;
    }
  }

  /**
   * Get existing QR codes for the current user
   */
  static async getExistingQRCodes(): Promise<QRCodeData[]> {
    try {
      const token = localStorage.getItem('gratitude-token');
      if (!token) return [];

      const response = await fetch(`${this.API_BASE}/codes`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) return [];

      const qrCodes = await response.json();
      
      // Convert to QRCodeData format and generate image URLs
      return qrCodes.map((qr: any) => ({
        id: qr.id,
        url: qr.url,
        qrImageUrl: this.generateQRImageUrl(qr.url, { size: qr.size, ...qr.style }),
        size: qr.size,
        style: qr.style,
        createdAt: qr.createdAt,
        handle: this.extractHandleFromUrl(qr.url) || '',
      }));
    } catch (error) {
      console.error('Error fetching QR codes:', error);
      return [];
    }
  }

  /**
   * Generate QR image URL using Google Charts API
   */
  private static generateQRImageUrl(url: string, options: {
    size?: number;
    foregroundColor?: string;
    backgroundColor?: string;
    margin?: number;
  } = {}): string {
    const size = options.size || 512;
    const errorLevel = 'M';
    const margin = options.margin || 4;
    const encodedUrl = encodeURIComponent(url);
    
    // Use Google Charts QR API for consistent generation
    return `https://chart.googleapis.com/chart?cht=qr&chs=${size}x${size}&chl=${encodedUrl}&choe=UTF-8&chld=${errorLevel}|${margin}`;
  }

  /**
   * Extract handle from QR URL
   */
  private static extractHandleFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const match = urlObj.pathname.match(/^\/u\/([a-zA-Z0-9_-]+)$/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  /**
   * Download QR code as image
   */
  static async downloadQRCode(qrData: QRCodeData, filename?: string): Promise<void> {
    try {
      const link = document.createElement('a');
      link.href = qrData.qrImageUrl;
      link.download = filename || `qr-code-${qrData.handle}-${qrData.size}px.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Download failed:', error);
    }
  }

  /**
   * Generate deployment-ready URL for the QR code
   */
  static generateDeploymentUrl(handle: string): string {
    // Detect deployment environment
    if (typeof window !== 'undefined') {
      const currentHost = window.location.host;
      
      // Use current host for URL generation
      const protocol = window.location.protocol;
      const baseUrl = `${protocol}//${currentHost}`;
      
      return `${baseUrl}/u/${handle}?from=qr&utm_source=qr_code&utm_medium=scan`;
    }
    
    // Fallback for server-side rendering
    return `https://your-app.replit.dev/u/${handle}?from=qr&utm_source=qr_code&utm_medium=scan`;
  }

  /**
   * Update QR code configuration
   */
  static async updateQRCode(qrId: string, updates: {
    name?: string;
    size?: number;
    style?: any;
  }): Promise<QRCodeData | null> {
    try {
      const token = localStorage.getItem('gratitude-token');
      if (!token) throw new Error('Authentication required');

      const response = await fetch(`${this.API_BASE}/codes/${qrId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) throw new Error('Update failed');

      const result = await response.json();
      
      if (result.success) {
        const qr = result.qrCode;
        return {
          id: qr.id,
          url: qr.url,
          qrImageUrl: this.generateQRImageUrl(qr.url, { size: qr.size, ...qr.style }),
          size: qr.size,
          style: qr.style,
          createdAt: qr.createdAt,
          handle: this.extractHandleFromUrl(qr.url) || '',
        };
      }

      return null;
    } catch (error) {
      console.error('QR update error:', error);
      return null;
    }
  }
}
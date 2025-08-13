/**
 * URL Management System for Gratitude.io
 * Handles all URL generation, QR codes, deep links, and routing logic
 */

export interface TipPageOptions {
  handle: string;
  source?: 'qr' | 'share' | 'direct' | 'social';
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  amount?: number;
  message?: string;
}

export interface ShortLinkData {
  id: string;
  originalUrl: string;
  shortCode: string;
  clickCount: number;
  createdAt: string;
  expiresAt?: string;
}

export class URLManager {
  private static baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  
  /**
   * Generate tip page URL with tracking parameters
   */
  static generateTipPageURL(options: TipPageOptions): string {
    const { handle, source, utm_source, utm_medium, utm_campaign, amount, message } = options;
    const baseUrl = `${this.baseUrl}/u/${handle}`;
    const params = new URLSearchParams();

    // Add tracking parameters
    if (source) params.append('from', source);
    if (utm_source) params.append('utm_source', utm_source);
    if (utm_medium) params.append('utm_medium', utm_medium);
    if (utm_campaign) params.append('utm_campaign', utm_campaign);
    
    // Add prefill parameters
    if (amount && amount > 0) params.append('amount', amount.toString());
    if (message) params.append('message', encodeURIComponent(message));

    const paramString = params.toString();
    return paramString ? `${baseUrl}?${paramString}` : baseUrl;
  }

  /**
   * Generate QR code URL with optimal tracking
   */
  static generateQRCodeURL(handle: string, qrId?: string): string {
    return this.generateTipPageURL({
      handle,
      source: 'qr',
      utm_source: 'qr_code',
      utm_medium: 'scan',
      utm_campaign: qrId || 'default'
    });
  }

  /**
   * Generate social sharing URL
   */
  static generateSocialShareURL(handle: string, platform: 'twitter' | 'facebook' | 'linkedin' | 'instagram'): string {
    return this.generateTipPageURL({
      handle,
      source: 'social',
      utm_source: platform,
      utm_medium: 'social_share'
    });
  }

  /**
   * Generate short link for easier sharing
   */
  static generateShortCode(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Parse URL parameters from current page
   */
  static parseURLParameters(): {
    from?: string;
    amount?: number;
    message?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  } {
    if (typeof window === 'undefined') return {};
    
    const params = new URLSearchParams(window.location.search);
    const result: any = {};
    
    if (params.get('from')) result.from = params.get('from');
    if (params.get('amount')) result.amount = parseFloat(params.get('amount') || '0');
    if (params.get('message')) result.message = decodeURIComponent(params.get('message') || '');
    if (params.get('utm_source')) result.utm_source = params.get('utm_source');
    if (params.get('utm_medium')) result.utm_medium = params.get('utm_medium');
    if (params.get('utm_campaign')) result.utm_campaign = params.get('utm_campaign');
    
    return result;
  }

  /**
   * Clean URL for display purposes
   */
  static cleanDisplayURL(url: string): string {
    try {
      const urlObj = new URL(url);
      return `${urlObj.hostname}${urlObj.pathname}`;
    } catch {
      return url;
    }
  }

  /**
   * Validate if URL is a valid tip page URL
   */
  static isValidTipPageURL(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.pathname.match(/^\/u\/[a-zA-Z0-9_-]+$/) !== null;
    } catch {
      return false;
    }
  }

  /**
   * Extract handle from tip page URL
   */
  static extractHandleFromURL(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const match = urlObj.pathname.match(/^\/u\/([a-zA-Z0-9_-]+)$/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  /**
   * Generate NFC data payload
   */
  static generateNFCPayload(handle: string): string {
    const url = this.generateQRCodeURL(handle);
    return `BEGIN:VCARD
VERSION:3.0
FN:Tip ${handle}
URL:${url}
NOTE:Scan to tip
END:VCARD`;
  }

  /**
   * Generate Apple Wallet pass URL
   */
  static generateWalletPassURL(handle: string, displayName: string): string {
    const tipUrl = this.generateTipPageURL({ handle, source: 'direct' });
    return `data:text/vcard;charset=utf-8,BEGIN%3AVCARD%0AVERSION%3A3.0%0AFN%3A${encodeURIComponent(displayName)}%0AURL%3A${encodeURIComponent(tipUrl)}%0ANOTE%3AScan%20to%20tip%0AEND%3AVCARD`;
  }
}

/**
 * QR Code Configuration and Management
 */
export interface QRCodeConfig {
  id?: string;
  handle: string;
  name: string;
  size: 256 | 512 | 1024 | 2048;
  style: {
    foregroundColor: string;
    backgroundColor: string;
    cornerRadius: number;
    margin: number;
    logo?: string;
  };
  format: 'png' | 'svg';
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  trackingEnabled: boolean;
  expiresAt?: Date;
}

export class QRCodeManager {
  /**
   * Generate QR code configuration
   */
  static createConfig(handle: string, options: Partial<QRCodeConfig> = {}): QRCodeConfig {
    return {
      handle,
      name: options.name || `QR Code for @${handle}`,
      size: options.size || 512,
      style: {
        foregroundColor: options.style?.foregroundColor || '#10b981',
        backgroundColor: options.style?.backgroundColor || '#ffffff',
        cornerRadius: options.style?.cornerRadius || 8,
        margin: options.style?.margin || 4,
        logo: options.style?.logo
      },
      format: options.format || 'png',
      errorCorrectionLevel: options.errorCorrectionLevel || 'M',
      trackingEnabled: options.trackingEnabled ?? true,
      expiresAt: options.expiresAt,
      ...options
    };
  }

  /**
   * Generate QR code URL for configuration
   */
  static getQRCodeURL(config: QRCodeConfig): string {
    return URLManager.generateQRCodeURL(config.handle, config.id);
  }

  /**
   * Validate QR code configuration for user plan
   */
  static validateConfig(config: QRCodeConfig, isPro: boolean): {
    isValid: boolean;
    adjustedConfig: QRCodeConfig;
    restrictions: string[];
  } {
    const restrictions: string[] = [];
    const adjustedConfig = { ...config };

    // Size restrictions for free users
    if (!isPro && config.size > 256) {
      adjustedConfig.size = 256;
      restrictions.push('QR code size limited to 256px for free users');
    }

    // Style restrictions for free users
    if (!isPro && (config.style.logo || config.style.cornerRadius > 8)) {
      adjustedConfig.style.logo = undefined;
      adjustedConfig.style.cornerRadius = 8;
      restrictions.push('Custom styling limited for free users');
    }

    return {
      isValid: restrictions.length === 0,
      adjustedConfig,
      restrictions
    };
  }
}

/**
 * Link tracking and analytics
 */
export interface LinkClickData {
  url: string;
  timestamp: Date;
  referrer?: string;
  userAgent?: string;
  ipHash?: string;
  source: 'qr' | 'share' | 'direct' | 'social';
}

export class LinkTracker {
  /**
   * Track link click event
   */
  static async trackClick(data: LinkClickData): Promise<void> {
    try {
      await fetch('/api/analytics/link-click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.warn('Link tracking failed:', error);
    }
  }

  /**
   * Track QR code scan
   */
  static async trackQRScan(handle: string, metadata: Record<string, any> = {}): Promise<void> {
    try {
      await fetch('/api/analytics/qr-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          handle,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          referrer: document.referrer,
          ...metadata
        })
      });
    } catch (error) {
      console.warn('QR scan tracking failed:', error);
    }
  }
}
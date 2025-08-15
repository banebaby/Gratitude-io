import nodemailer from 'nodemailer';
import twilio from 'twilio';

interface NotificationConfig {
  email: {
    host: string;
    port: number;
    secure: boolean;
    auth: {
      user: string;
      pass: string;
    };
  };
  sms: {
    accountSid: string;
    authToken: string;
    phoneNumber: string;
  };
}

class NotificationService {
  private emailTransporter: nodemailer.Transporter | null = null;
  private twilioClient: twilio.Twilio | null = null;
  private config: NotificationConfig | null = null;

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Initialize email service
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
      }
    };

    if (emailConfig.auth.user && emailConfig.auth.pass) {
      this.emailTransporter = nodemailer.createTransport(emailConfig);
    }

    // Initialize SMS service (Twilio)
    const smsConfig = {
      accountSid: process.env.TWILIO_ACCOUNT_SID || '',
      authToken: process.env.TWILIO_AUTH_TOKEN || '',
      phoneNumber: process.env.TWILIO_PHONE_NUMBER || ''
    };

    if (smsConfig.accountSid && smsConfig.authToken && smsConfig.phoneNumber) {
      this.twilioClient = twilio(smsConfig.accountSid, smsConfig.authToken);
      console.log(`Twilio initialized with phone number: ${smsConfig.phoneNumber}`);
    } else {
      console.warn('Twilio not initialized - missing credentials:', {
        hasAccountSid: !!smsConfig.accountSid,
        hasAuthToken: !!smsConfig.authToken,
        hasPhoneNumber: !!smsConfig.phoneNumber
      });
    }

    this.config = {
      email: emailConfig,
      sms: smsConfig
    };
  }

  async sendEmail(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
  }): Promise<boolean> {
    if (!this.emailTransporter) {
      console.warn('Email service not configured - missing SMTP credentials');
      return false;
    }

    try {
      const mailOptions = {
        from: `"Gratitude.io" <${this.config?.email.auth.user}>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html || options.text
      };

      await this.emailTransporter.sendMail(mailOptions);
      console.log(`Email sent successfully to ${options.to}`);
      return true;
    } catch (error) {
      console.error('Email send error:', error);
      return false;
    }
  }

  async sendSMS(options: {
    to: string;
    message: string;
  }): Promise<boolean> {
    if (!this.twilioClient || !this.config?.sms.phoneNumber) {
      console.warn('SMS service not configured - missing Twilio credentials');
      return false;
    }

    try {
      // Ensure phone number is in E.164 format
      let phoneNumber = options.to.replace(/\D/g, '');
      if (!phoneNumber.startsWith('1') && phoneNumber.length === 10) {
        phoneNumber = '1' + phoneNumber;
      }
      phoneNumber = '+' + phoneNumber;

      const message = await this.twilioClient.messages.create({
        body: options.message,
        from: this.config.sms.phoneNumber,
        to: phoneNumber
      });

      console.log(`SMS sent successfully to ${options.to}, SID: ${message.sid}, Status: ${message.status}`);
      return true;
    } catch (error) {
      console.error('SMS send error:', error);
      return false;
    }
  }

  // Send tip notification (email + SMS if enabled)
  async sendTipNotification(
    email: string, 
    phone: string | null,
    tipAmount: string,
    customerName?: string,
    enableEmail = true,
    enableSMS = true
  ): Promise<{ emailSent: boolean; smsSent: boolean }> {
    const results = { emailSent: false, smsSent: false };

    const tipAmountFormatted = `$${parseFloat(tipAmount).toFixed(2)}`;
    const fromText = customerName ? ` from ${customerName}` : '';

    // Send email notification
    if (enableEmail) {
      const emailContent = {
        subject: `💰 New tip received: ${tipAmountFormatted}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #f8fafc; border-radius: 12px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #10b981; font-size: 24px; margin: 0;">Gratitude.io</h1>
              <p style="color: #64748b; margin: 5px 0 0 0;">Digital Tip Platform</p>
            </div>
            
            <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
              <h2 style="color: #10b981; margin: 0 0 10px 0; font-size: 28px;">${tipAmountFormatted}</h2>
              <p style="color: #f8fafc; margin: 0; font-size: 16px;">New tip received${fromText}</p>
            </div>
            
            <div style="background: rgba(30, 41, 59, 0.6); border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="color: #cbd5e1; margin: 0; font-size: 14px;">
                <strong>Received:</strong> ${new Date().toLocaleString()}<br>
                <strong>Platform:</strong> Gratitude.io Digital Tips
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.BASE_URL || 'https://gratitude.io'}/dashboard" 
                 style="display: inline-block; background: linear-gradient(135deg, #10b981, #059669); color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 500;">
                View Dashboard
              </a>
            </div>
            
            <div style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(100, 116, 139, 0.3);">
              <p style="color: #64748b; font-size: 12px; margin: 0;">
                Gratitude.io - Professional Digital Tipping Platform
              </p>
            </div>
          </div>
        `,
        text: `New tip received: ${tipAmountFormatted}${fromText}\n\nReceived: ${new Date().toLocaleString()}\nView your dashboard: ${process.env.BASE_URL || 'https://gratitude.io'}/dashboard`
      };

      results.emailSent = await this.sendEmail({
        to: email,
        ...emailContent
      });
    }

    // Send SMS notification
    if (enableSMS && phone) {
      const smsMessage = `💰 New tip: ${tipAmountFormatted}${fromText}! View dashboard: ${process.env.BASE_URL || 'https://gratitude.io'}/dashboard`;
      
      results.smsSent = await this.sendSMS({
        to: phone,
        message: smsMessage
      });
    }

    return results;
  }

  // Send 2FA code
  async send2FACode(
    email: string,
    phone: string | null,
    code: string,
    method: 'email' | 'sms' = 'email'
  ): Promise<boolean> {
    if (method === 'email') {
      return await this.sendEmail({
        to: email,
        subject: 'Gratitude.io - Your 2FA Verification Code',
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1f2937;">Your verification code</h2>
            <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
              <h1 style="font-size: 32px; letter-spacing: 8px; margin: 0; color: #1f2937; font-family: monospace;">${code}</h1>
            </div>
            <p style="color: #6b7280;">This code expires in 10 minutes. If you didn't request this, please ignore this email.</p>
            <p style="color: #6b7280; font-size: 12px;">Gratitude.io Security Team</p>
          </div>
        `,
        text: `Your Gratitude.io verification code is: ${code}\n\nThis code expires in 10 minutes.`
      });
    } else if (method === 'sms' && phone) {
      return await this.sendSMS({
        to: phone,
        message: `Your Gratitude.io verification code is: ${code}\n\nExpires in 10 minutes.`
      });
    }
    
    return false;
  }

  // Send security alert
  async sendSecurityAlert(
    email: string,
    phone: string | null,
    alertType: string,
    details: string,
    enableEmail = true,
    enableSMS = true
  ): Promise<{ emailSent: boolean; smsSent: boolean }> {
    const results = { emailSent: false, smsSent: false };

    if (enableEmail) {
      results.emailSent = await this.sendEmail({
        to: email,
        subject: `🔒 Gratitude.io Security Alert: ${alertType}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h2 style="color: #dc2626; margin: 0 0 10px 0;">🔒 Security Alert</h2>
              <h3 style="color: #1f2937; margin: 0 0 10px 0;">${alertType}</h3>
              <p style="color: #374151; margin: 0;">${details}</p>
            </div>
            <p style="color: #6b7280; font-size: 14px;">
              Time: ${new Date().toLocaleString()}<br>
              If this wasn't you, please secure your account immediately.
            </p>
            <div style="text-align: center; margin-top: 20px;">
              <a href="${process.env.BASE_URL || 'https://gratitude.io'}/settings" 
                 style="display: inline-block; background: #dc2626; color: white; text-decoration: none; padding: 10px 20px; border-radius: 6px;">
                Review Security Settings
              </a>
            </div>
          </div>
        `,
        text: `Security Alert: ${alertType}\n\n${details}\n\nTime: ${new Date().toLocaleString()}\n\nReview settings: ${process.env.BASE_URL || 'https://gratitude.io'}/settings`
      });
    }

    if (enableSMS && phone) {
      results.smsSent = await this.sendSMS({
        to: phone,
        message: `🔒 Gratitude.io Security Alert: ${alertType}\n${details}\nTime: ${new Date().toLocaleString()}`
      });
    }

    return results;
  }

  // Test connectivity
  async testServices(): Promise<{ email: boolean; sms: boolean }> {
    const results = { email: false, sms: false };

    // Test email
    if (this.emailTransporter) {
      try {
        await this.emailTransporter.verify();
        results.email = true;
      } catch (error) {
        console.error('Email service test failed:', error);
      }
    }

    // Test SMS (Twilio)
    if (this.twilioClient) {
      try {
        await this.twilioClient.api.accounts.list({ limit: 1 });
        results.sms = true;
      } catch (error) {
        console.error('SMS service test failed:', error);
      }
    }

    return results;
  }

  // TIPPER-CONTACT-TWILIO: Send tip confirmation SMS notification
  async sendTipConfirmationSMS(
    phoneNumber: string, 
    customerName: string, 
    amount: number, 
    message: string = 'Your tip has been confirmed! Thank you for your support.'
  ): Promise<boolean> {
    const fullMessage = `Hi ${customerName}! Your $${amount.toFixed(2)} tip has been confirmed. ${message}`;
    
    return await this.sendSMS({
      to: phoneNumber,
      message: fullMessage
    });
  }
}

export const notificationService = new NotificationService();
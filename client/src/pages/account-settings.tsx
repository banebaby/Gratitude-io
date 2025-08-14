import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useLocation } from 'wouter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, Save, LogOut, User, Bell, Shield, 
  Mail, Globe, Trash2, AlertTriangle, Smartphone, Key, Copy, Download, MapPin
} from 'lucide-react';
import GooglePlaceFinder from '@/components/GooglePlaceFinder';

export default function AccountSettings() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Get profile for account info
  const { data: profile } = useQuery({
    queryKey: ['/api/profiles/me'],
    retry: false,
  });

  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    phoneNumber: '',
    autoApproveEnabled: false,
    twoFactorEnabled: false,
  });

  // 2FA setup state
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [show2FADisable, setShow2FADisable] = useState(false);
  const [twoFAData, setTwoFAData] = useState<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
    manualEntryKey: string;
  } | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  
  // Pro testing access control
  const [showTestPassword, setShowTestPassword] = useState(false);
  const [testPassword, setTestPassword] = useState('');
  const [testAccessGranted, setTestAccessGranted] = useState(false);
  
  const validateTestPassword = () => {
    if (testPassword === '$12345$6799$') {
      setTestAccessGranted(true);
      setShowTestPassword(false);
      setTestPassword('');
      toast({
        title: "Test Access Granted",
        description: "Pro tier testing controls are now available.",
      });
    } else {
      toast({
        title: "Invalid Password",
        description: "Incorrect test access password.",
        variant: "destructive",
      });
    }
  };

  // Load user settings from server
  const { data: userSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ['/api/settings'],
    enabled: !!user,
    retry: false,
  });

  // Update local settings when server data loads
  useEffect(() => {
    if (userSettings) {
      setSettings({
        emailNotifications: (userSettings as any).emailNotifications ?? true,
        smsNotifications: (userSettings as any).smsNotifications ?? false,
        phoneNumber: (userSettings as any).phoneNumber ?? '',
        autoApproveEnabled: (userSettings as any).autoApproveEnabled ?? false,
        twoFactorEnabled: (userSettings as any).twoFactorEnabled ?? false,
      });
    }
  }, [userSettings]);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Update notification settings
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: typeof settings) => {
      return await apiRequest('PUT', '/api/settings', data);
    },
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Your preferences have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleLogout = () => {
    // Clear local storage and redirect to login
    localStorage.removeItem('gratitude-token');
    queryClient.clear();
    window.location.href = '/api/logout';
  };

  const handleDeleteAccount = () => {
    // Placeholder for account deletion
    toast({
      title: "Feature Coming Soon",
      description: "Account deletion will be available in a future update.",
      variant: "destructive",
    });
    setShowDeleteConfirm(false);
  };

  const toggleSetting = (key: keyof typeof settings) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);
    updateSettingsMutation.mutate(newSettings);
  };

  // 2FA Mutations
  const setup2FAMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/2fa/setup');
    },
    onSuccess: (response) => {
      response.json().then((data) => {
        setTwoFAData(data);
        setShow2FASetup(true);
      });
    },
    onError: (error) => {
      toast({
        title: "Setup Failed",
        description: error.message || "Failed to setup 2FA",
        variant: "destructive",
      });
    }
  });

  const enable2FAMutation = useMutation({
    mutationFn: async ({ secret, token, backupCodes }: { secret: string; token: string; backupCodes: string[] }) => {
      return await apiRequest('POST', '/api/2fa/enable', { secret, token, backupCodes });
    },
    onSuccess: () => {
      toast({
        title: "2FA Enabled",
        description: "Two-factor authentication has been enabled successfully.",
      });
      setShow2FASetup(false);
      setVerificationCode('');
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
    },
    onError: (error) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid verification code",
        variant: "destructive",
      });
    }
  });

  const disable2FAMutation = useMutation({
    mutationFn: async ({ token }: { token: string }) => {
      return await apiRequest('POST', '/api/2fa/disable', { token });
    },
    onSuccess: () => {
      toast({
        title: "2FA Disabled",
        description: "Two-factor authentication has been disabled.",
      });
      setShow2FADisable(false);
      setDisableCode('');
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
    },
    onError: (error) => {
      toast({
        title: "Disable Failed",
        description: error.message || "Invalid verification code",
        variant: "destructive",
      });
    }
  });

  const { data: entitlements } = useQuery({
    queryKey: ['/api/entitlements'],
    enabled: !!user,
    retry: false,
  });

  const handleSetup2FA = () => {
    setup2FAMutation.mutate();
  };

  const handleEnable2FA = () => {
    if (!twoFAData || !verificationCode.trim()) {
      toast({
        title: "Invalid Code",
        description: "Please enter a valid verification code",
        variant: "destructive",
      });
      return;
    }
    enable2FAMutation.mutate({
      secret: twoFAData.secret,
      token: verificationCode,
      backupCodes: twoFAData.backupCodes,
    });
  };

  const handleDisable2FA = () => {
    if (!disableCode.trim()) {
      toast({
        title: "Invalid Code",
        description: "Please enter a valid verification code",
        variant: "destructive",
      });
      return;
    }
    disable2FAMutation.mutate({ token: disableCode });
  };

  // Pro tier test functionality
  const testProUpgradeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/test/upgrade-pro', {});
    },
    onSuccess: () => {
      toast({
        title: "Pro Upgrade Successful",
        description: "Account upgraded to Pro tier for testing. All Pro features unlocked.",
      });
      // Invalidate all relevant queries to refresh UI
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/entitlements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/status'] });
    },
    onError: (error) => {
      toast({
        title: "Test Upgrade Failed",
        description: error.message || "Failed to upgrade to Pro tier",
        variant: "destructive",
      });
    }
  });

  const testProDowngradeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/test/downgrade-free', {});
    },
    onSuccess: () => {
      toast({
        title: "Downgraded to Free",
        description: "Account downgraded to Free tier for testing.",
      });
      // Invalidate all relevant queries to refresh UI
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/entitlements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/status'] });
    },
    onError: (error) => {
      toast({
        title: "Test Downgrade Failed",
        description: error.message || "Failed to downgrade to Free tier",
        variant: "destructive",
      });
    }
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Copied to clipboard",
    });
  };

  const downloadBackupCodes = () => {
    if (!twoFAData?.backupCodes) return;
    
    const content = `Gratitude.io 2FA Backup Codes\n\nGenerated: ${new Date().toLocaleString()}\n\n${twoFAData.backupCodes.join('\n')}\n\nKeep these codes safe and secure. Each code can only be used once.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gratitude-2fa-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Content */}
      <div className="relative min-h-screen p-4">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center mb-8 pt-8">
            <button
              onClick={() => setLocation('/dashboard')}
              className="mr-4 p-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-slate-300 hover:text-white hover:bg-white/20 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-white">Account Settings</h1>
              <p className="text-slate-300">Manage your account preferences and security</p>
            </div>
          </div>

          {/* Account Information */}
          <div className="glass-smooth p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <User className="w-5 h-5 mr-2" />
              Account Information
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Email Address
                  </label>
                  <div className="px-4 py-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg text-slate-400">
                    {(user as any)?.email || 'Not available'}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Profile Handle
                  </label>
                  <div className="px-4 py-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg text-slate-400">
                    @{(profile as any)?.handle || 'Not set'}
                  </div>
                </div>
              </div>
              <div className="pt-4">
                <button
                  onClick={() => setLocation('/profile')}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center"
                >
                  <User className="w-4 h-4 mr-2" />
                  Edit Profile
                </button>
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="glass-smooth p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <Bell className="w-5 h-5 mr-2" />
              Notifications
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-white/10">
                <div>
                  <h3 className="text-white font-medium flex items-center">
                    <Mail className="w-4 h-4 mr-2" />
                    Email to SMS Notifications
                  </h3>
                  <p className="text-slate-400 text-sm">Receive instant notifications about new tips</p>
                </div>
                <button
                  onClick={() => toggleSetting('emailNotifications')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.emailNotifications 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                      : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {settings.emailNotifications && (
                <div className="ml-6 space-y-3 p-4 bg-emerald-500/5 border border-emerald-400/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-white font-medium flex items-center">
                        <Smartphone className="w-4 h-4 mr-2" />
                        SMS Notifications
                      </h4>
                      <p className="text-slate-400 text-sm">Get instant SMS alerts for new tips</p>
                    </div>
                    <button
                      onClick={() => toggleSetting('smsNotifications')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.smsNotifications 
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                          : 'bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.smsNotifications ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  
                  {settings.smsNotifications && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Phone Number
                      </label>
                      <Input
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={settings.phoneNumber}
                        onChange={(e) => {
                          const newSettings = { ...settings, phoneNumber: e.target.value };
                          setSettings(newSettings);
                          updateSettingsMutation.mutate(newSettings);
                        }}
                        className="bg-white/5 border-white/10 text-white placeholder-slate-400"
                      />
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h3 className="text-white font-medium">Auto-Approve Tips</h3>
                  <p className="text-slate-400 text-sm">Automatically approve incoming tips without manual review</p>
                </div>
                <button
                  onClick={() => toggleSetting('autoApproveEnabled')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.autoApproveEnabled 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                      : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.autoApproveEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Security & Privacy */}
          <div className="glass-smooth p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Security & Privacy
            </h2>
            <div className="space-y-4">
              {/* Two-Factor Authentication */}
              <div className="p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-400/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Key className="w-5 h-5 text-emerald-400 mr-3" />
                    <div>
                      <h3 className="text-white font-medium">Two-Factor Authentication</h3>
                      <p className="text-slate-400 text-sm">
                        {settings.twoFactorEnabled 
                          ? "Your account is protected with 2FA" 
                          : `Secure your account with 2FA ${entitlements?.isPro ? "" : "(Pro feature)"}`
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {settings.twoFactorEnabled && (
                      <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 text-xs rounded-full flex items-center">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Enabled
                      </span>
                    )}
                    <Button
                      onClick={() => {
                        if (!entitlements?.isPro) {
                          toast({
                            title: "Pro Feature",
                            description: "Two-factor authentication is available for Pro users",
                            variant: "destructive",
                          });
                          return;
                        }
                        if (settings.twoFactorEnabled) {
                          setShow2FADisable(true);
                        } else {
                          setup2FAMutation.mutate();
                        }
                      }}
                      variant={settings.twoFactorEnabled ? "destructive" : "default"}
                      size="sm"
                      disabled={!entitlements?.isPro}
                      className={settings.twoFactorEnabled 
                        ? "bg-red-600 hover:bg-red-700 text-white"
                        : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                      }
                    >
                      {settings.twoFactorEnabled ? "Disable" : "Enable"} 2FA
                    </Button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-amber-500/10 border border-amber-400/30 rounded-lg">
                <div className="flex items-center">
                  <AlertTriangle className="w-5 h-5 text-amber-400 mr-3" />
                  <div>
                    <h3 className="text-emerald-300 font-medium">Account Secured</h3>
                    <p className="text-emerald-200/70 text-sm">Your account is protected with Replit authentication</p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between items-center py-3 border-b border-white/10">
                <div>
                  <h3 className="text-white font-medium">Connected via Replit</h3>
                  <p className="text-slate-400 text-sm">Secure OAuth authentication</p>
                </div>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 text-sm rounded-full border border-emerald-400/30">
                  Active
                </span>
              </div>

              {/* 2FA Section */}
              <div className="flex justify-between items-start py-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <Smartphone className="w-4 h-4 text-slate-400" />
                    <span className="text-white font-medium">Two-Factor Authentication</span>
                    {(entitlements as any)?.isPro ? (
                      <span className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs px-2 py-1 rounded-full">
                        Pro
                      </span>
                    ) : (
                      <span className="bg-slate-600 text-slate-300 text-xs px-2 py-1 rounded-full">
                        Pro Only
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 text-sm">
                    {settings.twoFactorEnabled 
                      ? "2FA is enabled and protecting your account" 
                      : "Add an extra layer of security to your account"}
                  </p>
                </div>
                <div className="ml-4">
                  {(entitlements as any)?.isPro ? (
                    settings.twoFactorEnabled ? (
                      <button 
                        onClick={() => setShow2FADisable(true)}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200"
                        disabled={disable2FAMutation.isPending}
                      >
                        {disable2FAMutation.isPending ? 'Disabling...' : 'Disable 2FA'}
                      </button>
                    ) : (
                      <button 
                        onClick={handleSetup2FA}
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200"
                        disabled={setup2FAMutation.isPending}
                      >
                        {setup2FAMutation.isPending ? 'Setting up...' : 'Enable 2FA'}
                      </button>
                    )
                  ) : (
                    <button 
                      onClick={() => setLocation('/subscribe')}
                      className="bg-slate-600 hover:bg-slate-500 text-slate-300 px-4 py-2 rounded-lg font-medium transition-all duration-200"
                    >
                      Upgrade to Pro
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Google Places Integration */}
          <div className="mb-6">
            <GooglePlaceFinder
              initialPlace={
                profile?.googlePlaceId
                  ? {
                      placeId: profile.googlePlaceId,
                      name: profile.googlePlaceName || '',
                      address: profile.googlePlaceAddress || ''
                    }
                  : null
              }
              onSaved={() => {
                // Refresh profile data after saving
                queryClient.invalidateQueries({ queryKey: ['/api/profiles/me'] });
                toast({
                  title: "Google Place connected!",
                  description: "Your business is now connected for Google reviews.",
                });
              }}
            />
          </div>

          {/* Actions */}
          <div className="glass-smooth p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4">Account Actions</h2>
            <div className="space-y-4">
              <button
                onClick={handleLogout}
                className="w-full bg-slate-600 hover:bg-slate-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </button>
              
              {/* Pro Tier Testing Section */}
              <div className="pt-4 border-t border-white/10">
                <div className="p-4 bg-emerald-500/10 border border-emerald-400/30 rounded-lg">
                  <div className="flex items-center mb-3">
                    <Shield className="w-5 h-5 text-emerald-400 mr-3" />
                    <h3 className="text-emerald-300 font-medium">Pro Tier Testing</h3>
                  </div>
                  
                  {!testAccessGranted ? (
                    <div className="space-y-3">
                      <p className="text-emerald-200/70 text-sm">
                        Enter password to access Pro tier testing controls.
                      </p>
                      {!showTestPassword ? (
                        <button
                          onClick={() => setShowTestPassword(true)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
                        >
                          <Key className="w-4 h-4 mr-2" />
                          Unlock Test Controls
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <Input
                            type="password"
                            placeholder="Enter test password"
                            value={testPassword}
                            onChange={(e) => setTestPassword(e.target.value)}
                            className="bg-slate-700 border-slate-600 text-white flex-1"
                            onKeyPress={(e) => e.key === 'Enter' && validateTestPassword()}
                          />
                          <button
                            onClick={validateTestPassword}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                          >
                            Unlock
                          </button>
                          <button
                            onClick={() => {
                              setShowTestPassword(false);
                              setTestPassword('');
                            }}
                            className="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-emerald-200/70 text-sm">
                        Test Pro features by upgrading/downgrading your account. Current plan: <span className="font-semibold text-emerald-300">{(user as any)?.plan || 'free'}</span>
                      </p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => testProUpgradeMutation.mutate()}
                          disabled={testProUpgradeMutation.isPending || (user as any)?.plan === 'pro'}
                          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-slate-500 disabled:to-slate-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          {testProUpgradeMutation.isPending ? 'Upgrading...' : 'Test Pro Upgrade'}
                        </button>
                        <button
                          onClick={() => testProDowngradeMutation.mutate()}
                          disabled={testProDowngradeMutation.isPending || (user as any)?.plan === 'free'}
                          className="bg-slate-600 hover:bg-slate-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium transition-colors"
                        >
                          {testProDowngradeMutation.isPending ? 'Downgrading...' : 'Test Free Downgrade'}
                        </button>
                      </div>
                      <button
                        onClick={() => setTestAccessGranted(false)}
                        className="text-emerald-400 hover:text-emerald-300 text-sm underline"
                      >
                        Lock Test Controls
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="pt-4 border-t border-white/10">
                <div className="p-4 bg-red-500/10 border border-red-400/30 rounded-lg">
                  <div className="flex items-center mb-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 mr-3" />
                    <h3 className="text-red-300 font-medium">Danger Zone</h3>
                  </div>
                  <p className="text-red-200/70 text-sm mb-4">
                    Once you delete your account, there is no going back. Please be certain.
                  </p>
                  {!showDeleteConfirm ? (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Account
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-red-300 font-medium">Are you absolutely sure?</p>
                      <div className="flex gap-3">
                        <button
                          onClick={handleDeleteAccount}
                          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                        >
                          Yes, Delete Account
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          className="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2FA Setup Dialog */}
      <Dialog open={show2FASetup} onOpenChange={setShow2FASetup}>
        <DialogContent className="max-w-md bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Setup Two-Factor Authentication</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {twoFAData && (
              <>
                <div className="text-sm text-slate-300 mb-4">
                  1. Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.):
                </div>
                <div className="flex justify-center bg-white p-4 rounded-lg">
                  <img src={twoFAData.qrCode} alt="2FA QR Code" className="w-48 h-48" />
                </div>
                
                <div className="text-sm text-slate-300">
                  2. Or manually enter this key: 
                  <div className="flex items-center mt-2">
                    <code className="bg-slate-700 px-2 py-1 rounded text-sm flex-1 mr-2">
                      {twoFAData.manualEntryKey}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(twoFAData.manualEntryKey)}
                      className="bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="text-sm text-slate-300">
                  3. Enter the verification code from your app:
                </div>
                <Input
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  maxLength={6}
                  className="bg-slate-700 border-slate-600 text-white"
                />

                <div className="text-sm text-slate-300">
                  4. Save these backup codes safely:
                  <div className="mt-2 bg-slate-700 p-3 rounded text-xs font-mono">
                    {twoFAData.backupCodes.join('  ')}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={downloadBackupCodes}
                    className="mt-2 bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 w-full"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Backup Codes
                  </Button>
                </div>

                <div className="flex space-x-2 pt-4">
                  <Button
                    onClick={() => setShow2FASetup(false)}
                    variant="outline"
                    className="flex-1 bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleEnable2FA}
                    disabled={enable2FAMutation.isPending || !verificationCode.trim()}
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                  >
                    {enable2FAMutation.isPending ? 'Enabling...' : 'Enable 2FA'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 2FA Disable Dialog */}
      <Dialog open={show2FADisable} onOpenChange={setShow2FADisable}>
        <DialogContent className="max-w-md bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Disable Two-Factor Authentication</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-slate-300">
              Enter a verification code from your authenticator app to disable 2FA:
            </div>
            <Input
              placeholder="Enter 6-digit code"
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value)}
              maxLength={6}
              className="bg-slate-700 border-slate-600 text-white"
            />
            <div className="flex space-x-2 pt-4">
              <Button
                onClick={() => setShow2FADisable(false)}
                variant="outline"
                className="flex-1 bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDisable2FA}
                disabled={disable2FAMutation.isPending || !disableCode.trim()}
                className="flex-1 bg-red-600 hover:bg-red-700"
              >
                {disable2FAMutation.isPending ? 'Disabling...' : 'Disable 2FA'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
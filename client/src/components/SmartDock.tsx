import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useEntitlements } from '@/hooks/useEntitlements';
import { 
  CreditCard, 
  Smartphone, 
  DollarSign, 
  Zap,
  Check,
  ExternalLink,
  X,
  Crown
} from 'lucide-react';
import { formatCurrency } from '@/lib/format';

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  color: string;
  available: boolean;
  recommended?: boolean;
  deepLink?: string;
}

interface SmartDockProps {
  amount: number;
  onPaymentMethodSelected: (method: string, amount: number) => void;
  onClose: () => void;
  venmoHandle?: string;
  cashappHandle?: string;
  zelleHandle?: string;
  profileOwnerIsPro?: boolean; // Add explicit Pro status for profile owner
}

export function SmartDock({ 
  amount, 
  onPaymentMethodSelected, 
  onClose,
  venmoHandle,
  cashappHandle,
  zelleHandle,
  profileOwnerIsPro = false // Default to false for stricter validation
}: SmartDockProps) {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Use explicit profile owner Pro status instead of current user's status
  const isPro = profileOwnerIsPro;

  // Detect device capabilities
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);

  // Get payment methods with Pro restrictions enforced
  const getFilteredPaymentMethods = (): PaymentMethod[] => {
    const allMethods = [
      {
        id: 'stripe',
        name: 'Credit Card',
        icon: CreditCard,
        color: 'bg-blue-500',
        available: true,
        recommended: !isMobile
      },
      {
        id: 'venmo',
        name: 'Venmo',
        icon: Smartphone,
        color: 'bg-blue-600',
        available: !!venmoHandle && isMobile,
        recommended: isMobile && !!venmoHandle,
        deepLink: venmoHandle ? `venmo://paycharge?txn=pay&recipients=${encodeURIComponent(venmoHandle.replace('@', ''))}&amount=${amount.toFixed(2)}&note=${encodeURIComponent('Tip for great service')}` : undefined
      },
      {
        id: 'cashapp',
        name: 'Cash App',
        icon: DollarSign,
        color: 'bg-green-500',
        available: !!cashappHandle && isMobile,
        deepLink: cashappHandle ? `https://cash.app/$${encodeURIComponent(cashappHandle.replace('$', ''))}/${amount.toFixed(2)}` : undefined
      },
      {
        id: 'zelle',
        name: 'Zelle',
        icon: Zap,
        color: 'bg-purple-500',
        available: !!zelleHandle,
        deepLink: zelleHandle ? `https://enroll.zellepay.com/qr-codes?data=${encodeURIComponent(`${zelleHandle},${amount.toFixed(2)},USD,Tip`)}` : undefined
      }
    ];

    // Filter available methods
    const availableMethods = allMethods.filter(method => method.available);
    
    // Apply strict Pro restrictions for free users - only allow first 2 payment methods plus Stripe
    if (!isPro) {
      // Always include Stripe as it's universally available
      const stripeMethod = availableMethods.find(m => m.id === 'stripe');
      
      // For free users, create strict priority order and limit to exactly 2 non-Stripe methods
      const priorityOrder = ['venmo', 'cashapp', 'zelle'];
      const availableHandles = [];
      
      // Check handles in priority order and only include if they exist
      if (venmoHandle?.trim()) availableHandles.push('venmo');
      if (cashappHandle?.trim()) availableHandles.push('cashapp'); 
      if (zelleHandle?.trim()) availableHandles.push('zelle');
      
      // Limit to first 2 payment methods for free users
      const allowedHandles = availableHandles.slice(0, 2);
      
      const nonStripeMethodsFiltered = availableMethods
        .filter(m => m.id !== 'stripe' && allowedHandles.includes(m.id));
      
      console.log('Free user payment restriction:', {
        availableHandles,
        allowedHandles,
        finalMethods: nonStripeMethodsFiltered.map(m => m.id)
      });
      
      return [
        ...(stripeMethod ? [stripeMethod] : []),
        ...nonStripeMethodsFiltered
      ];
    }
    
    return availableMethods;
  };

  const paymentMethods = getFilteredPaymentMethods();

  const handleMethodSelect = async (method: PaymentMethod) => {
    setSelectedMethod(method.id);
    setIsProcessing(true);

    if (method.deepLink && isMobile) {
      // Try app deep link first, then fallback to web
      try {
        // Create invisible iframe to try deep link first
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = method.deepLink;
        document.body.appendChild(iframe);
        
        // Set up fallback timing
        setTimeout(() => {
          if (document.visibilityState === 'visible') {
            // App didn't open, redirect to web version
            if (method.id === 'venmo' && method.deepLink.includes('venmo://')) {
              window.location.href = method.deepLink.replace('venmo://paycharge', 'https://venmo.com').replace('&txn=pay&recipients=', '/').replace('&amount=', '?amount=').replace('&note=', '&note=');
            } else if (method.id === 'cashapp' && !method.deepLink.includes('https://')) {
              // CashApp already uses universal links, so this shouldn't happen
              window.location.href = method.deepLink;
            } else {
              // Direct navigation for universal links
              window.location.href = method.deepLink;
            }
          }
          // Clean up iframe
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1000);
        
        // Also try direct navigation for fallback
        setTimeout(() => {
          window.location.href = method.deepLink;
        }, 500);
        
        return; // Exit early since we're handling navigation
      } catch (error) {
        // Fallback to direct navigation
        window.location.href = method.deepLink;
        return;
      }
    }

    // Always proceed with payment selection for non-mobile or non-deep-link methods
    setTimeout(() => {
      onPaymentMethodSelected(method.id, amount);
      setIsProcessing(false);
    }, 100);
  };

  const getMethodDescription = (method: PaymentMethod) => {
    switch (method.id) {
      case 'stripe':
        return 'Secure card payment';
      case 'venmo':
        return `Pay @${venmoHandle}`;
      case 'cashapp':
        return `Pay ${cashappHandle}`;
      case 'zelle':
        return `Send to ${zelleHandle}`;
      default:
        return '';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md"
        >
          <Card className="p-6 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border border-white/20">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Complete Your Tip
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Choose your preferred payment method
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Amount Display */}
            <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-4 mb-6 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                ${formatCurrency(amount)}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Tip amount
              </p>
            </div>

            {/* Payment Methods */}
            <div className="space-y-3">
              {paymentMethods.map((method) => (
                <motion.button
                  key={method.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleMethodSelect(method)}
                  disabled={isProcessing && selectedMethod !== method.id}
                  className={`
                    w-full p-4 rounded-lg border-2 transition-all flex items-center gap-4
                    ${selectedMethod === method.id 
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                    }
                    ${isProcessing && selectedMethod !== method.id ? 'opacity-50' : ''}
                  `}
                >
                  {/* Icon */}
                  <div className={`w-12 h-12 rounded-lg ${method.color} flex items-center justify-center flex-shrink-0`}>
                    {selectedMethod === method.id && isProcessing ? (
                      <div className="w-5 h-5 border-2 border-white/30 rounded-full" />
                    ) : (
                      <method.icon className="w-6 h-6 text-white" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {method.name}
                      </span>
                      {method.recommended && (
                        <Badge className="text-xs">Recommended</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {getMethodDescription(method)}
                    </p>
                  </div>

                  {/* Status */}
                  <div className="flex-shrink-0">
                    {selectedMethod === method.id ? (
                      isProcessing ? (
                        <div className="text-green-600 dark:text-green-400 text-sm">
                          Processing...
                        </div>
                      ) : (
                        <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                      )
                    ) : (
                      method.deepLink && (
                        <ExternalLink className="w-4 h-4 text-gray-400" />
                      )
                    )}
                  </div>
                </motion.button>
              ))}
            </div>

            {/* Helper Text */}
            {isMobile && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  💡 Mobile apps will open automatically for faster payment
                </p>
              </div>
            )}
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
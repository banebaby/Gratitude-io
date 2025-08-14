import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CreditCard, Smartphone, Wallet, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentMethodsProps {
  profile: any;
  selectedAmount: number;
  onPaymentSelect: (method: string) => void;
  entitlements?: any;
}

interface PaymentMethod {
  key: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  available: boolean;
  popular?: boolean;
  description: string;
}

export function PaymentMethods({ profile, selectedAmount, onPaymentSelect, entitlements }: PaymentMethodsProps) {
  const paymentMethods: PaymentMethod[] = [
    {
      key: 'venmo',
      name: 'Venmo',
      icon: Smartphone,
      available: !!profile.venmoHandle,
      popular: true,
      description: 'Quick mobile payment'
    },
    {
      key: 'cashapp',
      name: 'Cash App',
      icon: Wallet,
      available: !!profile.cashappHandle,
      popular: true,
      description: 'Instant transfer'
    },
    {
      key: 'zelle',
      name: 'Zelle',
      icon: ExternalLink,
      available: !!profile.zelleInfo,
      description: 'Bank transfer'
    },
    {
      key: 'paypal',
      name: 'PayPal',
      icon: CreditCard,
      available: !!profile.paypalEmail,
      description: 'Secure online payment'
    }
  ];

  // Filter to only show available payment methods
  const availableMethods = paymentMethods.filter(method => method.available);
  
  // Sort by popularity
  const sortedMethods = availableMethods.sort((a, b) => {
    if (a.popular && !b.popular) return -1;
    if (!a.popular && b.popular) return 1;
    return 0;
  });

  if (sortedMethods.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-8 shadow-xl text-center"
      >
        <div className="text-slate-400 mb-4">
          <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <h3 className="text-lg font-semibold text-slate-300 mb-2">Payment Methods Coming Soon</h3>
          <p className="text-sm">This service provider is still setting up their payment options.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-slate-800/60 backdrop-blur-lg border border-slate-700/50 rounded-2xl p-6 shadow-xl"
    >
      <div className="text-center mb-6">
        <h3 className="text-xl font-bold text-white mb-2">Choose Payment Method</h3>
        <p className="text-slate-400 text-sm">Select how you'd like to send ${selectedAmount.toFixed(2)}</p>
      </div>

      <div className="grid gap-3">
        {sortedMethods.map((method, index) => (
          <motion.div
            key={method.key}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
          >
            <Button
              onClick={() => onPaymentSelect(method.key)}
              className={cn(
                "w-full h-16 justify-start gap-4 text-left transition-all duration-300 group relative overflow-hidden",
                "bg-slate-700/80 hover:bg-emerald-600/90 border border-slate-600 hover:border-emerald-500",
                method.popular && "border-emerald-500/50 bg-slate-700/90"
              )}
              variant="ghost"
            >
              {/* Background gradient effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              <div className="relative flex items-center gap-4 w-full">
                <div className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-300",
                  "bg-slate-600 group-hover:bg-emerald-500/20",
                  method.popular && "bg-emerald-500/20"
                )}>
                  <method.icon className={cn(
                    "w-5 h-5 transition-colors duration-300",
                    "text-slate-400 group-hover:text-emerald-300",
                    method.popular && "text-emerald-400"
                  )} />
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white group-hover:text-emerald-100">
                      {method.name}
                    </span>
                    {method.popular && (
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-xs font-medium rounded-full">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-400 group-hover:text-slate-300">
                    {method.description}
                  </p>
                </div>

                <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors duration-300" />
              </div>
            </Button>
          </motion.div>
        ))}
      </div>

      {/* Note about payment security */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-6 p-3 bg-slate-700/30 border border-slate-600/30 rounded-lg"
      >
        <p className="text-xs text-slate-400 text-center">
          🔒 Payments are processed securely through the selected service
        </p>
      </motion.div>
    </motion.div>
  );
}
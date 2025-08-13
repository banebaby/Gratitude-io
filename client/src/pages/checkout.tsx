import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  CreditCard, 
  Shield, 
  Check, 
  ArrowLeft,
  Sparkles,
  Lock
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import AdSlot from "@/components/monetization/AdSlot";

const checkoutSchema = z.object({
  email: z.string().email("Valid email required"),
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().min(1, "Last name required"),
  cardNumber: z.string().min(16, "Valid card number required"),
  expiryDate: z.string().regex(/^\d{2}\/\d{2}$/, "MM/YY format required"),
  cvv: z.string().min(3, "CVV required"),
  billingZip: z.string().min(5, "ZIP code required")
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

const planDetails = {
  pro_monthly: {
    name: "Pro Monthly",
    price: "$4.99",
    period: "month",
    features: ["Unlimited tip pages", "Custom branding", "Advanced analytics", "Priority support"],
    total: 4.99
  },
  pro_yearly: {
    name: "Pro Yearly",
    price: "$35.00",
    period: "year",
    originalPrice: "$59.88",
    savings: "$24.88",
    features: ["Everything in Pro", "40% savings", "2 months free", "Priority support"],
    total: 35.00
  }
};

export default function Checkout() {
  const [, setLocation] = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [planType, setPlanType] = useState<keyof typeof planDetails>("pro_monthly");
  const { toast } = useToast();

  // Get plan from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const plan = params.get('plan') as keyof typeof planDetails;
    if (plan && planDetails[plan]) {
      setPlanType(plan);
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    mode: "onChange"
  });

  const plan = planDetails[planType];

  const onSubmit = async (data: CheckoutFormData) => {
    setIsProcessing(true);

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Store subscription info
      const subscriptionData = {
        plan: planType,
        email: data.email,
        name: `${data.firstName} ${data.lastName}`,
        startDate: new Date().toISOString(),
        status: 'active'
      };
      localStorage.setItem('gratitude-subscription', JSON.stringify(subscriptionData));

      // Success
      toast({
        title: "Welcome to Gratitude.io Pro!",
        description: "Your subscription is now active. Let's set up your tip page.",
      });

      // Redirect to success page
      setTimeout(() => {
        setLocation('/success');
      }, 1500);

    } catch (error) {
      toast({
        title: "Payment failed",
        description: "Please check your card details and try again.",
        variant: "destructive"
      });
      setIsProcessing(false);
    }
  };

  const formatCardNumber = (value: string) => {
    return value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiryDate = (value: string) => {
    return value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '$1/$2');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50/30 to-emerald-50/20">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-emerald-300/10 to-cyan-300/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-r from-cyan-300/10 to-teal-300/10 rounded-full blur-3xl"></div>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-6xl relative">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Order Summary */}
          <div className="lg:order-2">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="sticky top-8"
            >
              <Card className="p-8 bg-white/80 backdrop-blur-sm border-0 shadow-xl shadow-emerald-500/5">
                <div className="space-y-6">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-lg flex items-center justify-center">
                        <Sparkles size={16} className="text-white" />
                      </div>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">Order Summary</h2>
                    </div>
                    
                    {/* Plan Info */}
                    <div className="bg-gradient-to-br from-emerald-50/80 to-cyan-50/80 border border-emerald-200/50 rounded-xl p-6 backdrop-blur-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                        <Badge className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white border-0 px-3 py-1">
                          <Sparkles size={12} className="mr-1" />
                          Popular
                        </Badge>
                      </div>
                      
                      <div className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent mb-2">
                        {plan.price}
                        <span className="text-lg font-semibold text-slate-600">/{plan.period}</span>
                      </div>
                      
                      {'originalPrice' in plan && plan.originalPrice && (
                        <div className="flex items-center gap-3 mb-4">
                          <span className="text-slate-500 line-through text-lg">{plan.originalPrice}</span>
                          <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-1 rounded-full text-sm">Save {'savings' in plan ? plan.savings : ''}</span>
                        </div>
                      )}
                      
                      <div className="space-y-3">
                        {plan.features.map((feature, index) => (
                          <motion.div 
                            key={index} 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center gap-3"
                          >
                            <div className="w-5 h-5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full flex items-center justify-center">
                              <Check size={12} className="text-white" />
                            </div>
                            <span className="text-slate-700 font-medium">{feature}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    {/* Pricing Breakdown */}
                    <div className="bg-white/60 rounded-xl p-4 border border-slate-200/50">
                      <div className="space-y-3">
                        <div className="flex justify-between text-slate-700">
                          <span>Subtotal</span>
                          <span className="font-semibold">${plan.total.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-700">
                          <span>Tax</span>
                          <span className="font-semibold">$0.00</span>
                        </div>
                        <div className="border-t border-slate-200 pt-3">
                          <div className="flex justify-between text-xl font-bold">
                            <span className="text-slate-900">Total</span>
                            <span className="bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">${plan.total.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Trial Info - IMPROVEMENT 1: Enhanced trial display */}
                    <div className="bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-300/30 rounded-xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Shield size={20} className="text-emerald-600" />
                        <span className="font-bold text-emerald-800">7-Day Free Trial</span>
                      </div>
                      <p className="text-sm text-emerald-700 leading-relaxed">
                        Start your journey risk-free! You won't be charged until <strong>{new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</strong>
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                        <span>Cancel anytime during trial</span>
                      </div>
                    </div>

                    {/* IMPROVEMENT 2: Money-back guarantee */}
                    <div className="bg-gradient-to-r from-cyan-500/10 to-teal-500/10 border border-cyan-300/30 rounded-xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-6 h-6 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center">
                          <Check size={12} className="text-white" />
                        </div>
                        <span className="font-bold text-cyan-800">30-Day Money Back Guarantee</span>
                      </div>
                      <p className="text-sm text-cyan-700">
                        Not satisfied? Get a full refund within 30 days, no questions asked.
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          {/* Checkout Form */}
          <div className="lg:order-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-8"
            >
              {/* Header */}
              <div className="space-y-6">
                <button
                  onClick={() => setLocation('/pricing')}
                  className="flex items-center gap-2 text-slate-600 hover:text-emerald-600 transition-colors group"
                >
                  <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                  Back to pricing
                </button>
                
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 via-cyan-600 to-teal-600 bg-clip-text text-transparent">Complete Your Purchase</h1>
                  <p className="text-slate-600 mt-3 text-lg">
                    Start your 7-day free trial of TipVault Pro. Cancel anytime.
                  </p>
                </div>
              </div>

              {/* Form */}
              <Card className="p-8 bg-white/80 backdrop-blur-sm border-0 shadow-xl shadow-cyan-500/5">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                  {/* Customer Information */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-lg flex items-center justify-center text-white font-bold">1</div>
                      <h3 className="text-xl font-bold text-slate-900">Customer Information</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <Input
                          {...register("email")}
                          type="email"
                          placeholder="Email address"
                          className={`h-12 text-lg ${errors.email ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                        />
                        {errors.email && (
                          <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                            <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                            {errors.email.message}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Input
                            {...register("firstName")}
                            placeholder="First name"
                            className={`h-12 text-lg ${errors.firstName ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                          />
                          {errors.firstName && (
                            <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                              <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                              {errors.firstName.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...register("lastName")}
                            placeholder="Last name"
                            className={`h-12 text-lg ${errors.lastName ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                          />
                          {errors.lastName && (
                            <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                              <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                              {errors.lastName.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Payment Information */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-lg flex items-center justify-center text-white font-bold">2</div>
                      <h3 className="text-xl font-bold text-slate-900">Payment Information</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <div className="relative">
                          <Input
                            {...register("cardNumber")}
                            placeholder="1234 5678 9012 3456"
                            maxLength={19}
                            className={`h-12 text-lg pr-12 ${errors.cardNumber ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                            onChange={(e) => {
                              e.target.value = formatCardNumber(e.target.value);
                            }}
                          />
                          <CreditCard size={24} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                        </div>
                        {errors.cardNumber && (
                          <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                            <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                            {errors.cardNumber.message}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Input
                            {...register("expiryDate")}
                            placeholder="MM/YY"
                            maxLength={5}
                            className={`h-12 text-lg ${errors.expiryDate ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                            onChange={(e) => {
                              e.target.value = formatExpiryDate(e.target.value);
                            }}
                          />
                          {errors.expiryDate && (
                            <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                              <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                              {errors.expiryDate.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...register("cvv")}
                            type="password"
                            placeholder="CVV"
                            maxLength={4}
                            className={`h-12 text-lg ${errors.cvv ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                          />
                          {errors.cvv && (
                            <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                              <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                              {errors.cvv.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <Input
                          {...register("billingZip")}
                          placeholder="Billing ZIP code"
                          className={`h-12 text-lg ${errors.billingZip ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-400"} bg-white/70`}
                        />
                        {errors.billingZip && (
                          <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                            <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center text-red-600 text-xs">!</span>
                            {errors.billingZip.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* IMPROVEMENT 3: Security badges and trust indicators */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-r from-emerald-50/80 to-cyan-50/80 border border-emerald-200/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-emerald-700 mb-2">
                        <Lock size={18} />
                        <span className="font-semibold">256-bit SSL Encryption</span>
                      </div>
                      <p className="text-xs text-emerald-600">
                        Bank-grade security protects your data
                      </p>
                    </div>
                    <div className="bg-gradient-to-r from-cyan-50/80 to-teal-50/80 border border-cyan-200/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-cyan-700 mb-2">
                        <Shield size={18} />
                        <span className="font-semibold">PCI Compliant</span>
                      </div>
                      <p className="text-xs text-cyan-600">
                        Industry standard payment security
                      </p>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      type="submit"
                      disabled={!isValid || isProcessing}
                      className="w-full h-16 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white text-xl font-bold shadow-lg shadow-emerald-500/25 border-0"
                    >
                      {isProcessing ? (
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 border-3 border-white/30 rounded-full" />
                          <span>Processing...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <Shield size={20} />
                          <span>Start 7-Day Free Trial</span>
                        </div>
                      )}
                    </Button>
                  </motion.div>

                  <div className="text-center text-sm text-slate-600 bg-slate-50/50 rounded-lg p-4">
                    <p className="leading-relaxed">
                      By clicking "Start 7-Day Free Trial", you agree to our <span className="text-emerald-600 font-medium">Terms of Service</span> and <span className="text-emerald-600 font-medium">Privacy Policy</span>. 
                      You can cancel anytime before your trial ends.
                    </p>
                  </div>
                </form>


              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
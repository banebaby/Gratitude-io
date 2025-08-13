import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import SpiralLoader from '@/components/SpiralLoader';
import { Loader2, DollarSign, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';
// Temporarily disabled: import { PageTransition, StaggerContainer, StaggerItem } from '@/components/PageTransition';

const signupSchema = z.object({
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .refine((password) => /[A-Z]/.test(password), 'Password must contain at least one uppercase letter')
    .refine((password) => /[a-z]/.test(password), 'Password must contain at least one lowercase letter')
    .refine((password) => /[0-9]/.test(password), 'Password must contain at least one number'),
  firstName: z.string()
    .min(1, 'First name is required')
    .max(50, 'First name too long')
    .refine((name) => /^[a-zA-Z\s]+$/.test(name), 'First name can only contain letters'),
  lastName: z.string()
    .min(1, 'Last name is required')
    .max(50, 'Last name too long')
    .refine((name) => /^[a-zA-Z\s]+$/.test(name), 'Last name can only contain letters'),
});

type SignupForm = z.infer<typeof signupSchema>;

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
    },
  });

  const signupMutation = useMutation({
    mutationFn: async (data: SignupForm) => {
      setIsSubmitting(true);
      console.log('🚀 Submitting signup data:', data);
      
      try {
        const response = await apiRequest('POST', '/api/auth/signup', data);
        const result = await response.json();
        console.log('✅ Signup response:', result);
        return result;
      } catch (error) {
        console.error('❌ Signup request failed:', error);
        throw error;
      } finally {
        setIsSubmitting(false);
      }
    },
    onSuccess: (data) => {
      console.log('🎉 Signup successful:', data);
      
      // Store the authentication token
      if (data.token) {
        localStorage.setItem('gratitude-token', data.token);
        console.log('🔑 Token stored successfully');
      }
      
      toast({
        title: 'Welcome to Gratitude.io!',
        description: 'Your account has been created successfully. Let\'s set up your profile!',
        duration: 3000,
      });
      
      // Update auth state immediately with user data
      queryClient.setQueryData(['/api/auth/user'], data.user);
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      // Immediate redirect to profile setup
      setLocation('/profile-setup');
    },
    onError: (error: any) => {
      console.error('💥 Signup error:', error);
      
      let errorMessage = 'Something went wrong. Please try again.';
      
      // Parse different error types
      if (error.message.includes('409')) {
        errorMessage = 'An account with this email already exists. Please try logging in instead.';
      } else if (error.message.includes('400')) {
        errorMessage = 'Please check your information and try again.';
      } else if (error.message.includes('Network')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      }
      
      toast({
        title: 'Signup failed',
        description: errorMessage,
        variant: 'destructive',
        duration: 5000,
      });
      
      setIsSubmitting(false);
    },
  });

  const onSubmit = async (data: SignupForm) => {
    console.log('📝 Form submitted with data:', data);
    console.log('🔍 Form errors:', form.formState.errors);
    
    // Prevent double submission
    if (isSubmitting || signupMutation.isPending) {
      console.log('⏳ Already submitting, ignoring...');
      return;
    }
    
    // Validate form one more time
    const validation = signupSchema.safeParse(data);
    if (!validation.success) {
      console.log('❌ Validation failed:', validation.error);
      return;
    }
    
    console.log('✅ Validation passed, submitting...');
    signupMutation.mutate(data);
  };

  return (
    <div className="page-container">
      <div className="min-h-screen relative overflow-hidden">
      {/* Floating background elements */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-full blur-xl"
          animate={{
            x: [0, 30, 0],
            y: [0, -20, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute top-3/4 right-1/4 w-24 h-24 bg-gradient-to-r from-orange-500/20 to-amber-500/20 rounded-full blur-xl"
          animate={{
            x: [0, -20, 0],
            y: [0, 15, 0],
            scale: [1, 0.8, 1],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      {/* Back to home button */}
      <div className="absolute top-6 left-6 z-10">
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            variant="ghost"
            onClick={() => window.location.href = '/'}
            className="flex items-center gap-2 text-gray-300 hover:text-emerald-300 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
        </motion.div>
      </div>

      <div className="relative flex items-center justify-center min-h-screen p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <Card className="neo-card border border-white/10 bg-black/20 backdrop-blur-xl">
            <CardHeader className="text-center space-y-6">
              {/* Logo */}
              <motion.div 
                className="flex items-center justify-center gap-2"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <motion.div 
                  className="relative w-11 h-11 flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-400/30"
                  animate={{
                    backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                    borderColor: ["rgba(52, 211, 153, 0.3)", "rgba(20, 184, 166, 0.3)", "rgba(52, 211, 153, 0.3)"]
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  <motion.div
                    animate={{
                      rotate: [0, 360],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ 
                      rotate: { duration: 8, repeat: Infinity, ease: "linear" },
                      scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
                    }}
                  >
                    <DollarSign className="w-6 h-6 text-emerald-300" />
                  </motion.div>
                </motion.div>
                <motion.div 
                  className="text-2xl font-bold bg-gradient-to-r from-emerald-300 to-teal-400 bg-clip-text text-transparent"
                  animate={{
                    backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"]
                  }}
                  transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  style={{ backgroundSize: "200% auto" }}
                >
                  Gratitude<span className="bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">.io</span>
                </motion.div>
              </motion.div>

              <div className="space-y-2">
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-white to-emerald-100 bg-clip-text text-transparent">
                  Create your account
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Join thousands of service workers maximizing their tip potential
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-emerald-100 font-medium">First Name</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="John"
                              className="bg-white/5 border-emerald-500/20 text-white placeholder:text-gray-400 focus:border-emerald-400/50 focus:ring-emerald-400/20 backdrop-blur-sm"
                              disabled={signupMutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-emerald-100 font-medium">Last Name</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Doe"
                              className="bg-white/5 border-emerald-500/20 text-white placeholder:text-gray-400 focus:border-emerald-400/50 focus:ring-emerald-400/20 backdrop-blur-sm"
                              disabled={signupMutation.isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-emerald-100 font-medium">Email</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="email"
                            placeholder="Enter your email"
                            className="bg-white/5 border-emerald-500/20 text-white placeholder:text-gray-400 focus:border-emerald-400/50 focus:ring-emerald-400/20 backdrop-blur-sm"
                            disabled={signupMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-emerald-100 font-medium">Password</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="password"
                            placeholder="Create a strong password"
                            className="bg-white/5 border-emerald-500/20 text-white placeholder:text-gray-400 focus:border-emerald-400/50 focus:ring-emerald-400/20 backdrop-blur-sm"
                            disabled={signupMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      type="submit"
                      className="w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-orange-500 hover:from-emerald-600 hover:via-teal-600 hover:to-orange-600 text-white font-semibold py-3 rounded-xl border-0 shadow-lg"
                      disabled={signupMutation.isPending || isSubmitting}
                    >
                      {signupMutation.isPending || isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border border-white/30 rounded-full mr-2" />
                          Creating account...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Create Account
                        </>
                      )}
                    </Button>
                  </motion.div>
                </form>
              </Form>
              
              <div className="text-center">
                <p className="text-gray-300 text-sm">
                  Already have an account?{' '}
                  <Link href="/login" className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors">
                    Sign in
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
    </div>
  );
}
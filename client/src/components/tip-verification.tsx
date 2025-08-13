import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  DollarSign,
  Calendar,
  User,
  CreditCard
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import { useEntitlements } from "@/hooks/useSubscription";
import { FeatureGate } from "@/components/subscription/SubscriptionManager";

interface Tip {
  id: string;
  amount: string;
  paymentMethod: string;
  customerName?: string;
  note?: string;
  rating?: number;
  reviewText?: string;
  status: string;
  verificationStatus: string;
  createdAt: string;
  processedAt?: string;
  paymentIntentId?: string;
}

interface TipVerificationProps {
  profileId: string;
}

export function TipVerification({ profileId }: TipVerificationProps) {
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [disputeReasons, setDisputeReasons] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const { entitlements } = useEntitlements();

  const fetchTipsForVerification = async () => {
    try {
      setLoading(true);
      const response = await apiRequest('GET', `/api/tips/verification/${profileId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch tips: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Sort tips by creation date (newest first) and filter for verification-eligible tips
      const sortedTips = data
        .filter((tip: Tip) => tip.amount && parseFloat(tip.amount) > 0)
        .sort((a: Tip, b: Tip) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setTips(sortedTips);
    } catch (error) {
      console.error('Error fetching tips for verification:', error);
      toast({
        title: "Error Loading Tips",
        description: error instanceof Error ? error.message : "Failed to load tips for verification",
        variant: "destructive",
      });
      setTips([]); // Clear tips on error
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (tipId: string, verificationStatus: string) => {
    setVerifying(tipId);
    
    try {
      // Enhanced validation
      if (!['verified', 'disputed', 'not_received'].includes(verificationStatus)) {
        throw new Error('Invalid verification status');
      }

      const payload: any = { verificationStatus };
      
      // Add notes if provided
      if (notes[tipId]?.trim()) {
        payload.notes = notes[tipId].trim();
      }
      
      // Add dispute reason if status is disputed
      if (verificationStatus === 'disputed' && disputeReasons[tipId]?.trim()) {
        payload.disputeReason = disputeReasons[tipId].trim();
      }
      
      if (verificationStatus === 'disputed' || verificationStatus === 'not_received') {
        payload.disputeReason = disputeReasons[tipId] || '';
      }

      const response = await apiRequest('POST', `/api/tips/verify/${tipId}`, payload);
      const result = await response.json();

      if (result.success) {
        // Remove tip from pending list
        setTips(prev => prev.filter(tip => tip.id !== tipId));
        
        // Clear form data
        setNotes(prev => ({ ...prev, [tipId]: '' }));
        setDisputeReasons(prev => ({ ...prev, [tipId]: '' }));

        toast({
          title: "Verification Complete",
          description: result.message,
        });
      } else {
        throw new Error(result.error || 'Verification failed');
      }
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setVerifying(null);
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method.toLowerCase()) {
      case 'stripe': return <CreditCard className="h-4 w-4" />;
      case 'venmo': return <DollarSign className="h-4 w-4 text-blue-500" />;
      case 'cashapp': return <DollarSign className="h-4 w-4 text-green-500" />;
      case 'zelle': return <DollarSign className="h-4 w-4 text-purple-500" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'failed': return 'bg-red-500/20 text-red-400 border-red-500/50';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  useEffect(() => {
    if (profileId) {
      fetchTipsForVerification();
    }
  }, [profileId]);

  if (loading) {
    return (
      <Card className="bg-gray-900/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-cyan-400">Tip Verification</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-700 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                  </div>
                  <div className="w-20 h-8 bg-gray-700 rounded"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center mt-4">
            <div className="w-6 h-6 border-2 border-cyan-500/30 rounded-full" />
            <span className="ml-2 text-gray-400">Loading verification data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (tips.length === 0) {
    return (
      <Card className="bg-gray-900/50 border-gray-700">
        <CardContent className="p-6 text-center">
          <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
          <h3 className="text-lg font-light text-white mb-2">All caught up!</h3>
          <p className="text-gray-400">No tips pending verification at the moment.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <FeatureGate feature="tipVerification">
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="h-5 w-5 text-cyan-400" />
          <h2 className="text-xl font-light text-white">Tip Verification</h2>
          <Badge variant="secondary" className="bg-cyan-500/20 text-cyan-400">
            {tips.length} pending
          </Badge>
        </div>

      <AnimatePresence>
        {tips.map((tip, index) => (
          <motion.div
            key={tip.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="bg-gray-900/50 border-gray-700 hover:border-gray-600 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-light text-white flex items-center gap-2">
                    {getPaymentMethodIcon(tip.paymentMethod)}
                    ${tip.amount} via {tip.paymentMethod}
                  </CardTitle>
                  <Badge className={getStatusColor(tip.status)}>
                    {tip.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(tip.createdAt).toLocaleDateString()}
                  </div>
                  {tip.customerName && (
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {tip.customerName}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {tip.note && (
                  <div className="p-3 bg-gray-800/50 rounded-lg">
                    <p className="text-sm text-gray-300">{tip.note}</p>
                  </div>
                )}

                {tip.rating && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400">Rating:</span>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <span
                          key={i}
                          className={`text-sm ${i < tip.rating! ? 'text-yellow-400' : 'text-gray-600'}`}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-white font-light mb-3">Did you receive this tip?</p>
                  </div>

                  {/* Verification Notes */}
                  <Textarea
                    placeholder="Add notes about this tip (optional)"
                    value={notes[tip.id] || ''}
                    onChange={(e) => setNotes(prev => ({ ...prev, [tip.id]: e.target.value }))}
                    className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-400"
                    rows={2}
                  />

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleVerification(tip.id, 'verified')}
                      disabled={verifying === tip.id}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Yes, Received
                    </Button>
                    <Button
                      onClick={() => handleVerification(tip.id, 'not_received')}
                      disabled={verifying === tip.id}
                      variant="outline"
                      className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Not Received
                    </Button>
                    <Button
                      onClick={() => handleVerification(tip.id, 'disputed')}
                      disabled={verifying === tip.id}
                      variant="outline"
                      className="flex-1 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Dispute
                    </Button>
                  </div>

                  {verifying === tip.id && (
                    <div className="flex items-center justify-center py-2">
                      <div className="w-4 h-4 border-2 border-cyan-500/30 rounded-full mr-2" />
                      <span className="text-gray-400 text-sm">Processing...</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
      </div>
    </FeatureGate>
  );
}
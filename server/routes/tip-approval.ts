import type { Express } from "express";
import { DatabaseStorage } from "../database-storage";

const storage = new DatabaseStorage();

export function registerTipApprovalRoutes(app: Express) {
  // Get tips pending approval for profile
  app.get('/api/tips/approval/:profileHandle', async (req, res) => {
    try {
      const { profileHandle } = req.params;
      console.log('Getting approval tips for handle:', profileHandle);
      
      // Get profile by handle
      const profile = await storage.getProfileByHandle(profileHandle);
      console.log('Profile found:', profile ? profile.id : 'not found');
      
      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      // Get pending approval tips - only REAL tips based on actual payments
      const tips = await storage.getTipsByProfile(profile.id);
      const pendingTips = tips.filter(tip => 
        tip.verificationStatus === 'pending' && tip.status === 'completed'
      );

      res.json(pendingTips);
    } catch (error) {
      console.error('Approval tips fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch approval tips' });
    }
  });

  // Get approval statistics for profile
  app.get('/api/tips/approval/stats/:profileHandle', async (req, res) => {
    try {
      const { profileHandle } = req.params;
      
      // Get profile by handle
      const profile = await storage.getProfileByHandle(profileHandle);
      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      // Get real approval statistics
      const tips = await storage.getTipsByProfile(profile.id);
      
      // Calculate all the stats correctly based on verification status
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const approvedTips = tips.filter(t => t.verificationStatus === 'approved' && t.status === 'approved');
      const monthlyTips = approvedTips.filter(t => {
        const tipDate = t.createdAt ? new Date(t.createdAt) : null;
        return tipDate && tipDate >= startOfMonth;
      });
      
      const stats = {
        totalPendingReview: tips.filter(t => t.verificationStatus === 'pending' && t.status === 'completed').length,
        totalApproved: approvedTips.length,
        totalRejected: tips.filter(t => t.verificationStatus === 'rejected').length,
        processedTips: approvedTips.length, // This is what shows as "Tips Processed"
        totalTips: tips.length,
        pendingAmount: tips
          .filter(t => t.verificationStatus === 'pending' && t.status === 'completed')
          .reduce((sum, t) => sum + parseFloat(t.amount), 0),
        approvedAmount: approvedTips
          .reduce((sum, t) => sum + parseFloat(t.amount), 0),
        monthlyRevenue: monthlyTips
          .reduce((sum, t) => sum + parseFloat(t.amount), 0),
        processingEfficiency: approvedTips.length > 0 ? 
          Math.round((approvedTips.length / (approvedTips.length + tips.filter(t => t.verificationStatus === 'rejected').length)) * 100 * 10) / 10 : 100,
        paymentMethodBreakdown: Object.entries(
          approvedTips.reduce((acc, tip) => {
            const method = tip.paymentMethod;
            if (!acc[method]) acc[method] = { count: 0, amount: 0 };
            acc[method].count++;
            acc[method].amount += parseFloat(tip.amount);
            return acc;
          }, {} as Record<string, { count: number; amount: number }>)
        ).map(([method, data]) => ({ method, ...data }))
      };

      res.json(stats);
    } catch (error) {
      console.error('Approval stats fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch approval stats' });
    }
  });

  // Approve tip - only for actual received tips
  app.post('/api/tips/:tipId/approve', async (req, res) => {
    try {
      const { tipId } = req.params;
      const { verificationNotes } = req.body;
      
      // Get tip to verify it exists and is valid
      const tip = await storage.getTip(tipId);
      if (!tip) {
        return res.status(404).json({ error: 'Tip not found' });
      }

      // Only allow approval of tips that are completed but pending verification
      if (tip.status !== 'completed' || tip.verificationStatus !== 'pending') {
        return res.status(400).json({ error: 'Tip cannot be approved in current status' });
      }

      // Update tip verification status to approved
      await storage.updateTipVerification(
        tipId, 
        'approved', 
        verificationNotes || 'Approved by user',
        undefined, // no dispute reason
        'manual_approval'
      );

      // Update tip status to approved and set approved timestamp
      await storage.updateTip(tipId, {
        status: 'approved',
        approvedAt: new Date(),
      });

      res.json({ success: true, message: 'Tip approved successfully' });
    } catch (error) {
      console.error('Tip approval error:', error);
      res.status(500).json({ error: 'Failed to approve tip' });
    }
  });

  // Reject tip - only for tips that haven't been processed
  app.post('/api/tips/:tipId/reject', async (req, res) => {
    try {
      const { tipId } = req.params;
      const { rejectionReason } = req.body;
      
      // Get tip to verify it exists
      const tip = await storage.getTip(tipId);
      if (!tip) {
        return res.status(404).json({ error: 'Tip not found' });
      }

      // Only allow rejection of completed tips pending verification
      if (tip.status !== 'completed' || tip.verificationStatus !== 'pending') {
        return res.status(400).json({ error: 'Tip cannot be rejected in current status' });
      }

      // Update tip verification with rejection
      await storage.updateTipVerification(
        tipId, 
        'rejected', 
        rejectionReason || 'Rejected by user',
        rejectionReason || 'User rejected tip',
        'manual_rejection'
      );

      // Update tip status to rejected
      await storage.updateTip(tipId, {
        status: 'rejected',
        rejectedAt: new Date(),
      });

      res.json({ success: true, message: 'Tip rejected successfully' });
    } catch (error) {
      console.error('Tip rejection error:', error);
      res.status(500).json({ error: 'Failed to reject tip' });
    }
  });

  // Delete tip - permanent removal (use with caution)
  app.delete('/api/tips/:tipId', async (req, res) => {
    try {
      const { tipId } = req.params;
      
      // Get tip to verify it exists
      const tip = await storage.getTip(tipId);
      if (!tip) {
        return res.status(404).json({ error: 'Tip not found' });
      }

      // Delete tip permanently
      await storage.deleteActualTip(tipId);

      res.json({ success: true, message: 'Tip deleted successfully' });
    } catch (error) {
      console.error('Tip deletion error:', error);
      res.status(500).json({ error: 'Failed to delete tip' });
    }
  });

  // Bulk approve tips
  app.post('/api/tips/bulk-approve', async (req, res) => {
    try {
      const { tipIds, verificationNotes } = req.body;
      
      if (!Array.isArray(tipIds) || tipIds.length === 0) {
        return res.status(400).json({ error: 'Tip IDs array required' });
      }

      const results = [];
      for (const tipId of tipIds) {
        try {
          const tip = await storage.getTip(tipId);
          if (tip && (tip.status === 'pending' || tip.status === 'under_review')) {
            await storage.updateTipVerification(
              tipId, 
              'verified', 
              verificationNotes || 'Bulk approved by user',
              undefined,
              'bulk_approval'
            );
            
            await storage.updateTip(tipId, {
              status: 'approved',
              approvedAt: new Date(),
            });
            
            results.push({ tipId, success: true });
          } else {
            results.push({ tipId, success: false, error: 'Tip not found or invalid status' });
          }
        } catch (error) {
          results.push({ tipId, success: false, error: 'Processing failed' });
        }
      }

      res.json({ 
        success: true, 
        message: `Processed ${tipIds.length} tips`,
        results 
      });
    } catch (error) {
      console.error('Bulk approval error:', error);
      res.status(500).json({ error: 'Failed to bulk approve tips' });
    }
  });
}
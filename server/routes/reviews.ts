import { Router } from "express";
import { storage } from "../database-storage";

const router = Router();

router.get("/stats/:profileId", async (req, res) => {
  try {
    const { profileId } = req.params;
    
    const reviewStats = await storage.getReviewStats(profileId);
    
    res.json(reviewStats);
  } catch (error) {
    console.error("Review stats error:", error);
    res.status(500).json({ error: "Failed to fetch review stats" });
  }
});

export default router;
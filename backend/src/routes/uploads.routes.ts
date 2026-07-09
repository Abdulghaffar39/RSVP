import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { createPresignedUpload } from "../lib/s3";

export const uploadsRouter = Router();

uploadsRouter.post("/presign", requireAuth, async (req, res) => {
  const contentType = String(req.body?.contentType || "");
  try {
    const result = await createPresignedUpload(contentType);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to create upload URL" });
  }
});

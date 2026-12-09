import { Router } from "express";
import { requireOrgAuth } from "../middleware/auth";
import { uploadSingleImage } from "../middleware/upload";

const router = Router();

router.use(requireOrgAuth);

// Generic authenticated image upload for Landing Page Builder (banners, speakers, sponsors)
router.post("/image", uploadSingleImage("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Please select an image file to upload." });
  }
  return res.status(201).json({
    url: `/uploads/${req.file.filename}`,
  });
});

export default router;

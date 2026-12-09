import { Router } from "express";
import type { Response } from "express";

import {
  registerMobile,
  loginMobile,
} from "../controllers/mobileAuthController.js";
import {
  getMobileProfileController,
  updateMobileProfileController,
  updateMobileProfilePhotoController,
} from "../controllers/mobileProfileController.js";
import { requireMobileAuth } from "../middleware/mobileAuthMiddleware.js";
import type { AuthenticatedMobileRequest } from "../middleware/mobileAuthMiddleware.js";

const router = Router();

router.post("/register", registerMobile);
router.post("/login", loginMobile);

router.get(
  "/me",
  requireMobileAuth,
  (req: AuthenticatedMobileRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Token valid.",
      data: {
        id: req.mobileUser?.id,
        role: req.mobileUser?.role,
      },
    });
  }
);

router.get("/profile", requireMobileAuth, getMobileProfileController);
router.put("/profile", requireMobileAuth, updateMobileProfileController);
router.post("/profile/photo", requireMobileAuth, updateMobileProfilePhotoController);

export default router;

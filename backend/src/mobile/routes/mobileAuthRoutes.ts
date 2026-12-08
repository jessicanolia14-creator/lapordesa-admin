
import { Router } from "express";
import type { Response } from "express";

import {
  registerMobile,
  loginMobile,
} from "../controllers/mobileAuthController.js";

import {
  updateMobileProfileController,
} from "../controllers/mobileProfileController.js";

import {
  requireMobileAuth,
} from "../middleware/mobileAuthMiddleware.js";

import type {
  AuthenticatedMobileRequest,
} from "../middleware/mobileAuthMiddleware.js";

const router = Router();

// Registrasi warga
router.post("/register", registerMobile);

// Login warga
router.post("/login", loginMobile);

// Mengecek token JWT pengguna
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

// Memperbarui profil warga yang sedang login
router.put(
  "/profile",
  requireMobileAuth,
  updateMobileProfileController
);

export default router;

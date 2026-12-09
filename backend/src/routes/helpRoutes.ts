import { Router } from "express";
import {
  createAdminHelpFaq,
  deactivateAdminHelpFaq,
  getAdminHelpContacts,
  getAdminHelpFaq,
  updateAdminHelpContacts,
  updateAdminHelpFaq,
} from "../controllers/helpController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth, requireAdmin);
router.get("/faq", getAdminHelpFaq);
router.post("/faq", createAdminHelpFaq);
router.put("/faq/:id", updateAdminHelpFaq);
router.delete("/faq/:id", deactivateAdminHelpFaq);
router.get("/kontak", getAdminHelpContacts);
router.put("/kontak", updateAdminHelpContacts);

export default router;

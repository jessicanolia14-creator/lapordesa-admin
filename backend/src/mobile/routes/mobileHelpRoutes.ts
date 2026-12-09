import { Router } from "express";
import { getMobileHelp } from "../controllers/mobileHelpController.js";

const router = Router();
router.get("/bantuan", getMobileHelp);

export default router;

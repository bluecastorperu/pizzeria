import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

import { validateCredentials } from "../middlewares/validation.middleware.js";
const router = Router();

router.post("/login", validateCredentials, authController.login);
router.post("/register", validateCredentials, authController.register);
router.get("/me", authMiddleware, authController.me);
router.put("/password", authMiddleware, authController.changePassword);

export default router;

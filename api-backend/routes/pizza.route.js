import { Router } from "express";
import { pizzaController } from "../controllers/pizza.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { validarImagenPizza } from "../middlewares/pizza-image.middleware.js";

const router = Router();

router.get("/", pizzaController.readPizzas);
router.get("/admin", authMiddleware, requireRole("admin"), pizzaController.readAdminPizzas);
router.get("/:id/imagen", pizzaController.readImagen);
router.get("/:id", pizzaController.readPizza);
router.post("/", authMiddleware, requireRole("admin"), validarImagenPizza, pizzaController.guardarPizza);
router.put("/:id", authMiddleware, requireRole("admin"), validarImagenPizza, pizzaController.guardarPizza);
router.patch("/:id/activar", authMiddleware, requireRole("admin"), pizzaController.activarPizza);
router.patch("/:id/desactivar", authMiddleware, requireRole("admin"), pizzaController.desactivarPizza);

export default router;

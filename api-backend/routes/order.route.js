import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { orderModel } from "../models/order.model.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    return res.json(await orderModel.listarPedidos(req.user.id));
  } catch (error) {
    console.error("Error al consultar pedidos:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) return res.status(400).json({ error: "Identificador inválido" });
  try {
    const order = await orderModel.obtenerPedido(req.user.id, id);
    if (!order) return res.status(404).json({ error: "Pedido no encontrado" });
    return res.json(order);
  } catch (error) {
    console.error("Error al consultar pedido:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;

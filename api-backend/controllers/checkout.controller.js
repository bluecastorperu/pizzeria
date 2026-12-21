import { orderModel, PedidoInvalido } from "../models/order.model.js";

const create = async (req, res) => {
  const cart = req.body?.cart;
  if (!Array.isArray(cart) || cart.length === 0 || cart.length > 100 ||
      cart.some(item => !item || typeof item.id !== "string" || !item.id ||
        item.id.length > 20 || !Number.isInteger(item.count) || item.count < 1 ||
        item.count > 100 || !Number.isInteger(item.precio) || item.precio < 1 ||
        item.precio > 2147483647) ||
      new Set(cart.map(item => item.id)).size !== cart.length) {
    return res.status(400).json({ error: "Carrito inválido" });
  }
  try {
    const order = await orderModel.crearPedido(req.user.id, cart);
    return res.status(201).json({ message: "Pedido confirmado", order });
  } catch (error) {
    if (error instanceof PedidoInvalido) return res.status(409).json({ error: error.message });
    console.error("Error al confirmar el pedido:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};

export const checkoutController = { create };

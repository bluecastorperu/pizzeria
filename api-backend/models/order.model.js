import { pool } from "../db/connection.js";

class PedidoInvalido extends Error {
  constructor(message) {
    super(message);
    this.name = "PedidoInvalido";
  }
}

const crearPedido = async (userId, cart) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ids = cart.map(item => item.id);
    const { rows } = await client.query(
      'SELECT id, name, price, available FROM pizzas WHERE id = ANY($1::varchar[]) ORDER BY id FOR SHARE',
      [ids]
    );
    const pizzas = new Map(rows.map(pizza => [pizza.id, pizza]));
    let total = 0;
    for (const item of cart) {
      const pizza = pizzas.get(item.id);
      if (!pizza || !pizza.available) throw new PedidoInvalido("Hay pizzas que ya no están disponibles");
      if (item.precio !== pizza.price) throw new PedidoInvalido("El precio de una pizza cambió; elimínala del carrito y agrégala nuevamente");
      total += pizza.price * item.count;
      if (!Number.isSafeInteger(total) || total > 2147483647) throw new PedidoInvalido("El total del pedido supera el límite permitido");
    }

    const { rows: orders } = await client.query(
      "INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING id, total, status, created_at",
      [userId, total]
    );
    for (const item of cart) {
      await client.query(
        "INSERT INTO order_details (order_id, pizza_id, quantity, unit_price) VALUES ($1, $2, $3, $4)",
        [orders[0].id, item.id, item.count, pizzas.get(item.id).price]
      );
    }
    await client.query("COMMIT");
    return orders[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const listarPedidos = async (userId) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at,
            COALESCE(SUM(d.quantity), 0)::int AS quantity,
            COALESCE(
              json_agg(json_build_object(
                'pizza_id', d.pizza_id, 'name', p.name,
                'quantity', d.quantity, 'unit_price', d.unit_price
              ) ORDER BY d.id) FILTER (WHERE d.id IS NOT NULL),
              '[]'::json
            ) AS items
     FROM orders o
     LEFT JOIN order_details d ON d.order_id = o.id
     LEFT JOIN pizzas p ON p.id = d.pizza_id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC`,
    [userId]
  );
  return rows;
};

const obtenerPedido = async (userId, id) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.total, o.status, o.created_at,
            json_agg(json_build_object(
              'pizza_id', d.pizza_id, 'name', p.name,
              'quantity', d.quantity, 'unit_price', d.unit_price
            ) ORDER BY d.id) AS items
     FROM orders o
     JOIN order_details d ON d.order_id = o.id
     JOIN pizzas p ON p.id = d.pizza_id
     WHERE o.id = $1 AND o.user_id = $2
     GROUP BY o.id`,
    [id, userId]
  );
  return rows[0] || null;
};

export { PedidoInvalido };
export const orderModel = { crearPedido, listarPedidos, obtenerPedido };

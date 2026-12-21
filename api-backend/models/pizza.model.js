import { nanoid } from "nanoid";
import { pool } from "../db/connection.js";

const catalogo = `
  SELECT p.id, p.name, p."desc", p.img, p.price, p.available,
         COALESCE(
           array_agg(i.name ORDER BY i.name) FILTER (WHERE i.id IS NOT NULL),
           ARRAY[]::varchar[]
         ) AS ingredients
  FROM pizzas p
  LEFT JOIN pizza_ingredients pi ON pi.pizza_id = p.id
  LEFT JOIN ingredients i ON i.id = pi.ingredient_id
`;

const getPizzas = async (includeUnavailable = false) => {
  const { rows } = await pool.query(
    `${catalogo} WHERE ($1::boolean OR p.available)
     GROUP BY p.id ORDER BY p.id`,
    [includeUnavailable]
  );
  return rows;
};

const getPizza = async (id) => {
  const { rows } = await pool.query(
    `${catalogo} WHERE p.id = $1 AND p.available GROUP BY p.id`,
    [id]
  );
  return rows[0] || null;
};

const guardarIngredientes = async (client, id, ingredients) => {
  for (const name of ingredients) {
    const { rows } = await client.query(
      `INSERT INTO ingredients (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [name]
    );
    await client.query(
      "INSERT INTO pizza_ingredients (pizza_id, ingredient_id) VALUES ($1, $2)",
      [id, rows[0].id]
    );
  }
};

const guardarPizza = async (datos, userId, id = null, imagen = null) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const pizzaId = id || nanoid(12).toLowerCase();
    if (id) {
      const { rowCount } = await client.query(
        `UPDATE pizzas SET name = $2, "desc" = $3, img = $4, price = $5,
         image_data = CASE WHEN $6::bytea IS NOT NULL THEN $6 WHEN img = $4 THEN image_data ELSE NULL END,
         image_type = CASE WHEN $6::bytea IS NOT NULL THEN $7 WHEN img = $4 THEN image_type ELSE NULL END
         WHERE id = $1`,
        [id, datos.name, datos.desc, imagen ? `/api/pizzas/${pizzaId}/imagen` : datos.img, datos.price, imagen?.buffer || null, imagen?.tipo || null]
      );
      if (!rowCount) {
        await client.query("ROLLBACK");
        return null;
      }
      await client.query("DELETE FROM pizza_ingredients WHERE pizza_id = $1", [id]);
    } else {
      await client.query(
        `INSERT INTO pizzas (id, name, "desc", img, price, created_by, image_data, image_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [pizzaId, datos.name, datos.desc, imagen ? `/api/pizzas/${pizzaId}/imagen` : datos.img, datos.price, userId, imagen?.buffer || null, imagen?.tipo || null]
      );
    }
    await guardarIngredientes(client, pizzaId, datos.ingredients);
    await client.query("COMMIT");
    return pizzaId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const cambiarDisponibilidad = async (id, available) => {
  const { rows } = await pool.query(
    "UPDATE pizzas SET available = $2 WHERE id = $1 RETURNING id",
    [id, available]
  );
  return rows[0] || null;
};

const obtenerImagen = async (id) => {
  const { rows } = await pool.query(
    "SELECT image_data, image_type FROM pizzas WHERE id = $1 AND image_data IS NOT NULL",
    [id]
  );
  return rows[0] || null;
};

export const pizzaModel = { getPizzas, getPizza, guardarPizza, cambiarDisponibilidad, obtenerImagen };

import { Router } from "express";
import { pool } from "../db/connection.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

const manejarError = (res, error) => {
    console.error("Error en favoritos:", error.code || error.name);
    return res.status(500).json({ error: "No se pudieron procesar los favoritos" });
};

router.get("/", async (req, res) => {
    try {
        const { rows } = await pool.query(
            "SELECT pizza_id FROM favorites WHERE user_id = $1 ORDER BY pizza_id",
            [req.user.id]
        );
        return res.json(rows.map(row => row.pizza_id));
    } catch (error) {
        return manejarError(res, error);
    }
});

router.put("/:id", async (req, res) => {
    const { id } = req.params;
    if (!id || id.length > 20) return res.status(400).json({ error: "Identificador de pizza inválido" });
    try {
        const { rows } = await pool.query(
            `WITH disponible AS (SELECT id FROM pizzas WHERE id = $2 AND available),
             insertado AS (
               INSERT INTO favorites (user_id, pizza_id)
               SELECT $1, id FROM disponible
               ON CONFLICT (user_id, pizza_id) DO NOTHING
             )
             SELECT id AS pizza_id FROM disponible`,
            [req.user.id, id]
        );
        if (!rows.length) return res.status(404).json({ error: "Pizza no disponible" });
        return res.json({ pizza_id: rows[0].pizza_id });
    } catch (error) {
        return manejarError(res, error);
    }
});

router.delete("/:id", async (req, res) => {
    const { id } = req.params;
    if (!id || id.length > 20) return res.status(400).json({ error: "Identificador de pizza inválido" });
    try {
        await pool.query("DELETE FROM favorites WHERE user_id = $1 AND pizza_id = $2", [req.user.id, id]);
        return res.status(204).end();
    } catch (error) {
        return manejarError(res, error);
    }
});

export default router;

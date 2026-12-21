import { Router } from "express";
import { pool } from "../db/connection.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, name FROM ingredients ORDER BY name");
    return res.json(rows);
  } catch (error) {
    console.error("Error al consultar ingredientes:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.post("/", authMiddleware, requireRole("admin"), async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().toLowerCase() : "";
  if (!name || name.length > 100) return res.status(400).json({ error: "Nombre de ingrediente inválido" });
  try {
    const { rows } = await pool.query("INSERT INTO ingredients (name) VALUES ($1) RETURNING id, name", [name]);
    return res.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "El ingrediente ya existe" });
    console.error("Error al crear ingrediente:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.delete("/:id", authMiddleware, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) return res.status(400).json({ error: "Identificador inválido" });
  try {
    const { rowCount } = await pool.query("DELETE FROM ingredients WHERE id = $1", [id]);
    if (!rowCount) return res.status(404).json({ error: "Ingrediente no encontrado" });
    return res.json({ message: "Ingrediente eliminado" });
  } catch (error) {
    if (error.code === "23503") return res.status(409).json({ error: "El ingrediente está asociado a una pizza" });
    console.error("Error al eliminar ingrediente:", error.code || error.name);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;

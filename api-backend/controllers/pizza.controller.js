import { pizzaModel } from "../models/pizza.model.js";

const manejarError = (res, error) => {
  console.error("Error en el catálogo:", error.code || error.name);
  return res.status(500).json({ error: "Error interno del servidor" });
};

const validarPizza = (body) => {
  if (!body || typeof body !== "object") return null;
  const { name, desc, img, price, ingredients } = body;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      typeof desc !== "string" || !desc.trim() ||
      typeof img !== "string" || !img.trim() ||
      !Number.isInteger(price) || price <= 0 || price > 2147483647 ||
      !Array.isArray(ingredients) || ingredients.length === 0 ||
      ingredients.some(i => typeof i !== "string" || !i.trim() || i.trim().length > 100)) {
    return null;
  }
  const nombres = ingredients.map(i => i.trim().toLowerCase());
  if (new Set(nombres).size !== nombres.length) return null;
  return { name: name.trim(), desc: desc.trim(), img: img.trim(), price, ingredients: nombres };
};

const readPizzas = async (_req, res) => {
  try {
    return res.json(await pizzaModel.getPizzas());
  } catch (error) {
    return manejarError(res, error);
  }
};

const readAdminPizzas = async (_req, res) => {
  try {
    return res.json(await pizzaModel.getPizzas(true));
  } catch (error) {
    return manejarError(res, error);
  }
};

const readPizza = async (req, res) => {
  try {
    const pizza = await pizzaModel.getPizza(req.params.id.toLowerCase());
    if (!pizza) return res.status(404).json({ message: "Pizza not found" });
    return res.json(pizza);
  } catch (error) {
    return manejarError(res, error);
  }
};

const guardarPizza = async (req, res) => {
  let cuerpo = req.body;
  if (req.is("multipart/form-data")) {
    try {
      cuerpo = { ...req.body, price: Number(req.body.price), ingredients: JSON.parse(req.body.ingredients) };
    } catch {
      return res.status(400).json({ error: "Datos de pizza inválidos" });
    }
  }
  const datos = validarPizza(req.file ? { ...cuerpo, img: "imagen-subida" } : cuerpo);
  if (!datos) return res.status(400).json({ error: "Datos de pizza inválidos" });
  try {
    const id = await pizzaModel.guardarPizza(datos, req.user.id, req.params.id, req.file && { buffer: req.file.buffer, tipo: req.file.mimetype });
    if (!id) return res.status(404).json({ error: "Pizza no encontrada" });
    return res.status(req.params.id ? 200 : 201).json({ id });
  } catch (error) {
    return manejarError(res, error);
  }
};

const readImagen = async (req, res) => {
  try {
    const imagen = await pizzaModel.obtenerImagen(req.params.id);
    if (!imagen) return res.status(404).json({ error: "Imagen no encontrada" });
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "no-store");
    return res.type(imagen.image_type).send(imagen.image_data);
  } catch (error) {
    return manejarError(res, error);
  }
};

const cambiarDisponibilidad = (available) => async (req, res) => {
  try {
    const pizza = await pizzaModel.cambiarDisponibilidad(req.params.id, available);
    if (!pizza) return res.status(404).json({ error: "Pizza no encontrada" });
    return res.json({ message: available ? "Pizza activada" : "Pizza desactivada" });
  } catch (error) {
    return manejarError(res, error);
  }
};

export const pizzaController = {
  readPizzas, readAdminPizzas, readPizza, readImagen, guardarPizza,
  activarPizza: cambiarDisponibilidad(true),
  desactivarPizza: cambiarDisponibilidad(false)
};

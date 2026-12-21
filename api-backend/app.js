import cors from "cors";
import "dotenv/config";
import express from "express";

import authRoute from "./routes/auth.route.js";
import checkoutRoute from "./routes/checkout.route.js";
import pizzaRoute from "./routes/pizza.route.js";
import ingredientRoute from "./routes/ingredient.route.js";
import orderRoute from "./routes/order.route.js";
import favoriteRoute from "./routes/favorite.route.js";

import { pool } from "./db/connection.js";


const app = express();


//middlewares
app.use("/img", express.static("src/img"));

app.use(express.json());


//CORS
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));




// Rutas
   
app.get("/api/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");

        return res.status(200).json({
            status: "ok",
            message: "API Mamma Mia operativa",
            database: "connected"
        });

    } catch (error) {

        console.error(
            "Error de conexion:",
            error.message
        );
 return res.status(503).json({
            status: "error",
            error: "Base de datos no disponible"
        });
    }
});

app.use("/api/auth", authRoute);
app.use("/api/pizzas", pizzaRoute);
app.use("/api/checkouts", checkoutRoute);
app.use("/api/ingredients", ingredientRoute);
app.use("/api/orders", orderRoute);
app.use("/api/favorites", favoriteRoute);
app.use((_req, res) => {
    res.status(404).json({
        error: "Not Found"
    });
});



export default app;
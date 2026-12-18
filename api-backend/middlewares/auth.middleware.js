import { authModel } from "../models/auth.model.js";
import { verificarToken } from "../utils/jwt.js";

export const authMiddleware = async (req, res, next) => {

    const authorization = req.headers.authorization || "";

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            error: "Token de autenticación requerido"
        });
    }

    let payload;


    // Verificar token

    try {

        payload = verificarToken(match[1]);

        if (
            !Number.isInteger(payload.id) ||
            payload.id <= 0
        ) {
            return res.status(401).json({
                error: "Token inválido"
            });
        }

    } catch {

        return res.status(401).json({
            error: "Token inválido o expirado"
        });
    }

    // Verificar usuario en PostgreSQL
    try {

        const usuario =
            await authModel.getUserById(payload.id);

        if (!usuario) {
            return res.status(404).json({
                error: "Usuario no encontrado"
            });
        }

        if (!usuario.active) {
            return res.status(403).json({
                error: "La cuenta se encuentra desactivada"
            });
        }

        req.user = usuario;

        next();

    } catch (error) {

        console.error(
            "Error de autenticacion:",
            error.code || error.name
        );

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
};

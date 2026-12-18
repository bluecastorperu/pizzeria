import {isValidEmail} from "../utils/validators/email.validate.js";

export const validateCredentials = (req, res, next) => {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({
            error: "El correo y la contraseña son obligatorios"
        });
    }

    const correo = email.trim().toLowerCase();

    if (correo.length > 255 || !isValidEmail(correo)) {
        return res.status(400).json({
            error: "El correo electrónico no es válido"
        });
    }

    if (password.length < 8 || !password.trim()) {
        return res.status(400).json({
            error: "La contraseña debe tener al menos 8 caracteres"
        });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            error: "La contraseña supera la longitud permitida"
        });
    }
    
    req.credentials = { email: correo, password };
    next();
};

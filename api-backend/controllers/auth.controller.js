import bcrypt from "bcryptjs";
import { authModel } from "../models/auth.model.js";
import { isValidEmail } from "../utils/validators/email.validate.js";
import { generarToken } from "../utils/jwt.js";

const SALT_ROUNDS = 12;

const validarCredenciales = (body) => {

    const { email, password } = body || {};

    if (
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        return "El correo y la contraseña son obligatorios";
    }

    const correo = email.trim().toLowerCase();

    if (
        correo.length > 255 ||
        !isValidEmail(correo)
    ) {
        return "El correo electrónico no es válido";
    }

    if (
        password.length < 8 ||
        !password.trim()
    ) {
        return "La contraseña debe tener al menos 8 caracteres";
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        return "La contraseña supera la longitud permitida";
    }

    return null;
};

// REGISTRO DE USUARIOS

const register = async (req, res) => {

    try {
        const errorValidacion = validarCredenciales(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                error: errorValidacion
            });
        }

        const email = req.body.email.trim().toLowerCase();
        const password = req.body.password;

        // Comprobar correo duplicado

        const usuarioExistente =
            await authModel.getUserByEmail(email);

        if (usuarioExistente) {
            return res.status(409).json({
                error: "El correo electrónico ya está registrado"
            });
        }
        const passwordHash = await bcrypt.hash(
            password,
            SALT_ROUNDS
        ); 
        const usuario = await authModel.addUser(
            email,
            passwordHash
        );

        const token = generarToken(usuario);

        return res.status(201).json({
            token,
            email: usuario.email
        });

    } catch (error) {

  // Restriccion UNIQUE 

        if (error.code === "23505") {
            return res.status(409).json({
                error: "El correo electrónico ya está registrado"
            });
        }

        console.error(
            "Error en registro:",
            error.code || error.name
        );

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
};
// INICIO DE SESION

const login = async (req, res) => {

    try {
        const errorValidacion = validarCredenciales(req.body);

        if (errorValidacion) {
            return res.status(400).json({
                error: errorValidacion
            });
        }

        const email = req.body.email.trim().toLowerCase();
        const password = req.body.password;

        const usuario =
            await authModel.getUserByEmail(email);

        if (!usuario) {
            return res.status(401).json({
                error: "Credenciales incorrectas"
            });
        }
        // Verificar contraseña
        const passwordValida = await bcrypt.compare(
            password,
            usuario.password_hash
        );

        if (!passwordValida) {
            return res.status(401).json({
                error: "Credenciales incorrectas"
            });
        }

        // Verificar estado de la cuenta

        if (!usuario.active) {
            return res.status(403).json({
                error: "La cuenta se encuentra desactivada"
            });
        }

        const token = generarToken(usuario);

        return res.status(200).json({
            token,
            email: usuario.email,
            role: usuario.role
        });

    } catch (error) {

        console.error(
            "Error en login:",
            error.code || error.name
        );

        return res.status(500).json({
            error: "Error interno del servidor"
        });
    }
};

// PERFIL DE USUARIO

const me = (req, res) => {

    return res.status(200).json({
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        active: req.user.active,
        created_at: req.user.created_at
    });
};

const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || !currentPassword.trim() ||
        Buffer.byteLength(currentPassword, "utf8") > 72) {
        return res.status(400).json({ error: "Ingresa tu contraseña actual" });
    }
    if (typeof newPassword !== "string" || newPassword.length < 8 ||
        !newPassword.trim() || Buffer.byteLength(newPassword, "utf8") > 72) {
        return res.status(400).json({ error: "La nueva contraseña debe tener al menos 8 caracteres y no superar la longitud permitida" });
    }

    try {
        const currentHash = await authModel.getPasswordHashById(req.user.id);
        if (!currentHash || !await bcrypt.compare(currentPassword, currentHash)) {
            return res.status(401).json({ error: "La contraseña actual es incorrecta" });
        }
        if (await bcrypt.compare(newPassword, currentHash)) {
            return res.status(400).json({ error: "La nueva contraseña debe ser distinta de la actual" });
        }

        const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
        const updated = await authModel.updatePasswordHash(req.user.id, currentHash, newHash);
        if (!updated) {
            return res.status(409).json({ error: "No se pudo actualizar la contraseña. Inténtalo nuevamente" });
        }
        return res.status(200).json({ message: "Contraseña actualizada correctamente" });
    } catch (error) {
        console.error("Error al cambiar contraseña:", error.code || error.name);
        return res.status(500).json({ error: "Error interno del servidor" });
    }
};

export const authController = {
    register,
    login,
    me,
    changePassword
};


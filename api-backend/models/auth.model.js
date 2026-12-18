
import { pool } from "../db/connection.js";


// Buscar usuario por correo electronico
const getUserByEmail = async (email) => {

    const query = `
        SELECT
            id,
            email,
            password_hash,
            role,
            active,
            created_at
        FROM users
        WHERE email = $1
    `;

    const { rows } = await pool.query(query, [email]);

    return rows[0] || null;
};


// Buscar usuario por ID
const getUserById = async (id) => {

    const query = `
        SELECT
            id,
            email,
            role,
            active,
            created_at
        FROM users
        WHERE id = $1
    `;

    const { rows } = await pool.query(query, [id]);

    return rows[0] || null;
};


// Registrar nuevo usuario
const addUser = async (email, passwordHash) => {

    const query = `
        INSERT INTO users (
            email,
            password_hash
        )
        VALUES ($1, $2)
        RETURNING
            id,
            email,
            role,
            active,
            created_at
    `;

    const { rows } = await pool.query(query, [
        email,
        passwordHash
    ]);

    return rows[0];
};


export const authModel = {
    getUserByEmail,
    getUserById,
    addUser
};

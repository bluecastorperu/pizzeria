
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

// variables de entorno

const variablesRequeridas = [
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD"
];

for (const variable of variablesRequeridas) {
    if (!process.env[variable]) {
        throw new Error(
            `Falta la variable de entorno: ${variable}`
        );
    }
}

// Conexion a PostgreSQL

export const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

// errores

pool.on("error", (error) => {
    console.error(
        "Error inesperado en PostgreSQL:",
        error.message
    );
});

// conexion

export const verificarConexion = async () => {

    const resultado = await pool.query(`
        SELECT
            current_database() AS database,
            current_user AS usuario,
            NOW() AS fecha
    `);

    console.log("Conexion exitosa con PostgreSQL");

    console.table(resultado.rows);

    return resultado.rows[0];
};


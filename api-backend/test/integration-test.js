import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

import { pool } from "../db/connection.js";

import { generarToken } from "../utils/jwt.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";

import { requireRole } from "../middlewares/role.middleware.js";

// Aplicacion para pruebas

const app = express();

app.use(express.json());

// Ruta administrativa exclusiva de testing

app.get(
    "/admin",
    authMiddleware,
    requireRole("admin"),
    (_req, res) => {
        return res.status(200).json({
            message: "Acceso administrativo autorizado"
        });
    }
);

// Usuarios y tokens de prueba

let cliente;
let administrador;

let tokenCliente;
let tokenAdmin;

// Preparar los usuarios antes de las pruebas

before(async () => {

    const { rows } = await pool.query(`
        SELECT id, email, role, active
        FROM users
        WHERE email IN ($1, $2)
    `, [
        "cliente.prueba@example.com",
        "admin.prueba@example.com"
    ]);

    cliente = rows.find(
        usuario => usuario.role === "customer"
    );

    administrador = rows.find(
        usuario => usuario.role === "admin"
    );

    assert.ok(
        cliente?.active,
        "Debe existir un cliente de prueba activo"
    );

    assert.ok(
        administrador?.active,
        "Debe existir un administrador de prueba activo"
    );

    tokenCliente = generarToken(cliente);

    tokenAdmin = generarToken(administrador);
});


// PRUEBA 1: Administrador autorizado
test("Administrador puede acceder", async () => {

    const response = await request(app)
        .get("/admin")
        .set("Authorization", `Bearer ${tokenAdmin}`);

    assert.equal(response.status, 200);
});

// PRUEBA 2: Cliente sin permisos administrativos
test("Cliente no puede acceder", async () => {

    const response = await request(app)
        .get("/admin")
        .set("Authorization", `Bearer ${tokenCliente}`);

    assert.equal(response.status, 403);
});

// PRUEBA 3: Usuario sin token
test("Usuario sin token no puede acceder", async () => {

    const response = await request(app)
        .get("/admin");

    assert.equal(response.status, 401);
});

// PRUEBA 4: Token invalido
test("Token invalido es rechazado", async () => {

    const response = await request(app)
        .get("/admin")
        .set("Authorization", "Bearer token.invalido");

    assert.equal(response.status, 401);
});

// PRUEBA 5: Verificar el rol real en PostgreSQL

test("El rol de PostgreSQL prevalece sobre el token", async () => {

    const tokenConRolDistinto = generarToken({
        ...cliente,
        role: "admin"
    });

    const response = await request(app)
        .get("/admin")
        .set(
            "Authorization",
            `Bearer ${tokenConRolDistinto}`
        );

    assert.equal(response.status, 403);
});


// Cerrar conexiones al finalizar

after(async () => {
    await pool.end();
});

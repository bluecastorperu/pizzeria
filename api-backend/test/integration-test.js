import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";

import { pool } from "../db/connection.js";
import api from "../app.js";

import { generarToken } from "../utils/jwt.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";

import { requireRole } from "../middlewares/role.middleware.js";

const app = express();

app.use(express.json());

// Ruta de testing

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
let client;
let pizzaId;
let ingredientId;
let orderId;
const sufijo = randomUUID();
const ingrediente = `ingrediente ${sufijo}`;

// Preparar los usuarios antes de las pruebas

before(async () => {
    client = await pool.connect();
    await client.query("BEGIN");
    pool.query = async (...args) => {
        await client.query("SAVEPOINT consulta_api");
        try {
            const resultado = await client.query(...args);
            await client.query("RELEASE SAVEPOINT consulta_api");
            return resultado;
        } catch (error) {
            await client.query("ROLLBACK TO SAVEPOINT consulta_api");
            await client.query("RELEASE SAVEPOINT consulta_api");
            throw error;
        }
    };
    pool.connect = async () => ({
        async query(sql, ...args) {
            if (sql === "BEGIN") return client.query("SAVEPOINT prueba_api");
            if (sql === "COMMIT") return client.query("RELEASE SAVEPOINT prueba_api");
            if (sql === "ROLLBACK") {
                await client.query("ROLLBACK TO SAVEPOINT prueba_api");
                return client.query("RELEASE SAVEPOINT prueba_api");
            }
            return client.query(sql, ...args);
        },
        release() {}
    });
    const { rows } = await pool.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $3, 'customer'), ($2, $3, 'admin')
         RETURNING id, email, role, active`,
        [`cliente-${sufijo}@example.com`, `admin-${sufijo}@example.com`, "hash-de-prueba"]
    );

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

test("Solo un administrador puede crear ingredientes y pizzas", async () => {
    const listadoCliente = await request(api).get("/api/pizzas/admin")
        .set("Authorization", `Bearer ${tokenCliente}`);
    assert.equal(listadoCliente.status, 403);
    const sinToken = await request(api).post("/api/ingredients").send({ name: ingrediente });
    assert.equal(sinToken.status, 401);
    const clienteSinPermiso = await request(api).post("/api/ingredients")
        .set("Authorization", `Bearer ${tokenCliente}`).send({ name: ingrediente });
    assert.equal(clienteSinPermiso.status, 403);
    const creado = await request(api).post("/api/ingredients")
        .set("Authorization", `Bearer ${tokenAdmin}`).send({ name: ingrediente });
    assert.equal(creado.status, 201);
    ingredientId = creado.body.id;
    const pizza = await request(api).post("/api/pizzas")
        .set("Authorization", `Bearer ${tokenAdmin}`)
        .send({ name: "Pizza de prueba", desc: "Descripción", img: "/img/prueba.webp", price: 5000, ingredients: [ingrediente] });
    assert.equal(pizza.status, 201);
    pizzaId = pizza.body.id;
    const catalogo = await request(api).get(`/api/pizzas/${pizzaId}`);
    assert.equal(catalogo.status, 200);
    assert.deepEqual(catalogo.body.ingredients, [ingrediente]);
    const listado = await request(api).get("/api/pizzas/admin")
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(listado.status, 200);
    assert.ok(listado.body.some(p => p.id === pizzaId && p.available));
    const cambioCliente = await request(api).patch(`/api/pizzas/${pizzaId}/desactivar`)
        .set("Authorization", `Bearer ${tokenCliente}`);
    assert.equal(cambioCliente.status, 403);
});

test("Los ingredientes en uso no se eliminan; al quitarlos de la pizza sí", async () => {
    const enUso = await request(api).delete(`/api/ingredients/${ingredientId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(enUso.status, 409);
    const actualizar = await request(api).put(`/api/pizzas/${pizzaId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`)
        .send({ name: "Pizza actualizada", desc: "Descripción", img: "/img/prueba.webp", price: 6000, ingredients: [`nuevo ${sufijo}`] });
    assert.equal(actualizar.status, 200);
    const eliminar = await request(api).delete(`/api/ingredients/${ingredientId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(eliminar.status, 200);
    const pizza = await request(api).get(`/api/pizzas/${pizzaId}`);
    assert.deepEqual(pizza.body.ingredients, [`nuevo ${sufijo}`]);
});

test("Una imagen se guarda con la pizza y solo un administrador puede modificarla", async () => {
    const imagen = await readFile(new URL("../src/img/napolitana.webp", import.meta.url));
    const crear = await request(api).post("/api/pizzas")
        .set("Authorization", `Bearer ${tokenAdmin}`)
        .field("name", "Pizza con imagen")
        .field("desc", "Descripción")
        .field("img", "")
        .field("price", "7000")
        .field("ingredients", JSON.stringify([`nuevo ${sufijo}`]))
        .attach("imagen", imagen, { filename: "pizza.webp", contentType: "image/webp" });
    assert.equal(crear.status, 201);
    const creada = await request(api).get(`/api/pizzas/${crear.body.id}`);
    assert.equal(creada.body.img, `/api/pizzas/${crear.body.id}/imagen`);
    assert.deepEqual((await request(api).get(creada.body.img)).body, imagen);

    const enviar = (token, archivo, tipo = "image/webp") => request(api).put(`/api/pizzas/${pizzaId}`)
        .set("Authorization", `Bearer ${token}`)
        .field("name", "Pizza actualizada")
        .field("desc", "Descripción")
        .field("img", "/img/prueba.webp")
        .field("price", "6000")
        .field("ingredients", JSON.stringify([`nuevo ${sufijo}`]))
        .attach("imagen", archivo, { filename: "pizza.webp", contentType: tipo });
    assert.equal((await enviar(tokenCliente, imagen)).status, 403);
    assert.equal((await enviar(tokenAdmin, Buffer.from("no es una imagen"))).status, 400);
    assert.equal((await enviar(tokenAdmin, Buffer.alloc(3 * 1024 * 1024 + 1))).status, 413);
    assert.equal((await enviar(tokenAdmin, imagen)).status, 200);
    const pizza = await request(api).get(`/api/pizzas/${pizzaId}`);
    assert.equal(pizza.body.img, `/api/pizzas/${pizzaId}/imagen`);
    const archivo = await request(api).get(pizza.body.img);
    assert.equal(archivo.status, 200);
    assert.match(archivo.headers["content-type"], /^image\/webp/);
    assert.equal(archivo.headers["x-content-type-options"], "nosniff");
    assert.deepEqual(archivo.body, imagen);

    const sinCambio = await request(api).put(`/api/pizzas/${pizzaId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`)
        .send({ name: "Pizza actualizada", desc: "Descripción", img: pizza.body.img, price: 6000, ingredients: [`nuevo ${sufijo}`] });
    assert.equal(sinCambio.status, 200);
    assert.equal((await request(api).get(pizza.body.img)).status, 200);
    const nuevaUrl = await request(api).put(`/api/pizzas/${pizzaId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`)
        .send({ name: "Pizza actualizada", desc: "Descripción", img: "/img/prueba.webp", price: 6000, ingredients: [`nuevo ${sufijo}`] });
    assert.equal(nuevaUrl.status, 200);
    assert.equal((await request(api).get(pizza.body.img)).status, 404);
});

test("Checkout valida precio y guarda el pedido con sus detalles", async () => {
    const invalido = await request(api).post("/api/checkouts")
        .set("Authorization", `Bearer ${tokenCliente}`)
        .send({ cart: [{ id: pizzaId, count: 0, precio: 6000 }] });
    assert.equal(invalido.status, 400);
    const anterior = await pool.query("SELECT COUNT(*)::int AS cantidad FROM orders WHERE user_id = $1", [cliente.id]);
    const precioAnterior = await request(api).post("/api/checkouts")
        .set("Authorization", `Bearer ${tokenCliente}`)
        .send({ cart: [{ id: pizzaId, count: 2, precio: 5000 }] });
    assert.equal(precioAnterior.status, 409);
    const posterior = await pool.query("SELECT COUNT(*)::int AS cantidad FROM orders WHERE user_id = $1", [cliente.id]);
    assert.equal(posterior.rows[0].cantidad, anterior.rows[0].cantidad);
    const compra = await request(api).post("/api/checkouts")
        .set("Authorization", `Bearer ${tokenCliente}`)
        .send({ cart: [{ id: pizzaId, count: 2, precio: 6000 }] });
    assert.equal(compra.status, 201);
    assert.equal(compra.body.order.total, 12000);
    orderId = compra.body.order.id;
    const detalle = await request(api).get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${tokenCliente}`);
    assert.equal(detalle.status, 200);
    assert.equal(detalle.body.items[0].quantity, 2);
    assert.equal(detalle.body.items[0].unit_price, 6000);
    const ajeno = await request(api).get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(ajeno.status, 404);
    const historial = await request(api).get("/api/orders")
        .set("Authorization", `Bearer ${tokenCliente}`);
    assert.equal(historial.status, 200);
    const pedido = historial.body.find(pedido => pedido.id === orderId);
    assert.equal(pedido.total, 12000);
    assert.equal(pedido.quantity, 2);
    assert.deepEqual(pedido.items, [{ pizza_id: pizzaId, name: "Pizza actualizada", quantity: 2, unit_price: 6000 }]);
    const historialAjeno = await request(api).get("/api/orders")
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(historialAjeno.status, 200);
    assert.ok(!historialAjeno.body.some(pedido => pedido.id === orderId));
    assert.equal((await request(api).get("/api/orders")).status, 401);
});

test("La carga inicial crea las pizzas e ingredientes sin sobrescribir datos", async () => {
    const esquema = `prueba_${sufijo.replaceAll("-", "")}`;
    const sqlSinTransaccion = texto => texto.replace(/^BEGIN;\s*$/m, "").replace(/^COMMIT;\s*$/m, "");
    const schema = sqlSinTransaccion(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
    const seed = sqlSinTransaccion(await readFile(new URL("../db/seed.sql", import.meta.url), "utf8"));
    await client.query("SAVEPOINT prueba_seed");
    try {
        await client.query(`CREATE SCHEMA "${esquema}"`);
        await client.query(`SET LOCAL search_path TO "${esquema}"`);
        await client.query(schema);
        await client.query("INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'admin')", [`seed-${sufijo}@example.com`, "hash-de-prueba"]);
        await client.query(seed);
        const { rows } = await client.query(
            "SELECT (SELECT COUNT(*)::int FROM pizzas) AS pizzas, (SELECT COUNT(*)::int FROM pizza_ingredients) AS relaciones"
        );
        assert.deepEqual(rows[0], { pizzas: 6, relaciones: 24 });
        await assert.rejects(client.query(seed), /Ya existe alguna pizza inicial/);
    } finally {
        await client.query("ROLLBACK TO SAVEPOINT prueba_seed");
        await client.query("RELEASE SAVEPOINT prueba_seed");
    }
});

test("Desactivar una pizza la oculta y evita nuevas compras", async () => {
    const respuesta = await request(api).patch(`/api/pizzas/${pizzaId}/desactivar`)
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(respuesta.status, 200);
    assert.equal((await request(api).get(`/api/pizzas/${pizzaId}`)).status, 404);
    const listado = await request(api).get("/api/pizzas/admin")
        .set("Authorization", `Bearer ${tokenAdmin}`);
    assert.ok(listado.body.some(p => p.id === pizzaId && !p.available));
    const compra = await request(api).post("/api/checkouts")
        .set("Authorization", `Bearer ${tokenCliente}`)
        .send({ cart: [{ id: pizzaId, count: 1, precio: 6000 }] });
    assert.equal(compra.status, 409);
});

test("Solo un administrador puede reactivar una pizza y devolverla al catálogo", async () => {
    const ruta = `/api/pizzas/${pizzaId}/activar`;
    assert.equal((await request(api).patch(ruta)).status, 401);
    assert.equal((await request(api).patch(ruta).set("Authorization", `Bearer ${tokenCliente}`)).status, 403);
    assert.equal((await request(api).get(`/api/pizzas/${pizzaId}`)).status, 404);
    assert.equal((await request(api).patch("/api/pizzas/no-existe/activar").set("Authorization", `Bearer ${tokenAdmin}`)).status, 404);
    const respuesta = await request(api).patch(ruta).set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.body.message, "Pizza activada");
    const detalle = await request(api).get(`/api/pizzas/${pizzaId}`);
    assert.equal(detalle.status, 200);
    const catalogo = await request(api).get("/api/pizzas");
    assert.ok(catalogo.body.some(p => p.id === pizzaId && p.available));
    const compra = await request(api).post("/api/checkouts")
        .set("Authorization", `Bearer ${tokenCliente}`)
        .send({ cart: [{ id: pizzaId, count: 1, precio: 6000 }] });
    assert.equal(compra.status, 201);
});

test("Los favoritos requieren autenticación y están aislados por cuenta", async () => {
    const ruta = `/api/favorites/${pizzaId}`;
    assert.equal((await request(api).get("/api/favorites")).status, 401);
    assert.equal((await request(api).put(ruta)).status, 401);
    assert.equal((await request(api).delete(ruta)).status, 401);
    const clienteAuth = req => req.set("Authorization", `Bearer ${tokenCliente}`);
    const adminAuth = req => req.set("Authorization", `Bearer ${tokenAdmin}`);
    assert.equal((await clienteAuth(request(api).put("/api/favorites/no-existe"))).status, 404);
    assert.equal((await clienteAuth(request(api).put(`/api/favorites/${"a".repeat(21)}`))).status, 400);
    assert.equal((await clienteAuth(request(api).put(ruta))).status, 200);
    assert.equal((await clienteAuth(request(api).put(ruta))).status, 200);
    assert.deepEqual((await clienteAuth(request(api).get("/api/favorites"))).body, [pizzaId]);
    assert.deepEqual((await adminAuth(request(api).get("/api/favorites"))).body, []);
    assert.equal((await adminAuth(request(api).delete(ruta))).status, 204);
    assert.deepEqual((await clienteAuth(request(api).get("/api/favorites"))).body, [pizzaId]);

    assert.equal((await adminAuth(request(api).patch(`/api/pizzas/${pizzaId}/desactivar`))).status, 200);
    assert.equal((await adminAuth(request(api).put(ruta))).status, 404);
    assert.deepEqual((await clienteAuth(request(api).get("/api/favorites"))).body, [pizzaId]);
    assert.equal((await adminAuth(request(api).patch(`/api/pizzas/${pizzaId}/activar`))).status, 200);
    assert.ok((await request(api).get("/api/pizzas")).body.some(p => p.id === pizzaId));
    assert.deepEqual((await clienteAuth(request(api).get("/api/favorites"))).body, [pizzaId]);
    assert.equal((await adminAuth(request(api).patch(`/api/pizzas/${pizzaId}/desactivar`))).status, 200);
    assert.equal((await clienteAuth(request(api).delete(ruta))).status, 204);
    assert.equal((await clienteAuth(request(api).delete(ruta))).status, 204);
    assert.deepEqual((await clienteAuth(request(api).get("/api/favorites"))).body, []);
});

test("Cambiar contraseña verifica la actual y permite iniciar sesión con la nueva", async () => {
    const actual = "ClaveAnterior!1";
    const nueva = "ClaveNuevaSegura!2";
    const hashActual = await bcrypt.hash(actual, 4);
    await pool.query("UPDATE users SET password_hash = $2 WHERE id = $1", [cliente.id, hashActual]);

    assert.equal((await request(api).put("/api/auth/password").send({
        currentPassword: actual, newPassword: nueva
    })).status, 401);
    assert.equal((await request(api).put("/api/auth/password").set("Authorization", `Bearer ${tokenCliente}`).send({
        currentPassword: "incorrecta", newPassword: nueva
    })).status, 401);
    assert.equal((await request(api).put("/api/auth/password").set("Authorization", `Bearer ${tokenCliente}`).send({
        currentPassword: actual, newPassword: "corta"
    })).status, 400);
    assert.equal((await request(api).put("/api/auth/password").set("Authorization", `Bearer ${tokenCliente}`).send({
        currentPassword: actual, newPassword: actual
    })).status, 400);
    assert.equal((await request(api).put("/api/auth/password").set("Authorization", `Bearer ${tokenCliente}`).send({
        currentPassword: actual, newPassword: nueva
    })).status, 200);

    const ingresoAnterior = await request(api).post("/api/auth/login")
        .send({ email: cliente.email, password: actual });
    assert.equal(ingresoAnterior.status, 401);
    const ingresoNuevo = await request(api).post("/api/auth/login")
        .send({ email: cliente.email, password: nueva });
    assert.equal(ingresoNuevo.status, 200);
});

// Cerrar conexiones

after(async () => {
    if (client) {
        await client.query("ROLLBACK");
        client.release();
    }
    await pool.end();
});

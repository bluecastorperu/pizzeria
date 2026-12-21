
-- CONFIGURACION DE PERMISOS 

BEGIN;


GRANT CONNECT ON DATABASE pizzeria_mamma_mia
TO pizzeria_app;

-- esquema publico

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA public
TO pizzeria_app;

-- 1. Usuarios y autenticacion

GRANT SELECT ON users
TO pizzeria_app;

GRANT INSERT (email, password_hash) ON users
TO pizzeria_app;

GRANT UPDATE (password_hash) ON users
TO pizzeria_app;

-- 2. Catalogo de pizzas

GRANT SELECT, INSERT, UPDATE ON pizzas
TO pizzeria_app;

-- 3. Ingredientes

GRANT SELECT, INSERT, UPDATE, DELETE ON ingredients
TO pizzeria_app;

-- 4. Relacion entre pizzas e ingredientes

GRANT SELECT, INSERT, DELETE ON pizza_ingredients
TO pizzeria_app;

GRANT SELECT, INSERT, DELETE ON favorites
TO pizzeria_app;

-- 5. Pedidos

GRANT SELECT, INSERT ON orders
TO pizzeria_app;

GRANT UPDATE (status) ON orders
TO pizzeria_app;

-- 6. Detalle de pedidos

GRANT SELECT, INSERT ON order_details
TO pizzeria_app;

-- 7. Secuencias para generar identificadores

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public
TO pizzeria_app;

COMMIT;

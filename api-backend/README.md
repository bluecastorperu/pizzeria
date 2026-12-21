# API Pizzería Mamma Mia

## Preparación

Instala las dependencias con `npm install` y configura las variables del archivo `.env` local. El archivo no debe subirse a GitHub.
En una base de datos PostgreSQL nueva, ejecuta `db/schema.sql` una sola vez. Si utilizas el rol restringido de `db/permisos.sql`, aplica sus permisos con un usuario administrador de PostgreSQL.
Si la base ya existía antes de la carga de imágenes, ejecuta `db/migracion-imagenes.sql` con el propietario de la tabla `pizzas`. La migración agrega columnas opcionales sin borrar los datos existentes.
Si la base ya existía antes de los favoritos, ejecuta `db/migracion-favoritos.sql` con un usuario autorizado para crear la tabla. Si usas un rol de aplicación restringido ya existente, un administrador de PostgreSQL también debe ejecutar `GRANT SELECT, INSERT, DELETE ON TABLE favorites TO pizzeria_app;`. En una base nueva estos permisos están incluidos en `db/permisos.sql`.

El catálogo ahora utiliza PostgreSQL en lugar de `db/pizzas.json`. Para cargar las seis pizzas iniciales:

1. Registra una cuenta desde la aplicación o `POST /api/auth/register`.
2. En la herramienta de consultas de PostgreSQL, conectado con un usuario que pueda administrar roles, convierte **esa cuenta** en administradora, reemplazando el correo de ejemplo:

   ```sql
   UPDATE users SET role = 'admin'
   WHERE email = 'tu-correo@example.com' AND active = true
   RETURNING id, email, role;
   ```

   Comprueba que se haya actualizado exactamente la cuenta deseada. No modifiques otros usuarios.
3. Ejecuta `db/seed.sql` en la base de datos de la aplicación. Necesita un administrador activo como creador de las pizzas y se cancela sin sobrescribir datos si alguno de los identificadores iniciales ya existe.
4. Si el rol `pizzeria_app` ya existía antes de este cambio y usas los permisos restringidos, un administrador de PostgreSQL debe ejecutar `GRANT DELETE ON TABLE ingredients TO pizzeria_app;` para permitir eliminar ingredientes sin uso.

Inicia la API desde este directorio con `npm run dev`. Para probarla con Thunder Client usa la URL `http://localhost:5001`, el método y el cuerpo indicados a continuación. Las rutas protegidas requieren el encabezado `Authorization: Bearer <token>` obtenido con el inicio de sesión.

## Pizzas e ingredientes

| Método y ruta | Acceso | Función |
| --- | --- | --- |
| `GET /api/pizzas` | Público | Pizzas disponibles e ingredientes. |
| `GET /api/pizzas/:id` | Público | Una pizza disponible. |
| `GET /api/pizzas/admin` | Administrador | Todas las pizzas, incluidas las desactivadas. |
| `POST /api/pizzas` | Administrador | Crear una pizza. |
| `PUT /api/pizzas/:id` | Administrador | Reemplazar sus datos e ingredientes. |
| `PATCH /api/pizzas/:id/desactivar` | Administrador | Ocultarla del catálogo sin borrar el historial. |
| `PATCH /api/pizzas/:id/activar` | Administrador | Volver a mostrar la pizza en el catálogo. |
| `GET /api/ingredients` | Público | Listar ingredientes. |
| `POST /api/ingredients` | Administrador | Crear un ingrediente con `{ "name": "albahaca" }`. |
| `DELETE /api/ingredients/:id` | Administrador | Eliminar un ingrediente que no esté asociado a una pizza. |

Cuerpo para crear o actualizar una pizza:

```json
{
  "name": "vegetariana",
  "desc": "Pizza con verduras",
  "img": "http://localhost:5001/img/napolitana.webp",
  "price": 7500,
  "ingredients": ["mozzarella", "tomates", "albahaca"]
}
```

Los ingredientes se identifican por nombre: se crean si todavía no existen. `PUT` reemplaza la lista completa. No se pueden eliminar ingredientes asociados a una pizza; primero deben quitarse de todas las pizzas, incluidas las desactivadas.

Al iniciar sesión con una cuenta administradora, el enlace **Administración** permite gestionar pizzas e ingredientes desde el frontend. El panel ya no usa los datos de demostración locales. La desactivación oculta la pizza del catálogo y la activación vuelve a mostrarla. Las operaciones administrativas se autorizan también en el servidor.

El formulario acepta una URL o un archivo JPEG, PNG o WebP de hasta 3 MB. El archivo se guarda en PostgreSQL junto con la pizza, dentro de la misma transacción; si se selecciona uno, reemplaza la URL. La API sigue aceptando JSON sin archivo y también recibe `multipart/form-data` con los mismos campos, `ingredients` como JSON y el archivo en `imagen`. Las imágenes guardadas se sirven desde `GET /api/pizzas/:id/imagen`. Al desplegar, configura la URL de la API del frontend y revisa la capacidad y las copias de seguridad de PostgreSQL.

## Compras y pedidos

`POST /api/checkouts` requiere autenticación y recibe, por ejemplo:

```json
{
  "cart": [{ "id": "p001", "count": 2, "precio": 5950 }]
}
```

La API valida cantidades, disponibilidad y precios contra la base de datos. Si un precio cambió o una pizza no está disponible, responde `409` sin guardar el pedido. Cuando tiene éxito, responde `201` con el pedido y guarda sus detalles en la misma transacción.

`GET /api/orders` devuelve los pedidos y detalles de la cuenta autenticada, que se muestran en el perfil. `GET /api/orders/:id` devuelve un pedido concreto; un pedido de otra cuenta responde `404`. Los pedidos antiguos guardados solo en el navegador no se migran automáticamente.

## Favoritos

Las rutas requieren autenticación y operan únicamente sobre la cuenta asociada al token:

| Método y ruta | Función |
| --- | --- |
| `GET /api/favorites` | Obtener los identificadores guardados. |
| `PUT /api/favorites/:id` | Guardar una pizza disponible; repetir la solicitud no crea duplicados. |
| `DELETE /api/favorites/:id` | Quitar un favorito, incluso si la pizza está desactivada. |

Una pizza desactivada permanece en favoritos, pero desaparece del catálogo público hasta que se reactive. Los favoritos antiguos guardados en el navegador no se importan ni se borran automáticamente.

## Autenticación

`POST /api/auth/register` y `POST /api/auth/login` reciben `email` y `password`; devuelven un token. `GET /api/auth/me` requiere el token. `PUT /api/auth/password` requiere autenticación y recibe `currentPassword` y `newPassword`; verifica la contraseña actual y exige que la nueva tenga al menos ocho caracteres.

Para instalaciones existentes que usan `pizzeria_app`, un administrador de PostgreSQL debe permitir actualizar únicamente el hash de contraseña con `GRANT UPDATE (password_hash) ON users TO pizzeria_app;`.

## Pruebas

Desde `api-backend`, ejecuta `npm test`. Las pruebas usan la base configurada en `.env`, crean usuarios y datos temporales, y revierten los cambios al terminar; las secuencias de PostgreSQL pueden avanzar aunque se revierta la transacción. También crean un esquema temporal dentro de la transacción para comprobar el esquema y el seed. La cuenta de base de datos de pruebas necesita permisos para crear esquemas y para insertar usuarios con rol; el rol restringido `pizzeria_app` no tiene necesariamente estos permisos. Es preferible usar una base independiente para pruebas.

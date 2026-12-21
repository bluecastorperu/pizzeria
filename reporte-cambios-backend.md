# Reporte de código reemplazado: compras y catálogo

## Alcance de la comparación

Esta comparación toma como referencia el commit `57935f3` y los cambios locales existentes al preparar el reporte. Las líneas **anteriores** corresponden a ese commit; las líneas **actuales** se refieren a los archivos modificados y pueden cambiar si se siguen editando. No se eliminó ningún archivo completo del proyecto.

Algunos archivos cambiaron sus finales de línea de CRLF a LF. Por eso Git puede mostrar líneas completas como eliminadas y añadidas aunque su comportamiento no haya cambiado. Los cambios funcionales son los siguientes.

## 1. Catálogo: de JSON a PostgreSQL

**Archivo:** `api-backend/models/pizza.model.js`.

- **Líneas anteriores 1–5:** se retiraron `readFile` y la lectura de `db/pizzas.json` dentro de `getPizzas`.
- **Líneas anteriores 8–10:** se retiró la búsqueda en el arreglo con `find`.
- **Código actual:** líneas 1–29, consultas `catalogo`, `getPizzas` y `getPizza`.
- **Motivo:** el hito solicita administrar los datos con PostgreSQL y el paquete `pg`. El catálogo ahora consulta pizzas e ingredientes de las tablas correspondientes, con consultas parametrizadas.
- **Importante:** `db/pizzas.json` no se eliminó. Ya no es la fuente del catálogo; sus datos sirvieron como base para el nuevo `db/seed.sql`.

## 2. Controlador de pizzas

**Archivo:** `api-backend/controllers/pizza.controller.js`.

- **Líneas anteriores 3–14:** se reescribieron las funciones de lectura; antes llamaban al modelo y respondían sin manejar errores de base de datos.
- **Código actual:** líneas 3–45. Se conservan las funciones de listado y detalle, y se añade manejo explícito de errores.
- **Motivo:** una consulta PostgreSQL puede fallar; la API debe responder con un error controlado. Las rutas públicas de listado y detalle siguen existiendo.
- **Aclaración:** los métodos de creación, actualización y desactivación de las líneas actuales 48–72 son incorporaciones, no reemplazos de funciones administrativas previas.

## 3. Checkout: de simulación a pedido persistido

**Archivo:** `api-backend/controllers/checkout.controller.js`.

- **Líneas anteriores 3–7:** se sustituyó la respuesta simulada que devolvía el carrito y el usuario sin guardar una compra.
- **Líneas anteriores 8–10:** se sustituyó el manejo genérico de error y se quitó un `console.log` que ya estaba comentado.
- **Código actual:** líneas 3–20. Valida el carrito, llama a `orderModel.crearPedido` y distingue errores de validación, conflictos y errores internos.
- **Motivo:** registrar pedido y detalle con precios y disponibilidad comprobados en PostgreSQL. La transacción está en `api-backend/models/order.model.js`, líneas 10–47.
- **Cambio de contrato:** el éxito ahora responde `201` con `{ message, order }`, en vez de `200` con `{ message, cart, user }`. Conviene comunicarlo a quien consuma la API.

## 4. Pruebas y usuarios de prueba

**Archivo:** `api-backend/test/integration-test.js`.

- **Líneas anteriores 43–49:** se quitó la búsqueda de dos cuentas de prueba fijas, que debían existir previamente.
- **Código actual:** líneas 50–82 y bloque final `after`. Se crean usuarios temporales con identificadores únicos dentro de una transacción que luego se revierte.
- **Motivo:** evitar depender de cuentas preparadas manualmente y probar las nuevas rutas sin dejar esos registros persistidos.
- **Advertencia:** las pruebas necesitan permisos para insertar usuarios con rol y crear un esquema temporal. Aunque se reviertan los datos, las secuencias de PostgreSQL pueden avanzar. Se recomienda una base de pruebas independiente.
- **Las pruebas anteriores de roles no se eliminaron:** siguen verificando administrador, cliente, ausencia de token, token inválido y prevalencia del rol de la base de datos. Se añadieron pruebas de catálogo, ingredientes, checkout, seed e historial.

## 5. Confirmación de compra e historial local

**Archivo:** `pizzeria-main/src/pages/Carrito.jsx`.

- **Línea anterior 6 y líneas 99–110:** se retiraron la importación y la llamada a `guardarPedidoLocal`, así como el indicador `historialGuardado`.
- **Código actual:** la confirmación se conserva en el estado de la pantalla (línea 102); el pedido ya lo guarda el backend antes de responder.
- **Líneas anteriores 188–192:** se retiró el aviso de que no pudo guardarse el historial en el navegador; ya no se intenta guardar allí.
- **Línea anterior 200; línea actual 186:** el enlace «Ver mis pedidos» ya no depende de `historialGuardado`; se muestra si hay una sesión activa.
- **Motivo:** evitar dos historiales distintos y consultar el pedido persistido en la cuenta.
- **Importante:** el checkout registra y confirma el pedido, pero no integra una pasarela de pago.
- **Confirmación:** la pantalla informa que pronto se contactará al cliente para continuar con su compra; se eliminó la etiqueta de «pedido de demostración» y el aviso sobre el cobro.

## 6. Perfil: historial desde la cuenta

**Archivo:** `pizzeria-main/src/pages/Profile.jsx`.

- **Líneas anteriores 5 y 23:** se dejó de importar y usar `leerPedidos(email)` para mostrar pedidos guardados en el navegador.
- **Código actual:** líneas 25–27 y 47–64. El perfil consulta `GET /api/orders` con el token y maneja carga, error y sesión vencida.
- **Línea anterior 53:** se reemplazó la lectura de `pedido.productos` por `pedido.items`, con los campos que devuelve la API (línea actual 76). Se mantiene «Volver a pedir» y se comprueban los precios vigentes.
- **Línea anterior 70:** se eliminó la gestión de datos locales del perfil; los pedidos guardados en el servidor se mantienen.
- **Líneas anteriores 90–95:** se sustituyeron el aviso y la representación del historial de demostración por datos de la API: número, fecha, estado, detalle y total (líneas actuales 113–122).
- **Líneas anteriores 108–110:** se actualizaron los textos de la cuenta para indicar que los pedidos y favoritos pertenecen a la cuenta.
- **Importante:** los pedidos antiguos que solo existían en el navegador no se migran ni se borran automáticamente y no aparecen en el historial del servidor.
- **Diseño:** el perfil ocupa el ancho disponible hasta su límite máximo, también cuando no hay pedidos, y conserva la distribución adaptable para pantallas pequeñas.
- **Navegación:** se retiró el cierre de sesión duplicado del perfil; permanece en la barra superior, que incluye un menú móvil desplegable sobre el contenido sin desplazarlo.

## 7. Permisos de ingredientes

**Archivo:** `api-backend/db/permisos.sql`.

- **Línea anterior 32:** `GRANT SELECT, INSERT, UPDATE ON ingredients`.
- **Línea actual 32:** se reemplazó por el mismo permiso más `DELETE`.
- **Motivo:** permitir que el rol de aplicación elimine ingredientes que no estén asociados a una pizza. La API sigue exigiendo que quien haga esa operación sea administrador.
- **Importante:** cambiar el archivo no actualiza por sí solo permisos ya aplicados en una base existente; el README explica el paso adicional.

## 8. Documentación del backend

**Archivo:** `api-backend/README.md`.

- Se reemplazó la documentación anterior, líneas 1–94, por una descripción actualizada de instalación, seed, rutas, autenticación, permisos y pruebas.
- Se retiró la afirmación de que el checkout no guarda datos, porque ya no describe el comportamiento actual. También se reemplazó el ejemplo antiguo de checkout.
- Se conservan las instrucciones generales de instalación, arranque y uso de JWT, adaptadas a las rutas actuales.

## 9. Validación y mensajes del registro

**Archivo:** `pizzeria-main/src/pages/Registro.jsx`.

- **Líneas anteriores 72–75, 265 y 295:** se sustituyó el mínimo de seis caracteres por ocho. Las líneas actuales correspondientes son las mismas.
- **Motivo:** el servidor ya exigía al menos ocho caracteres. Antes el formulario aceptaba contraseñas de seis o siete caracteres que después eran rechazadas por la API.
- **Línea anterior y actual 110:** se reemplazó el mensaje genérico de error por `result.message`, para mostrar la causa recibida del proceso de registro.

**Archivo:** `pizzeria-main/src/context/UserContext.jsx`.

- **Líneas anteriores 46–49:** se reemplazó la lectura de `data.message` y el uso de `error.message` en el registro.
- **Líneas actuales 46–52:** se muestra `data.error` para respuestas de validación (`400`) o correo duplicado (`409`). Para otros errores o fallos de conexión se ofrece un mensaje general apropiado.
- **Motivo:** el servidor devuelve los errores de registro en el campo `error`, no en `message`; el formulario anterior ocultaba la causa. No se modificaron los mensajes del inicio de sesión.
- **Validación:** la compilación del frontend pasó y se comprobó que la API rechaza una contraseña de siete caracteres con el mensaje correspondiente. Esto identifica una posible causa del problema reportado, pero no confirma qué ocurrió en el intento del usuario.
- **Inicio de sesión:** se retiraron el aviso y la validación de mínimo seis caracteres. El formulario sigue solicitando una contraseña; la regla de ocho caracteres se mantiene en el registro.
- **Cambio de contraseña:** se añadió una opción en «Mi cuenta» que verifica la contraseña actual, valida y confirma la nueva contraseña, y la actualiza con hash bcrypt. La API requiere sesión autenticada y el rol restringido solo recibe permiso de actualización para la columna del hash. Las 14 pruebas backend pasan, incluida la verificación de contraseña incorrecta, contraseña débil e inicio de sesión posterior con la nueva; la compilación frontend también pasó.

## 10. Panel de administración real

- **`pizzeria-main/src/pages/Admin.jsx`:** se reemplazó el panel que usaba productos y pedidos ficticios en `localStorage` por una interfaz conectada a las rutas de pizzas e ingredientes. Se retiraron las secciones de pedidos, métricas y restablecimiento de demostración porque no gestionaban datos reales y la gestión administrativa de pedidos no pertenece al alcance acordado. Los datos antiguos del navegador no se borran automáticamente.
- **`pizzeria-main/src/context/UserContext.jsx`:** se conserva el rol devuelto por el inicio de sesión y se limpia al cerrar sesión. Una cuenta nueva recibe el rol de cliente, de acuerdo con el registro del servidor.
- **`pizzeria-main/src/App.jsx` y `pizzeria-main/src/components/Navbar.jsx`:** el enlace y la ruta del panel se muestran para administradores autenticados. Esto controla la interfaz; el backend sigue comprobando el token y el rol en cada solicitud protegida.
- **`pizzeria-main/src/pages/Profile.jsx`:** se retiró el enlace al antiguo prototipo público; el acceso real está en la navegación.
- **`pizzeria-main/src/assets/css/Paneles.css`:** se adaptó el estilo y el foco de teclado para el campo de descripción del formulario.
- **Alcance:** se pueden crear, editar, activar y desactivar pizzas, así como crear y eliminar ingredientes sin uso. La gestión administrativa de pedidos todavía no existe. El despliegue y el cobro real tampoco están implementados por este cambio.

## 11. Reactivación de pizzas

- **`api-backend/models/pizza.model.js`:** se reemplazó la actualización limitada a desactivar por `cambiarDisponibilidad`, que permite fijar ambos estados.
- **`api-backend/controllers/pizza.controller.js` y `api-backend/routes/pizza.route.js`:** se añadió `PATCH /api/pizzas/:id/activar`, con las mismas comprobaciones de autenticación y rol que la desactivación.
- **`pizzeria-main/src/pages/Admin.jsx`:** las pizzas desactivadas muestran el botón «Activar», con confirmación antes de guardar el cambio.
- **Motivo:** completar la gestión de disponibilidad sin perder la pizza ni su historial. Se añadieron pruebas de permisos, pizza inexistente, retorno al catálogo y compra.

## 12. Formulario de pizzas e imágenes

- El formulario de administración ahora se abre en un modal, con más ancho en escritorio y una cuadrícula de ingredientes con separación.
- Se mantiene la opción de URL y se añadió la selección de una imagen JPEG, PNG o WebP de hasta 3 MB.
- Las imágenes se guardan en PostgreSQL en la misma transacción que la pizza; se agregó una migración no destructiva para bases existentes y la ruta pública para servirlas. Solo administradores pueden subirlas.
- Se mantiene el soporte del API JSON anterior. Los formularios con archivo usan `multipart/form-data`.

## 13. Líneas que Git puede mostrar como eliminadas, pero no representan funcionalidad retirada

- `api-backend/routes/pizza.route.js`: cambiaron los finales de línea y se añadieron rutas administrativas; los dos `GET` públicos permanecen.
- En los controladores y el modelo también se compactaron exportaciones o se reescribieron expresiones equivalentes. No debe interpretarse cada línea marcada con `-` como una función eliminada.
- `api-backend/app.js` incorpora las rutas de ingredientes, pedidos y favoritos; no se retiraron rutas.
- `pizzeria-main/src/utilidades/pedidosLocales.jsx` permanece para el formato de precios y fechas; se retiraron las funciones de datos locales antiguas.

## 14. Favoritos asociados a la cuenta

- Se creó la tabla `favorites` con referencias a usuarios y pizzas y una clave que evita duplicados. Se añadió una migración aditiva para bases existentes y se actualizaron los permisos del rol de aplicación.
- La API permite consultar, añadir y quitar favoritos de la cuenta autenticada. Una pizza desactivada se conserva como favorita y puede quitarse, pero no se muestra en el catálogo hasta ser reactivada.
- La tienda, el detalle y el perfil comparten el estado de favoritos. Los favoritos y pedidos antiguos del navegador ya no se usan, importan ni borran automáticamente; los datos actuales se guardan en la cuenta.
- El control de favoritos muestra un corazón sobre la imagen en la tarjeta y el detalle; si se pulsa sin sesión, abre un aviso con acceso al inicio de sesión. El usuario debe volver a pulsar el corazón después de ingresar para guardar la pizza.
- La migración se aplicó a la base local. Para otras bases existentes y para el rol restringido, deben seguirse los pasos del README. Se añadieron pruebas de autenticación, aislamiento, duplicados y disponibilidad.
- La compilación del frontend y las pruebas automáticas del backend pasaron. Queda pendiente la comprobación manual de la interfaz y de las rutas en Thunder Client.




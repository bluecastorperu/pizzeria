
const clave = (email, tipo) => `mm:cliente:v1:${encodeURIComponent(email.trim())}:${tipo}`;
export function leerLista(key, inicial = []) {
    try {
        const texto = localStorage.getItem(key);
        if (texto === null) return inicial;
        const datos = JSON.parse(texto);
        return Array.isArray(datos) ? datos : inicial;
    } catch { return inicial; }
}
export function guardarLista(key, datos) {
    try { localStorage.setItem(key, JSON.stringify(datos)); return true; }
    catch { return false; }
}
export function nuevoId() {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
export const precioCLP = valor => Number(valor).toLocaleString('es-CL', { style: 'currency', currency: 'CLP' });
export const fechaCL = valor => new Date(valor).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
export function leerPedidos(email) { return email ? leerLista(clave(email, 'pedidos')) : []; }
export function guardarPedidoLocal(email, resumen) {
    if (!email || !Array.isArray(resumen.productos) || !resumen.productos.length) return false;
    const productos = resumen.productos.map(p => ({ id: p.id, nombre: p.nombre, precio: Number(p.precio), count: Number(p.count) }));
    if (productos.some(p => !p.id || typeof p.nombre !== 'string' || !Number.isFinite(p.precio) || p.precio < 0 || !Number.isInteger(p.count) || p.count < 1)) return false;
    const pedido = { id: nuevoId(), fecha: new Date().toISOString(), productos, cantidad: productos.reduce((s,p)=>s+p.count,0), total: productos.reduce((s,p)=>s+p.count*p.precio,0) };
    return guardarLista(clave(email, 'pedidos'), [pedido, ...leerPedidos(email)].slice(0, 100));
}
export const leerFavoritos = email => email ? leerLista(clave(email, 'favoritos')) : [];
export const guardarFavoritos = (email, ids) => Boolean(email) && guardarLista(clave(email, 'favoritos'), ids);
export function borrarDatosLocales(email) {
    if (!email) return false;
    try { localStorage.removeItem(clave(email,'pedidos')); localStorage.removeItem(clave(email,'favoritos')); return true; }
    catch { return false; }
}

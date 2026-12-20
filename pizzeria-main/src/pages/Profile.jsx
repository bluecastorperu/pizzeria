import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import UserContext from '../context/UserContext';
import { CartContext } from '../context/CartContext';
import { leerPedidos, leerFavoritos, guardarFavoritos, borrarDatosLocales, precioCLP, fechaCL } from '../utilidades/pedidosLocales.jsx';
import '../assets/css/Paneles.css';

const API = 'http://localhost:5001/api/pizzas';
const secciones = [['pedidos','bi-receipt','Mis pedidos'], ['favoritos','bi-heart','Mis favoritos'], ['cuenta','bi-person','Mi cuenta']];


export default function Profile() {
    const { token, email, logout } = useContext(UserContext);
    if (!token) return null; 
    return <PanelCliente key={email} email={email} logout={logout} />;
}


function PanelCliente({ email, logout }) {
    const navigate = useNavigate();
    const { cart, agregarAlCarrito } = useContext(CartContext);
    const [seccion, setSeccion] = useState('pedidos');
    const [pedidos, setPedidos] = useState(() => leerPedidos(email));
    const [favoritos, setFavoritos] = useState(() => leerFavoritos(email));
    const [catalogo, setCatalogo] = useState([]);
    const [carga, setCarga] = useState('cargando');
    const [intento, setIntento] = useState(0);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const [confirmarBorrado, setConfirmarBorrado] = useState(false);
    const [repeticion, setRepeticion] = useState(null);


    useEffect(() => {
        const controller = new AbortController();
        fetch(API, { signal: controller.signal })
            .then(res => { if (!res.ok) throw new Error('API'); return res.json(); })
            .then(data => { if (!Array.isArray(data)) throw new Error('Catálogo'); setCatalogo(data); setCarga('listo'); })
            .catch(err => { if (err.name !== 'AbortError') setCarga('error'); });
        return () => controller.abort();
    }, [intento]);


    const cambiarSeccion = valor => { setSeccion(valor); setMensaje(''); setError(''); setRepeticion(null); setConfirmarBorrado(false); };
    const toggleFavorito = id => {
        const siguiente = favoritos.includes(id) ? favoritos.filter(f => f !== id) : [...favoritos, id];
        if (!guardarFavoritos(email, siguiente)) { setError('No pudimos guardar tus favoritos en este navegador.'); return; }
        setFavoritos(siguiente); setError(''); setMensaje(siguiente.includes(id) ? 'Pizza guardada en favoritos.' : 'Pizza retirada de favoritos.');
    };
    const agregarPizza = (p, mostrarModal = true) => agregarAlCarrito({ id: p.id, nombre: p.name, precio: p.price, img: p.img, count: 1 }, { mostrarModal });
    const prepararRepeticion = pedido => {
        setError(''); setMensaje('');
        const productos = pedido.productos.map(p => ({ anterior: p, actual: catalogo.find(c => c.id === p.id) }));
        if (productos.some(p => !p.actual || !Number.isInteger(p.anterior.count) || p.anterior.count < 1 || p.anterior.count > 100 || !Number.isFinite(Number(p.actual.price)))) {
            setRepeticion(null); setError('No se puede repetir este pedido completo: hay productos no disponibles o cantidades no válidas. Puedes elegirlos desde la carta.'); return;
        }
        setRepeticion({ productos, total: productos.reduce((s,p) => s + Number(p.actual.price) * p.anterior.count, 0) });
    };
    const repetir = () => {
        if (!repeticion) return;
        if (repeticion.productos.some(({actual}) => cart.some(p => p.id === actual.id && Number(p.precio) !== Number(actual.price)))) {
            setError('Hay una pizza de este pedido en tu carrito con un precio anterior. Retírala del carrito antes de repetir el pedido.');
            return;
        }
        repeticion.productos.forEach(p => { for (let i=0; i<p.anterior.count; i++) agregarPizza(p.actual, false); });
        setRepeticion(null); navigate('/carrito');
    };
    const eliminarLocales = () => {
        if (!borrarDatosLocales(email)) { setError('No pudimos borrar los datos locales.'); return; }
        setPedidos([]); setFavoritos([]); setConfirmarBorrado(false); setError(''); setMensaje('Tus pedidos de demostración y favoritos locales se han borrado.');
    };
    const salir = () => { logout(); navigate('/login', { replace:true }); };

    return <main className="mm-panel">
        <header className="mm-panel-header">
            <div className="mm-panel-avatar"><i className="bi bi-person" aria-hidden="true" /></div>
            <div><p className="mm-panel-eyebrow">Mamma Mia! / Mi cuenta</p><h1>¡Qué gusto tenerte aquí!</h1><p>Consulta tus pedidos y guarda tus pizzas favoritas.</p></div>
            <Link to="/" className="mm-panel-btn mm-panel-secondary">Ver la carta</Link>
        </header>
        <div className="mm-panel-layout">
            <nav className="mm-panel-nav" aria-label="Secciones de mi cuenta">
                {secciones.map(([id,icono,texto]) => <button type="button" key={id} aria-pressed={seccion===id} onClick={()=>cambiarSeccion(id)}><i className={`bi ${icono}`} aria-hidden="true" />{texto}</button>)}
                <button type="button" onClick={salir}><i className="bi bi-box-arrow-right" aria-hidden="true" />Cerrar sesión</button>
            </nav>
            <section className="mm-panel-card" aria-labelledby="titulo-cliente">
                <h2 id="titulo-cliente">{secciones.find(s=>s[0]===seccion)[2]}</h2>
                {mensaje && <p className="mm-panel-success" role="status">{mensaje}</p>}
                {error && <p className="mm-panel-error" role="alert">{error}</p>}
                {seccion==='pedidos' && <>
                    <p className="mm-panel-note">Historial de demostración guardado en este navegador, a partir de los nuevos pedidos confirmados. No es un comprobante de pago ni un historial del servidor.</p>
                    {pedidos.length===0 ? <div className="mm-panel-empty"><i className="bi bi-bag" aria-hidden="true"/><h3>Aún no tienes pedidos guardados</h3><p>Cuando confirmes tu próxima compra, aparecerá aquí.</p><Link className="mm-panel-btn" to="/">Elegir mis pizzas</Link></div> : pedidos.map(p => <article key={p.id} className="mm-panel-order">
                        <div className="mm-panel-between"><div><h3>Pedido de demostración</h3><p>{fechaCL(p.fecha)} · {p.cantidad} {p.cantidad===1?'pizza':'pizzas'}</p></div><span className="mm-panel-status">Confirmado</span></div>
                        <details><summary>Ver detalle del pedido</summary><ul className="mm-panel-list">{p.productos.map(item=><li key={item.id}><span>{item.count} × {item.nombre} <small>({precioCLP(item.precio)} c/u)</small></span><strong>{precioCLP(item.count*item.precio)}</strong></li>)}</ul></details>
                        <div className="mm-panel-between"><strong>Total: {precioCLP(p.total)}</strong><button className="mm-panel-btn mm-panel-secondary" disabled={carga!=='listo'} onClick={()=>prepararRepeticion(p)}>Volver a pedir</button></div>
                    </article>)}
                    {carga==='cargando' && pedidos.length>0 && <p role="status">Consultando el catálogo actual…</p>}
                    {carga==='error' && pedidos.length>0 && <p>No pudimos consultar los precios actuales. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{setCarga('cargando');setIntento(n=>n+1);}}>Reintentar</button></p>}
                    {repeticion && <div className="mm-panel-note"><h3>Repetir con los precios actuales</h3><ul className="mm-panel-list">{repeticion.productos.map(({actual,anterior})=><li key={actual.id}><span>{anterior.count} × {actual.name}</span><strong>{precioCLP(actual.price*anterior.count)}</strong></li>)}</ul><p>Se añadirán {precioCLP(repeticion.total)} en productos a tu carrito actual. Podrás revisarlos antes de confirmar.</p><div className="mm-panel-actions"><button className="mm-panel-btn" onClick={repetir}>Añadir al carrito</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>setRepeticion(null)}>Cancelar</button></div></div>}
                </>}
                {seccion==='favoritos' && <>
                    <p>Marca las pizzas que más te gustan. Tus preferencias se guardan en este navegador.</p>
                    {carga==='cargando' && <p role="status">Cargando pizzas…</p>}
                    {carga==='error' && <div className="mm-panel-error">No pudimos cargar el catálogo. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{setCarga('cargando');setIntento(n=>n+1);}}>Reintentar</button></div>}
                    {carga==='listo' && <div className="mm-panel-products">{[...catalogo].sort((a,b)=>Number(favoritos.includes(b.id))-Number(favoritos.includes(a.id))).map(p=><article className="mm-panel-product" key={p.id}><img src={p.img} alt={`Pizza ${p.name}`} loading="lazy"/><h3>{p.name}</h3><strong>{precioCLP(p.price)}</strong><button className="mm-panel-btn mm-panel-secondary" aria-pressed={favoritos.includes(p.id)} onClick={()=>toggleFavorito(p.id)}><i className={`bi bi-heart${favoritos.includes(p.id)?'-fill':''}`} aria-hidden="true"/>{favoritos.includes(p.id)?'Guardada en favoritos':'Guardar en favoritos'}</button><button className="mm-panel-btn" onClick={()=>{agregarPizza(p);setMensaje(`${p.name}: agregada al carrito.`);}}>Añadir al carrito</button></article>)}</div>}
                </>}
                {seccion==='cuenta' && <>
                    <div className="mm-panel-note"><strong>Correo electrónico de la sesión</strong><p>{email || 'No disponible'}</p></div>
                    <p>El inicio de sesión utiliza la API actual. Los pedidos y favoritos locales no se sincronizan con otros dispositivos. No guardamos contraseñas ni tokens en estos registros.</p>
                    <h3>Datos de demostración</h3><p>Si utilizas un equipo compartido, puedes eliminar los pedidos y favoritos guardados para esta cuenta en este navegador.</p>
                    {confirmarBorrado ? <div className="mm-panel-note"><p>¿Eliminar los pedidos y favoritos locales? Esta acción no se puede deshacer.</p><div className="mm-panel-actions"><button className="mm-panel-btn mm-panel-danger" onClick={eliminarLocales}>Sí, eliminar</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>setConfirmarBorrado(false)}>Cancelar</button></div></div> : <button className="mm-panel-btn mm-panel-secondary" onClick={()=>setConfirmarBorrado(true)}>Borrar mis datos locales</button>}
                </>}
            </section>
        </div>
        <aside className="mm-panel-demo-link"><p><strong>Prototipo</strong> existe una vista independiente de administración con datos ficticios. No concede permisos administrativos.</p><Link className="mm-panel-btn mm-panel-secondary" to="/admin">Ver administración de demostración</Link></aside>
    </main>;
}

import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import UserContext from '../context/UserContext';
import { CartContext } from '../context/CartContext';
import { precioCLP, fechaCL } from '../utilidades/pedidosLocales.jsx';
import { imagenPizza } from '../utilidades/imagenPizza';
import { useFavoritos } from '../context/FavoritosContext';
import BotonFavorito from '../components/BotonFavorito';
import '../assets/css/Paneles.css';

const API = 'http://localhost:5001/api/pizzas';
const API_PEDIDOS = 'http://localhost:5001/api/orders';
const secciones = [['pedidos','bi-receipt','Mis pedidos'], ['favoritos','bi-heart','Mis favoritos'], ['cuenta','bi-person','Mi cuenta']];
const estadosPedido = { confirmed: 'Confirmado', preparing: 'En preparación', completed: 'Completado', cancelled: 'Cancelado' };


export default function Profile() {
    const { token, email, logout } = useContext(UserContext);
    if (!token) return null; 
    return <PanelCliente key={email} email={email} token={token} logout={logout} />;
}


function PanelCliente({ email, token, logout }) {
    const navigate = useNavigate();
    const { cart, agregarAlCarrito } = useContext(CartContext);
    const [seccion, setSeccion] = useState('pedidos');
    const [pedidos, setPedidos] = useState([]);
    const [cargaPedidos, setCargaPedidos] = useState('cargando');
    const [intentoPedidos, setIntentoPedidos] = useState(0);
    const { favoritos, estado: estadoFavoritos, error: errorFavoritos, ocupado: favoritosOcupados, alternar, cargar: cargarFavoritos } = useFavoritos();
    const [catalogo, setCatalogo] = useState([]);
    const [carga, setCarga] = useState('cargando');
    const [intento, setIntento] = useState(0);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const [repeticion, setRepeticion] = useState(null);
    const [passwordActual, setPasswordActual] = useState('');
    const [passwordNueva, setPasswordNueva] = useState('');
    const [confirmacionPassword, setConfirmacionPassword] = useState('');
    const [cambiandoPassword, setCambiandoPassword] = useState(false);


    useEffect(() => {
        const controller = new AbortController();
        fetch(API, { signal: controller.signal })
            .then(res => { if (!res.ok) throw new Error('API'); return res.json(); })
            .then(data => { if (!Array.isArray(data)) throw new Error('Catálogo'); setCatalogo(data); setCarga('listo'); })
            .catch(err => { if (err.name !== 'AbortError') setCarga('error'); });
        return () => controller.abort();
    }, [intento]);

    useEffect(() => {
        const controller = new AbortController();
        fetch(API_PEDIDOS, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
            .then(res => {
                if (res.status === 401) throw new Error('sesion');
                if (!res.ok) throw new Error('pedidos');
                return res.json();
            })
            .then(data => {
                if (!Array.isArray(data)) throw new Error('pedidos');
                setPedidos(data);
                setCargaPedidos('listo');
            })
            .catch(err => {
                if (err.name !== 'AbortError') setCargaPedidos(err.message === 'sesion' ? 'sesion' : 'error');
            });
        return () => controller.abort();
    }, [token, intentoPedidos]);


    const cambiarSeccion = valor => {
        setSeccion(valor);
        setMensaje('');
        setError('');
        setRepeticion(null);
        setPasswordActual('');
        setPasswordNueva('');
        setConfirmacionPassword('');
    };
    const agregarPizza = (p, mostrarModal = true) => agregarAlCarrito({ id: p.id, nombre: p.name, precio: p.price, img: imagenPizza(p.img), count: 1 }, { mostrarModal });
    const prepararRepeticion = pedido => {
        setError(''); setMensaje('');
        const productos = pedido.items.map(p => ({ anterior: { id: p.pizza_id, count: p.quantity }, actual: catalogo.find(c => c.id === p.pizza_id) }));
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
    const cambiarPassword = async evento => {
        evento.preventDefault();
        if (cambiandoPassword) return;
        setMensaje('');
        setError('');
        if (passwordNueva !== confirmacionPassword) {
            setError('La nueva contraseña y su confirmación no coinciden.');
            return;
        }

        setCambiandoPassword(true);
        try {
            const respuesta = await fetch('http://localhost:5001/api/auth/password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ currentPassword: passwordActual, newPassword: passwordNueva })
            });
            const datos = await respuesta.json();
            if (!respuesta.ok) throw new Error(datos.error || 'No se pudo actualizar la contraseña.');
            setPasswordActual('');
            setPasswordNueva('');
            setConfirmacionPassword('');
            setMensaje('Tu contraseña se actualizó correctamente.');
        } catch (e) {
            setError(e.message || 'No se pudo actualizar la contraseña.');
        } finally {
            setCambiandoPassword(false);
        }
    };

    return <main className="mm-panel mm-panel-cliente">
        <header className="mm-panel-header">
            <div className="mm-panel-avatar"><i className="bi bi-person" aria-hidden="true" /></div>
            <div><p className="mm-panel-eyebrow">Mamma Mia! / Mi cuenta</p><h1>¡Qué gusto tenerte aquí!</h1><p>Consulta tus pedidos y guarda tus pizzas favoritas.</p></div>
            <Link to="/" className="mm-panel-btn mm-panel-secondary">Ver la carta</Link>
        </header>
        <div className="mm-panel-layout">
            <nav className="mm-panel-nav" aria-label="Secciones de mi cuenta">
                {secciones.map(([id,icono,texto]) => <button type="button" key={id} aria-pressed={seccion===id} onClick={()=>cambiarSeccion(id)}><i className={`bi ${icono}`} aria-hidden="true" />{texto}</button>)}
            </nav>
            <section className="mm-panel-card" aria-labelledby="titulo-cliente">
                <h2 id="titulo-cliente">{secciones.find(s=>s[0]===seccion)[2]}</h2>
                {mensaje && <p className="mm-panel-success" role="status">{mensaje}</p>}
                {error && <p className="mm-panel-error" role="alert">{error}</p>}
                {seccion==='pedidos' && <>
                    <p className="mm-panel-note">Tus pedidos confirmados se consultan desde tu cuenta. La confirmación del pedido no representa un cobro.</p>
                    {cargaPedidos==='cargando' && <p role="status">Cargando tus pedidos…</p>}
                    {cargaPedidos==='sesion' && <div role="alert">Tu sesión venció. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{logout(); navigate('/login');}}>Iniciar sesión nuevamente</button></div>}
                    {cargaPedidos==='error' && <div role="alert">No pudimos cargar tus pedidos. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{setCargaPedidos('cargando');setIntentoPedidos(n=>n+1);}}>Reintentar</button></div>}
                    {cargaPedidos==='listo' && (pedidos.length===0 ? <div className="mm-panel-empty"><i className="bi bi-bag" aria-hidden="true"/><h3>Aún no tienes pedidos guardados</h3><p>Cuando confirmes tu próxima compra, aparecerá aquí.</p><Link className="mm-panel-btn" to="/">Elegir mis pizzas</Link></div> : pedidos.map(p => <article key={p.id} className="mm-panel-order">
                        <div className="mm-panel-between"><div><h3>Pedido #{p.id}</h3><p>{fechaCL(p.created_at)} · {p.quantity} {p.quantity===1?'pizza':'pizzas'}</p></div><span className="mm-panel-status">{estadosPedido[p.status] || p.status}</span></div>
                        <details><summary>Ver detalle del pedido</summary><ul className="mm-panel-list">{p.items.map(item=><li key={item.pizza_id}><span>{item.quantity} × {item.name} <small>({precioCLP(item.unit_price)} c/u)</small></span><strong>{precioCLP(item.quantity*item.unit_price)}</strong></li>)}</ul></details>
                        <div className="mm-panel-between"><strong>Total: {precioCLP(p.total)}</strong><button className="mm-panel-btn mm-panel-secondary" disabled={carga!=='listo'} onClick={()=>prepararRepeticion(p)}>Volver a pedir</button></div>
                    </article>))}
                    {carga==='cargando' && pedidos.length>0 && <p role="status">Consultando el catálogo actual…</p>}
                    {carga==='error' && pedidos.length>0 && <p>No pudimos consultar los precios actuales. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{setCarga('cargando');setIntento(n=>n+1);}}>Reintentar</button></p>}
                    {repeticion && <div className="mm-panel-note"><h3>Repetir con los precios actuales</h3><ul className="mm-panel-list">{repeticion.productos.map(({actual,anterior})=><li key={actual.id}><span>{anterior.count} × {actual.name}</span><strong>{precioCLP(actual.price*anterior.count)}</strong></li>)}</ul><p>Se añadirán {precioCLP(repeticion.total)} en productos a tu carrito actual. Podrás revisarlos antes de confirmar.</p><div className="mm-panel-actions"><button className="mm-panel-btn" onClick={repetir}>Añadir al carrito</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>setRepeticion(null)}>Cancelar</button></div></div>}
                </>}
                {seccion==='favoritos' && <>
                    <p>Tus favoritos se guardan en tu cuenta y están disponibles en otros dispositivos.</p>
                    {estadoFavoritos==='cargando' && <p role="status">Cargando favoritos…</p>}
                    {errorFavoritos && <div className="mm-panel-error" role="alert">{errorFavoritos} {estadoFavoritos==='error' && <button className="mm-panel-btn mm-panel-secondary" onClick={()=>cargarFavoritos()}>Reintentar</button>}</div>}
                    {carga==='cargando' && <p role="status">Cargando pizzas…</p>}
                    {carga==='error' && <div className="mm-panel-error">No pudimos cargar el catálogo. <button className="mm-panel-btn mm-panel-secondary" onClick={()=>{setCarga('cargando');setIntento(n=>n+1);}}>Reintentar</button></div>}
                    {carga==='listo' && estadoFavoritos==='listo' && <>
                        {favoritos.length === 0 && <div className="mm-panel-empty"><p>Aún no tienes pizzas favoritas.</p><Link className="mm-panel-btn" to="/">Ver la carta</Link></div>}
                        <div className="mm-panel-products">{catalogo.filter(p=>favoritos.includes(p.id)).map(p=><article className="mm-panel-product" key={p.id}><img src={imagenPizza(p.img)} alt={`Pizza ${p.name}`} loading="lazy"/><h3>{p.name}</h3><strong>{precioCLP(p.price)}</strong><BotonFavorito id={p.id} nombre={p.name} /><button className="mm-panel-btn" onClick={()=>{agregarPizza(p);setMensaje(`${p.name}: agregada al carrito.`);}}>Añadir al carrito</button></article>)}</div>
                        {favoritos.filter(id=>!catalogo.some(p=>p.id===id)).map(id=><div className="mm-panel-note" key={id}><p>La pizza {id} ya no está disponible.</p><button className="mm-panel-btn mm-panel-secondary" disabled={favoritosOcupados} onClick={()=>alternar(id)}>Quitar de favoritos</button></div>)}
                    </>}
                </>}
                {seccion==='cuenta' && <>
                    <div className="mm-panel-note"><strong>Correo electrónico de la sesión</strong><p>{email || 'No disponible'}</p></div>
                    <p>Tus pedidos y favoritos están asociados a tu cuenta.</p>
                    <form className="mm-panel-form" onSubmit={cambiarPassword} aria-busy={cambiandoPassword}>
                        <h3>Cambiar contraseña</h3>
                        <label className="mm-panel-field" htmlFor="password-actual">
                            Contraseña actual
                            <input id="password-actual" type="password" autoComplete="current-password"
                                value={passwordActual} onChange={evento=>setPasswordActual(evento.target.value)}
                                required disabled={cambiandoPassword} />
                        </label>
                        <label className="mm-panel-field" htmlFor="password-nueva">
                            Nueva contraseña
                            <input id="password-nueva" type="password" autoComplete="new-password"
                                value={passwordNueva} onChange={evento=>setPasswordNueva(evento.target.value)}
                                minLength={8} required disabled={cambiandoPassword} />
                        </label>
                        <label className="mm-panel-field" htmlFor="password-confirmacion">
                            Confirmar nueva contraseña
                            <input id="password-confirmacion" type="password" autoComplete="new-password"
                                value={confirmacionPassword} onChange={evento=>setConfirmacionPassword(evento.target.value)}
                                minLength={8} required disabled={cambiandoPassword} />
                        </label>
                        <button className="mm-panel-btn" type="submit" disabled={cambiandoPassword}>
                            {cambiandoPassword ? 'Actualizando…' : 'Actualizar contraseña'}
                        </button>
                    </form>
                </>}
            </section>
        </div>
    </main>;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogo } from '../utilidades/catalogo.jsx';
import { leerLista, guardarLista, nuevoId, precioCLP } from '../utilidades/pedidosLocales.jsx';
import '../assets/css/Paneles.css';


const CLAVE_PRODUCTOS = 'mm:admin-demo:v1:productos';
const CLAVE_PEDIDOS = 'mm:admin-demo:v1:pedidos';
const estados = ['Pendiente','En preparación','Listo','Entregado','Cancelado'];
const inicialPedidos = [
    { id:'D-001', cliente:'Cliente ficticio A', estado:'Pendiente', productos:[{nombre:'Española', count:1, precio:7250},{nombre:'Salame',count:1,precio:5990}] },
    { id:'D-002', cliente:'Cliente ficticio B', estado:'En preparación', productos:[{nombre:'Napolitana',count:2,precio:5950}] },
    { id:'D-003', cliente:'Cliente ficticio C', estado:'Entregado', productos:[{nombre:'Bacon',count:1,precio:6450}] },
];


const totalPedido = p => p.productos.reduce((s,i)=>s+i.precio*i.count,0);
const formularioVacio = { nombre:'', precio:'', disponible:true };
const secciones = [['resumen','bi-grid','Resumen'],['pedidos','bi-receipt','Pedidos'],['productos','bi-shop','Productos']];



export default function Admin() {
    const [seccion,setSeccion] = useState('resumen');
    const [productos,setProductos] = useState(()=>leerLista(CLAVE_PRODUCTOS,catalogo));
    const [pedidos,setPedidos] = useState(()=>leerLista(CLAVE_PEDIDOS,inicialPedidos));
    const [filtro,setFiltro] = useState('Todos');
    const [busqueda,setBusqueda] = useState('');
    const [editando,setEditando] = useState(null);
    const [form,setForm] = useState(formularioVacio);
    const [mostrarForm,setMostrarForm] = useState(false);
    const [mensaje,setMensaje] = useState('');
    const [error,setError] = useState('');
    const [reiniciar,setReiniciar] = useState(false);
    const [nuevoPedido,setNuevoPedido] = useState(false);
    const [productoPedido,setProductoPedido] = useState('');
    const [cantidadPedido,setCantidadPedido] = useState('1');
    const cambiarSeccion = s => { setSeccion(s); setMensaje(''); setError(''); setMostrarForm(false); setNuevoPedido(false); setReiniciar(false); };
    const guardarProductos = lista => { if(!guardarLista(CLAVE_PRODUCTOS,lista)){setError('No fue posible guardar los cambios locales.');return false;} setProductos(lista);return true; };
    const guardarPedidos = lista => { if(!guardarLista(CLAVE_PEDIDOS,lista)){setError('No fue posible guardar los cambios locales.');return false;} setPedidos(lista);return true; };
    const cambioEstado = (id,estado) => { if(!estados.includes(estado)) return; setError('');if(guardarPedidos(pedidos.map(p=>p.id===id?{...p,estado}:p))) setMensaje(`Estado de ${id} actualizado a ${estado}.`); };
    const comenzarEdicion = producto => { setError('');setMensaje('');setEditando(producto?.id ?? null);setForm(producto?{nombre:producto.nombre,precio:String(producto.precio),disponible:producto.disponible}:formularioVacio);setMostrarForm(true); };
    const guardarProducto = e => {
        e.preventDefault();setError('');setMensaje('');
        const nombre=form.nombre.trim(), precio=Number(form.precio);
        if(!nombre || form.precio.trim()==='' || !Number.isSafeInteger(precio) || precio<1){setError('Ingresa un nombre y un precio entero mayor que cero.');return;}
        if(productos.some(p=>p.id!==editando&&p.nombre.toLowerCase()===nombre.toLowerCase())){setError('Ya existe una pizza con ese nombre.');return;}
        const p={id:editando??nuevoId(),nombre,precio,disponible:form.disponible};
        if(guardarProductos(editando?productos.map(x=>x.id===editando?p:x):[...productos,p])){setMostrarForm(false);setMensaje('Producto guardado en el catálogo de demostración.');}
    };



    const cambiarDisponibilidad = p => { setError('');if(guardarProductos(productos.map(x=>x.id===p.id?{...x,disponible:!x.disponible}:x)))setMensaje(`${p.nombre}: ${p.disponible?'desactivada':'activada'} en la demostración.`); };
    const crearPedido = e => { e.preventDefault();setError('');const p=productos.find(x=>x.id===productoPedido&&x.disponible);const count=Number(cantidadPedido);if(!p||!Number.isInteger(count)||count<1||count>99){setError('Elige una pizza disponible y entre 1 y 99 unidades.');return;}const pedido={id:`D-${nuevoId().slice(0,8)}`,cliente:'Cliente ficticio',estado:'Pendiente',productos:[{nombre:p.nombre,precio:p.precio,count}]};if(guardarPedidos([pedido,...pedidos])){setNuevoPedido(false);setFiltro('Todos');setMensaje('Pedido ficticio creado.');} };
    const reset = () => { setError('');try { localStorage.removeItem(CLAVE_PRODUCTOS);localStorage.removeItem(CLAVE_PEDIDOS);setProductos(catalogo);setPedidos(inicialPedidos);setReiniciar(false);setMostrarForm(false);setNuevoPedido(false);setMensaje('Datos ficticios restaurados.'); } catch {setError('No se pudieron restaurar los datos.');} };
    const activos=productos.filter(p=>p.disponible).length;
    const ventas=pedidos.filter(p=>p.estado==='Entregado').reduce((s,p)=>s+totalPedido(p),0);
    const abiertos=pedidos.filter(p=>['Pendiente','En preparación','Listo'].includes(p.estado)).length;
    const metricas=[['Pedidos simulados',pedidos.length,'bi-receipt'],['Pedidos abiertos',abiertos,'bi-clock'],['Ventas entregadas simuladas',precioCLP(ventas),'bi-cash'],['Productos disponibles',activos,'bi-shop']];



    return <main className="mm-panel">

        <header className="mm-panel-header"><div className="mm-panel-avatar"><i className="bi bi-speedometer2" aria-hidden="true"/></div><div><p className="mm-panel-eyebrow">Mamma Mia! / Administración</p><h1>Panel de administración</h1><p>Gestiona el catálogo y los pedidos de ejemplo.</p></div><Link to="/" className="mm-panel-btn mm-panel-secondary">Volver a la tienda</Link></header>
        <div className="mm-panel-note" role="note"><strong>Modo demostración · sin permisos reales</strong><p>Todos los pedidos son ficticios y el catálogo es una copia independiente. Los cambios se guardan solo en este navegador. No afectan la tienda ni acceden a datos de clientes.</p></div>
        <div className="mm-panel-layout"><nav className="mm-panel-nav" aria-label="Secciones administrativas">{secciones.map(([id,icono,texto])=><button type="button" key={id} aria-pressed={seccion===id} onClick={()=>cambiarSeccion(id)}><i className={`bi ${icono}`} aria-hidden="true"/>{texto}</button>)}</nav>
        <section className="mm-panel-card" aria-labelledby="titulo-admin"><h2 id="titulo-admin">{secciones.find(s=>s[0]===seccion)[2]}</h2>
            {mensaje&&<p className="mm-panel-success" role="status">{mensaje}</p>}{error&&<p className="mm-panel-error" role="alert">{error}</p>}
            {seccion==='resumen'&&<><div className="mm-panel-metrics">{metricas.map(([label,valor,icono])=><div key={label} className="mm-panel-metric"><i className={`bi ${icono}`} aria-hidden="true"/><p>{label}</p><strong>{valor}</strong></div>)}</div><h3>Pedidos por estado</h3><ul className="mm-panel-list">{estados.map(estado=><li key={estado}><span>{estado}</span><strong>{pedidos.filter(p=>p.estado===estado).length}</strong></li>)}</ul><div className="mm-panel-actions"><button className="mm-panel-btn" onClick={()=>cambiarSeccion('pedidos')}>Gestionar pedidos</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>cambiarSeccion('productos')}>Gestionar productos</button></div></>}
            {seccion==='pedidos'&&<><div className="mm-panel-between"><label className="mm-panel-field">Filtrar por estado<select value={filtro} onChange={e=>setFiltro(e.target.value)}>{['Todos',...estados].map(s=><option key={s}>{s}</option>)}</select></label><button className="mm-panel-btn" onClick={()=>{setNuevoPedido(!nuevoPedido);setError('');}}>Crear pedido de prueba</button></div>
                {nuevoPedido&&<form className="mm-panel-form" onSubmit={crearPedido}><h3>Nuevo pedido ficticio</h3><label className="mm-panel-field">Pizza<select required value={productoPedido} onChange={e=>setProductoPedido(e.target.value)}><option value="">Seleccionar pizza</option>{productos.filter(p=>p.disponible).map(p=><option key={p.id} value={p.id}>{p.nombre} · {precioCLP(p.precio)}</option>)}</select></label><label className="mm-panel-field">Cantidad<input type="number" min="1" max="99" required value={cantidadPedido} onChange={e=>setCantidadPedido(e.target.value)}/></label><div className="mm-panel-actions"><button type="submit" className="mm-panel-btn">Crear pedido</button><button type="button" className="mm-panel-btn mm-panel-secondary" onClick={()=>setNuevoPedido(false)}>Cancelar</button></div></form>}
                {pedidos.filter(p=>filtro==='Todos'||p.estado===filtro).length===0&&<p>No hay pedidos con ese estado.</p>}
                {pedidos.filter(p=>filtro==='Todos'||p.estado===filtro).map(p=><article className="mm-panel-order" key={p.id}><div className="mm-panel-between"><div><h3>{p.id}</h3><p>{p.cliente}</p></div><strong>{precioCLP(totalPedido(p))}</strong></div><details><summary>Ver productos</summary><ul className="mm-panel-list">{p.productos.map((x,i)=><li key={i}><span>{x.count} × {x.nombre}</span><strong>{precioCLP(x.count*x.precio)}</strong></li>)}</ul></details><label className="mm-panel-field">Estado del pedido {p.id}<select value={p.estado} onChange={e=>cambioEstado(p.id,e.target.value)}>{estados.map(s=><option key={s}>{s}</option>)}</select></label></article>)}
            </>}
            {seccion==='productos'&&<><div className="mm-panel-between"><label className="mm-panel-field">Buscar pizza<input type="search" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Nombre de la pizza"/></label><button className="mm-panel-btn" onClick={()=>comenzarEdicion(null)}>Agregar pizza</button></div>
                {mostrarForm&&<form className="mm-panel-form" onSubmit={guardarProducto}><h3>{editando?'Editar pizza':'Nueva pizza'}</h3><label className="mm-panel-field">Nombre<input required maxLength={80} value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})}/></label><label className="mm-panel-field">Precio en pesos chilenos<input required type="number" min="1" step="1" value={form.precio} onChange={e=>setForm({...form,precio:e.target.value})}/></label><label className="mm-panel-check"><input type="checkbox" checked={form.disponible} onChange={e=>setForm({...form,disponible:e.target.checked})}/> Disponible</label><div className="mm-panel-actions"><button className="mm-panel-btn" type="submit">Guardar pizza</button><button className="mm-panel-btn mm-panel-secondary" type="button" onClick={()=>setMostrarForm(false)}>Cancelar</button></div></form>}
                {productos.filter(p=>p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())).length===0&&<p>No encontramos pizzas con ese nombre.</p>}
                {productos.filter(p=>p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())).map(p=><article className="mm-panel-order" key={p.id}><div className="mm-panel-between"><div><h3 className="mm-panel-cap">{p.nombre}</h3><strong>{precioCLP(p.precio)}</strong></div><span className={`mm-panel-status ${p.disponible?'':'mm-panel-inactive'}`}>{p.disponible?'Disponible':'Desactivada'}</span></div><div className="mm-panel-actions"><button className="mm-panel-btn mm-panel-secondary" onClick={()=>comenzarEdicion(p)}>Editar</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>cambiarDisponibilidad(p)}>{p.disponible?'Desactivar':'Activar'}</button></div></article>)}
            </>}
        </section></div>
        <aside className="mm-panel-demo-link"><p>Restablece únicamente los datos del panel administrativo de demostración.</p>{reiniciar?<div className="mm-panel-actions"><button className="mm-panel-btn mm-panel-danger" onClick={reset}>Confirmar restablecimiento</button><button className="mm-panel-btn mm-panel-secondary" onClick={()=>setReiniciar(false)}>Cancelar</button></div>:<button className="mm-panel-btn mm-panel-secondary" onClick={()=>setReiniciar(true)}>Restablecer demostración</button>}</aside>
    </main>;
}

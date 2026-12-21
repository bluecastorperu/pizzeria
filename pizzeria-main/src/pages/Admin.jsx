import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import UserContext from '../context/UserContext';
import { precioCLP } from '../utilidades/pedidosLocales.jsx';
import '../assets/css/Paneles.css';

const API = 'http://localhost:5001/api';
const formularioVacio = { name: '', desc: '', img: '', price: '', ingredients: [] };

export default function Admin() {
    const { token } = useContext(UserContext);
    const [seccion, setSeccion] = useState('pizzas');
    const [pizzas, setPizzas] = useState([]);
    const [ingredientes, setIngredientes] = useState([]);
    const [carga, setCarga] = useState('cargando');
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [form, setForm] = useState(formularioVacio);
    const [editando, setEditando] = useState(null);
    const [mostrarForm, setMostrarForm] = useState(false);
    const [imagen, setImagen] = useState(null);
    const dialogo = useRef(null);
    const [ingrediente, setIngrediente] = useState('');
    const [confirmacion, setConfirmacion] = useState(null);

    const solicitar = useCallback(async (ruta, options = {}) => {
        const respuesta = await fetch(`${API}${ruta}`, {
            ...options,
            headers: { Authorization: `Bearer ${token}`, ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) }
        });
        const datos = await respuesta.json();
        if (!respuesta.ok) {
            if (respuesta.status === 401) throw new Error('Tu sesión venció. Inicia sesión nuevamente.');
            if (respuesta.status === 403) throw new Error('Tu cuenta no tiene permisos de administración.');
            throw new Error(datos.error || 'No se pudo completar la operación.');
        }
        return datos;
    }, [token]);

    const cargar = useCallback(async () => {
        setCarga('cargando');
        setError('');
        try {
            const [productos, lista] = await Promise.all([solicitar('/pizzas/admin'), solicitar('/ingredients')]);
            if (!Array.isArray(productos) || !Array.isArray(lista)) throw new Error('La respuesta del servidor no es válida.');
            setPizzas(productos);
            setIngredientes(lista);
            setCarga('listo');
        } catch (e) {
            setError(e.message || 'No se pudo conectar con el servidor.');
            setCarga('error');
        }
    }, [solicitar]);

    useEffect(() => { cargar(); }, [cargar]);
    useEffect(() => {
        if (!mostrarForm) return;
        const elemento = dialogo.current;
        elemento.showModal();
        return () => elemento.close();
    }, [mostrarForm]);

    const ejecutar = async (accion, texto, alGuardar) => {
        setOcupado(true);
        setError('');
        setMensaje('');
        try {
            await accion();
            alGuardar?.();
            setMensaje(texto);
            await cargar();
        } catch (e) {
            setError(e.message || 'No se pudo conectar con el servidor.');
        } finally {
            setOcupado(false);
        }
    };

    const editar = pizza => {
        setEditando(pizza?.id || null);
        setForm(pizza ? { name: pizza.name, desc: pizza.desc, img: pizza.img, price: String(pizza.price), ingredients: pizza.ingredients } : formularioVacio);
        setImagen(null);
        setMostrarForm(true);
        setMensaje('');
        setError('');
    };

    const guardar = e => {
        e.preventDefault();
        const price = Number(form.price);
        if (!Number.isInteger(price) || price < 1 || price > 2147483647 || !form.ingredients.length) {
            setError('Ingresa un precio válido y selecciona al menos un ingrediente.');
            return;
        }
        if (imagen && imagen.size > 3 * 1024 * 1024) {
            setError('La imagen debe pesar como máximo 3 MB.');
            return;
        }
        let body = JSON.stringify({ ...form, price });
        if (imagen) {
            body = new FormData();
            body.append('name', form.name);
            body.append('desc', form.desc);
            body.append('img', form.img);
            body.append('price', String(price));
            body.append('ingredients', JSON.stringify(form.ingredients));
            body.append('imagen', imagen);
        }
        ejecutar(
            () => solicitar(editando ? `/pizzas/${encodeURIComponent(editando)}` : '/pizzas', {
                method: editando ? 'PUT' : 'POST',
                body
            }),
            'Pizza guardada correctamente.',
            () => setMostrarForm(false)
        );
    };

    const cambiarIngrediente = nombre => setForm(actual => ({
        ...actual,
        ingredients: actual.ingredients.includes(nombre)
            ? actual.ingredients.filter(i => i !== nombre)
            : [...actual.ingredients, nombre]
    }));

    const crearIngrediente = e => {
        e.preventDefault();
        ejecutar(() => solicitar('/ingredients', { method: 'POST', body: JSON.stringify({ name: ingrediente }) }),
            'Ingrediente creado correctamente.', () => setIngrediente(''));
    };

    const confirmar = () => {
        const actual = confirmacion;
        if (actual.tipo === 'pizza') {
            const accion = actual.available ? 'desactivar' : 'activar';
            ejecutar(() => solicitar(`/pizzas/${encodeURIComponent(actual.id)}/${accion}`, { method: 'PATCH' }),
                actual.available ? 'Pizza desactivada.' : 'Pizza activada.', () => setConfirmacion(null));
        } else {
            ejecutar(() => solicitar(`/ingredients/${actual.id}`, { method: 'DELETE' }),
                'Ingrediente eliminado.', () => setConfirmacion(null));
        }
    };

    return <main className="mm-panel mm-panel-admin">
        <header className="mm-panel-header">
            <div className="mm-panel-avatar"><i className="bi bi-speedometer2" aria-hidden="true" /></div>
            <div><p className="mm-panel-eyebrow">Mamma Mia! / Administración</p><h1>Panel de administración</h1><p>Gestiona las pizzas y los ingredientes de la tienda.</p></div>
            <Link to="/" className="mm-panel-btn mm-panel-secondary">Volver a la tienda</Link>
        </header>
        <div className="mm-panel-layout">
            <nav className="mm-panel-nav" aria-label="Secciones administrativas">
                <button aria-pressed={seccion === 'pizzas'} onClick={() => { setSeccion('pizzas'); setConfirmacion(null); }}><i className="bi bi-shop" aria-hidden="true" />Pizzas</button>
                <button aria-pressed={seccion === 'ingredientes'} onClick={() => { setSeccion('ingredientes'); setConfirmacion(null); }}><i className="bi bi-list" aria-hidden="true" />Ingredientes</button>
            </nav>
            <section className="mm-panel-card">
                <h2>{seccion === 'pizzas' ? 'Pizzas' : 'Ingredientes'}</h2>
                {mensaje && <p className="mm-panel-success" role="status">{mensaje}</p>}
                {error && !mostrarForm && <p className="mm-panel-error" role="alert">{error}</p>}
                {carga === 'cargando' && <p role="status">Cargando catálogo…</p>}
                {carga === 'error' && <button className="mm-panel-btn mm-panel-secondary" onClick={cargar}>Reintentar</button>}
                {carga === 'listo' && seccion === 'pizzas' && <>
                    <button className="mm-panel-btn" disabled={ocupado} onClick={() => editar(null)}>Agregar pizza</button>
                    {mostrarForm && <dialog ref={dialogo} className="mm-admin-dialogo" aria-labelledby="titulo-form-pizza" onCancel={e => { e.preventDefault(); if (!ocupado) setMostrarForm(false); }}>
                      <form className="mm-panel-form mm-admin-form" onSubmit={guardar}>
                        <h3 id="titulo-form-pizza">{editando ? 'Editar pizza' : 'Nueva pizza'}</h3>
                        {error && <p className="mm-panel-error" role="alert">{error}</p>}
                        <label className="mm-panel-field">Nombre<input required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
                        <label className="mm-panel-field">Descripción<textarea required value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} /></label>
                        <label className="mm-panel-field">URL de imagen<input required={!imagen} value={form.img} onChange={e => setForm({ ...form, img: e.target.value })} /></label>
                        <label className="mm-panel-field">O subir una imagen desde tu computadora<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImagen(e.target.files[0] || null)} /></label>
                        <small>JPEG, PNG o WebP; máximo 3 MB. Si seleccionas un archivo, reemplazará la URL.</small>
                        <label className="mm-panel-field">Precio en pesos chilenos<input required type="number" min="1" max="2147483647" step="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
                        <fieldset className="mm-admin-ingredientes"><legend>Ingredientes</legend>
                            {ingredientes.length === 0 && <p>Agrega ingredientes antes de guardar una pizza.</p>}
                            <div className="mm-admin-ingredientes-lista">{ingredientes.map(i => <label className="mm-panel-check" key={i.id}><input type="checkbox" checked={form.ingredients.includes(i.name)} onChange={() => cambiarIngrediente(i.name)} />{i.name}</label>)}</div>
                        </fieldset>
                        <div className="mm-panel-actions"><button className="mm-panel-btn" disabled={ocupado}>Guardar pizza</button><button type="button" className="mm-panel-btn mm-panel-secondary" disabled={ocupado} onClick={() => setMostrarForm(false)}>Cancelar</button></div>
                      </form>
                    </dialog>}
                    {pizzas.length === 0 && <p>No hay pizzas registradas.</p>}
                    {pizzas.map(p => <article className="mm-panel-order" key={p.id}>
                        <div className="mm-panel-between"><div><h3 className="mm-panel-cap">{p.name}</h3><strong>{precioCLP(p.price)}</strong></div><span className={`mm-panel-status ${p.available ? '' : 'mm-panel-inactive'}`}>{p.available ? 'Disponible' : 'Desactivada'}</span></div>
                        <p>{p.ingredients.join(', ')}</p>
                        <div className="mm-panel-actions"><button className="mm-panel-btn mm-panel-secondary" disabled={ocupado} onClick={() => editar(p)}>Editar</button><button className="mm-panel-btn mm-panel-secondary" disabled={ocupado} onClick={() => setConfirmacion({ tipo: 'pizza', id: p.id, nombre: p.name, available: p.available })}>{p.available ? 'Desactivar' : 'Activar'}</button></div>
                    </article>)}
                </>}
                {carga === 'listo' && seccion === 'ingredientes' && <>
                    <form className="mm-panel-form" onSubmit={crearIngrediente}><label className="mm-panel-field">Nuevo ingrediente<input required maxLength={100} value={ingrediente} onChange={e => setIngrediente(e.target.value)} /></label><button className="mm-panel-btn" disabled={ocupado}>Agregar ingrediente</button></form>
                    {ingredientes.length === 0 && <p>No hay ingredientes registrados.</p>}
                    {ingredientes.map(i => <div className="mm-panel-between mm-panel-order" key={i.id}><strong>{i.name}</strong><button className="mm-panel-btn mm-panel-secondary" disabled={ocupado} onClick={() => setConfirmacion({ tipo: 'ingrediente', id: i.id, nombre: i.name })}>Eliminar</button></div>)}
                    <p>Solo se pueden eliminar ingredientes que no estén asociados a una pizza.</p>
                </>}
                {confirmacion && <div className="mm-panel-note" role="alert"><p>¿{confirmacion.tipo === 'pizza' ? (confirmacion.available ? 'Desactivar la pizza' : 'Activar la pizza') : 'Eliminar el ingrediente'} {confirmacion.nombre}?</p><div className="mm-panel-actions"><button className="mm-panel-btn mm-panel-danger" disabled={ocupado} onClick={confirmar}>Confirmar</button><button className="mm-panel-btn mm-panel-secondary" disabled={ocupado} onClick={() => setConfirmacion(null)}>Cancelar</button></div></div>}
            </section>
        </div>
    </main>;
}

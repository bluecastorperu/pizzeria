import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFavoritos } from '../context/FavoritosContext';

export default function BotonFavorito({ id, nombre }) {
    const { favoritos, estado, ocupado, alternar } = useFavoritos();
    const [mostrarAviso, setMostrarAviso] = useState(false);
    const dialogo = useRef(null);
    const tituloId = useId();
    const descripcionId = useId();

    useEffect(() => {
        if (!mostrarAviso) return;
        const elemento = dialogo.current;
        elemento.showModal();
        return () => elemento.close();
    }, [mostrarAviso]);

    const guardado = favoritos.includes(id);
    return <>
        <button type="button" className="boton_favorito" aria-pressed={guardado}
            aria-label={`${guardado ? 'Quitar' : 'Guardar'} ${nombre} ${guardado ? 'de' : 'en'} favoritos`}
            title={guardado ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            disabled={(estado !== 'listo' && estado !== 'sin-sesion') || ocupado}
            onClick={() => estado === 'sin-sesion' ? setMostrarAviso(true) : alternar(id)}>
            <i className={`bi bi-heart${guardado ? '-fill' : ''}`} aria-hidden="true" />
        </button>
        {mostrarAviso && <dialog ref={dialogo} className="modal_carrito" aria-labelledby={tituloId}
            aria-describedby={descripcionId} onCancel={evento => { evento.preventDefault(); setMostrarAviso(false); }}>
            <i className="bi bi-heart modal_carrito_icono" aria-hidden="true" />
            <h2 id={tituloId}>Guarda tus favoritos</h2>
            <p id={descripcionId}>Inicia sesión para guardar tus pizzas favoritas en tu cuenta.</p>
            <div className="modal_carrito_acciones">
                <Link to="/login" className="modal_carrito_finalizar" onClick={() => setMostrarAviso(false)}>Iniciar sesión</Link>
                <button type="button" className="modal_carrito_continuar" onClick={() => setMostrarAviso(false)}>Seguir viendo pizzas</button>
            </div>
        </dialog>}
    </>;
}

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import UserContext from './UserContext';

const FavoritosContext = createContext();
const API = 'http://localhost:5001/api/favorites';

export function FavoritosProvider({ children }) {
    const { token } = useContext(UserContext);
    return <FavoritosSesion key={token || 'sin-sesion'} token={token}>{children}</FavoritosSesion>;
}

function FavoritosSesion({ token, children }) {
    const [favoritos, setFavoritos] = useState([]);
    const [estado, setEstado] = useState(token ? 'cargando' : 'sin-sesion');
    const [error, setError] = useState('');
    const [ocupado, setOcupado] = useState(false);
    const operacion = useRef(false);
    const controller = useRef(null);

    const solicitar = useCallback(async (ruta = '', options = {}) => {
        const respuesta = await fetch(`${API}${ruta}`, {
            ...options, headers: { Authorization: `Bearer ${token}` }
        });
        if (!respuesta.ok) {
            if (respuesta.status === 401) throw new Error('Tu sesión venció. Inicia sesión nuevamente.');
            const datos = await respuesta.json();
            throw new Error(datos.error || 'No se pudieron guardar los favoritos.');
        }
        return respuesta.status === 204 ? null : respuesta.json();
    }, [token]);

    const cargar = useCallback(async (signal) => {
        setEstado('cargando');
        setError('');
        try {
            const ids = await solicitar('', { signal });
            if (signal?.aborted) return;
            if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string')) throw new Error('Respuesta de favoritos inválida.');
            setFavoritos(ids);
            setEstado('listo');
        } catch (e) {
            if (e.name !== 'AbortError') {
                setError(e.message || 'No se pudieron cargar los favoritos.');
                setEstado('error');
            }
        }
    }, [solicitar]);

    useEffect(() => {
        if (!token) return;
        const actual = new AbortController();
        controller.current = actual;
        cargar(actual.signal);
        return () => actual.abort();
    }, [token, cargar]);

    const alternar = async id => {
        if (operacion.current || estado !== 'listo') return;
        operacion.current = true;
        setOcupado(true);
        setError('');
        try {
            const quitar = favoritos.includes(id);
            await solicitar(`/${encodeURIComponent(id)}`, { method: quitar ? 'DELETE' : 'PUT', signal: controller.current?.signal });
            setFavoritos(actual => quitar ? actual.filter(item => item !== id) : [...actual, id]);
        } catch (e) {
            if (e.name !== 'AbortError') setError(e.message || 'No se pudieron guardar los favoritos.');
        } finally {
            operacion.current = false;
            setOcupado(false);
        }
    };

    return <FavoritosContext.Provider value={{ favoritos, estado, error, ocupado, alternar, cargar }}>
        {children}
    </FavoritosContext.Provider>;
}

export const useFavoritos = () => useContext(FavoritosContext);

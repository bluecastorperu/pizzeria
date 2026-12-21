import { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import '../assets/css/Estilos.css';
import { CartContext } from '../context/CartContext';
import UserContext from '../context/UserContext';
import NotificacionCarrito from './NotificacionCarrito';

export default function Navbar() {
  const { sumaTotalcarrito } = useContext(CartContext);
  const total = sumaTotalcarrito;
  const { token, role, logout } = useContext(UserContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const botonMenu = useRef(null);

  useEffect(() => { setMenuAbierto(false); }, [location]);
  useEffect(() => {
    if (!menuAbierto) return;
    const cerrarConEscape = evento => {
      if (evento.key === 'Escape') {
        setMenuAbierto(false);
        botonMenu.current?.focus();
      }
    };
    document.addEventListener('keydown', cerrarConEscape);
    return () => document.removeEventListener('keydown', cerrarConEscape);
  }, [menuAbierto]);

  return (
    <div className='navbar_home'>
      <div className='navbar_column_1'> 
        <div className='titulo_navbar'>
          Pizzería Mamma Mia!
        </div>
        <button ref={botonMenu} type="button" className="navbar_menu_toggle"
          aria-expanded={menuAbierto} aria-controls="menu-principal"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuAbierto(abierto => !abierto)}>
          <i className={`bi ${menuAbierto ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true" />
        </button>
        <nav id="menu-principal" className={`menu_principal${menuAbierto ? ' menu_abierto' : ''}`} aria-label="Navegación principal" onClick={() => setMenuAbierto(false)}>
          <div className='item_menu_principal' id='inicio_menu'>
            <div className='ico_menu_principal'><i className="bi bi-house-door-fill"></i></div>
            <div><NavLink to="/" className={({isActive})=>(isActive?'text_item_menu_principal active':'text_item_menu_principal')}>Inicio</NavLink></div>
          </div>
          <div className={!token?'ocultar':'item_menu_principal'} id='perfil_menu'>
            <div className='ico_menu_principal'><i className="bi bi-person-fill"></i></div>
            <div><NavLink to="/profile" className={({isActive})=>(isActive?'text_item_menu_principal active':'text_item_menu_principal')}>Perfil</NavLink></div>
          </div>
          {token && role === 'admin' && <div className='item_menu_principal'>
            <div className='ico_menu_principal'><i className="bi bi-gear-fill"></i></div>
            <div><NavLink to="/admin" className={({isActive})=>(isActive?'text_item_menu_principal active':'text_item_menu_principal')}>Administración</NavLink></div>
          </div>}
          <div className={!token?'ocultar':'item_menu_principal'}>
            <div className='ico_menu_principal'><i className="bi bi-lock-fill"></i></div>
            <div><button type="button" onClick={() => {logout(); navigate("/login")}} className='text_item_menu_principal navbar_cerrar_sesion'>Cerrar sesión</button></div>
          </div>
          <div className={token?'ocultar':'item_menu_principal'}>
            <div className='ico_menu_principal'><i className="bi bi-unlock-fill"></i></div>
            <div><NavLink to="/login" className={({isActive})=>(isActive?'text_item_menu_principal active':'text_item_menu_principal')}>Login</NavLink></div>
          </div>
          <div className={token?'ocultar':'item_menu_principal'}>
            <div className='ico_menu_principal'><i className="bi bi-pencil-square"></i></div>
            <div><NavLink to="/registro" className={({isActive})=>(isActive?'text_item_menu_principal active':'text_item_menu_principal')}>Registro</NavLink></div>
          </div>
        </nav>
    </div> 
    <div className='carrito_navbar'>
      <div className='ico_menu_principal'><i className="bi bi-cart-fill"></i></div>
      <div><Link to="/carrito" className='text_item_menu_principal'>Total: $ {total.toLocaleString("es-CL")}</Link></div>
      <NotificacionCarrito />
    </div>
  </div>
  )
}

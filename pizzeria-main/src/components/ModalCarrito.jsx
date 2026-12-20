import { useContext, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';

export default function ModalCarrito() {
  const { productoAgregado, cerrarModalCarrito } = useContext(CartContext);
  const dialogo = useRef(null);

  useEffect(() => {
    if (!productoAgregado) return;
    const elemento = dialogo.current;
    elemento.showModal();
    return () => elemento.close();
  }, [productoAgregado]);

  return productoAgregado && (
    <dialog
      ref={dialogo}
      className="modal_carrito"
      aria-labelledby="modal_carrito_titulo"
      aria-describedby="modal_carrito_descripcion"
      onCancel={(evento) => { evento.preventDefault(); cerrarModalCarrito(); }}
    >
      <i className="bi bi-check-circle-fill modal_carrito_icono" aria-hidden="true" />
      <h2 id="modal_carrito_titulo">¡Agregado al carrito!</h2>
      <p id="modal_carrito_descripcion">{productoAgregado.nombre} se añadió a tu pedido.</p>
      <div className="modal_carrito_acciones">
        <Link to="/carrito" className="modal_carrito_finalizar" onClick={cerrarModalCarrito}>Finalizar compra</Link>
        <Link to="/" className="modal_carrito_continuar" onClick={cerrarModalCarrito}>Continuar comprando</Link>
      </div>
    </dialog>
  );
}

import { useContext, useEffect } from "react";
import { CartContext } from "../context/CartContext";
import "../assets/css/NotificacionCarrito.css";

export default function NotificacionCarrito() {
    const { avisoCarrito, cerrarAviso, cantidadProductos } = useContext(CartContext);

    useEffect(() => {
        if (!avisoCarrito) return;
        const temporizador = setTimeout(cerrarAviso, 3000);
        return () => clearTimeout(temporizador);
    }, [avisoCarrito, cerrarAviso]);

    return (
        <>
            <span className="mm_globo_sr" role="status" aria-live="polite" aria-atomic="true">
                {avisoCarrito
                    ? `${avisoCarrito.nombre}: producto agregado al carrito. ${cantidadProductos} ${cantidadProductos === 1 ? "pizza" : "pizzas"} en tu pedido.`
                    : ""}
            </span>

            {avisoCarrito && (
                <div className="mm_globo_carrito" key={cantidadProductos} aria-hidden="true">
                    <i className="bi bi-check-circle-fill" />
                    <span>¡Agregado al carrito!</span>
                </div>
            )}
        </>
    );
}



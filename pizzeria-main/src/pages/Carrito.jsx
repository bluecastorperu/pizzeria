import { useState, useContext, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import UserContext from '../context/UserContext';
import '../assets/css/ConfirmacionPedido.css';
import { guardarPedidoLocal } from '../utilidades/pedidosLocales.jsx';


export default function Carrito() {

    const {
        cart,
        agregarAlCarrito,
        restarDelCarrito,
        eliminarDelCarrito,
        vaciarCarrito,
        sumaTotalcarrito
    } = useContext(CartContext);

    const { token, email, logout } = useContext(UserContext);

    const navigate = useNavigate();


// El resumen carrito guardado en el estado

    const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
    const enviando = useRef(false);
    const tituloConfirmacion = useRef(null);

    useEffect(() => {
        if (pedidoConfirmado) tituloConfirmacion.current?.focus();
    }, [pedidoConfirmado]);
    const [procesando, setProcesando] = useState(false);
    const [error, setError] = useState("");



// Cambio del formato a precios en pesos chilenos

    const formatoPrecio = (precio) => {
        return Number(precio).toLocaleString("es-CL", {
            style: "currency",
            currency: "CLP"
        });
    };


// Procesar el pedido sin perder sus datos 

    const handlePagar = async () => {
        if (cart.length === 0 || enviando.current) return;
        setError("");

        if (!token) {
            navigate("/login?desde=carrito");
            return;
        }


// Capturar los productos que se enviarán.

        const productos = cart.map(pizza => ({ ...pizza }));
        const resumen = {
            productos,
            cantidad: productos.reduce((total, pizza) => total + pizza.count, 0),
            total: productos.reduce((total, pizza) => total + pizza.precio * pizza.count, 0),
            email
        };

        enviando.current = true;
        setProcesando(true);

        try {
            const response = await fetch("http://localhost:5001/api/checkouts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ cart: productos }),
            });

            if (response.status === 401) {

// Una sesión vencida no debe borrar los productos.

                logout();
                navigate("/login?desde=carrito", { replace: true });
                return;
            }

            if (!response.ok) {
                setError("No pudimos confirmar tu pedido. Tu carrito sigue guardado. Inténtalo nuevamente.");
                return;
            }

            
            await response.json();

    // Guardar el historial es una operación local
            

            let historialGuardado = false;
            try {
                historialGuardado = guardarPedidoLocal(email, resumen);
            } catch {
                historialGuardado = false;
            }
            setPedidoConfirmado({ ...resumen, historialGuardado });
            vaciarCarrito();
        } catch {
            setError("No pudimos comprobar la confirmación del pedido. Tu carrito sigue guardado. Inténtalo nuevamente.");
        } finally {
            enviando.current = false;
            setProcesando(false);
        }
    };

    return (

        <section className="carrito_contenedor">

            <h1 className="titulo_carrito">
                {pedidoConfirmado ? "Pedido confirmado" : "Mi pedido"}
            </h1>

    

            {pedidoConfirmado ? (

                <div className="pedido_exitoso confirmacion_pedido">
                    <nav className="confirmacion_progreso" aria-label="Etapas de compra">
                        <span>✓ Mi pedido</span>
                        <span aria-hidden="true">›</span>
                        <span>✓ Identificación</span>
                        <span aria-hidden="true">›</span>
                        <strong aria-current="step">Confirmación</strong>
                    </nav>

                    <div className="confirmacion_icono" aria-hidden="true">
                        <i className="bi bi-check-circle-fill"></i>
                    </div>

                    <h2 ref={tituloConfirmacion} tabIndex={-1}>
                        ¡Gracias por tu pedido!
                    </h2>
                    <p role="status">Tu pedido ha sido confirmado correctamente.</p>
                    <p>Nos alegra que hayas elegido Mamma Mia!</p>

                    {pedidoConfirmado.email && (
                        <p className="confirmacion_cuenta">
                            Cuenta: <strong>{pedidoConfirmado.email}</strong>
                        </p>
                    )}

                    <section className="confirmacion_resumen" aria-labelledby="titulo_resumen_confirmado">
                        <h3 id="titulo_resumen_confirmado">Resumen de tu pedido</h3>
                        <ul className="confirmacion_lista">
                            {pedidoConfirmado.productos.map(pizza => (
                                <li className="confirmacion_producto" key={pizza.id}>
                                    <img src={pizza.img} alt="" />
                                    <div className="confirmacion_detalle">
                                        <strong>{pizza.nombre}</strong>
                                        <p>{pizza.count} {pizza.count === 1 ? "unidad" : "unidades"}</p>
                                        <small>{formatoPrecio(pizza.precio)} por unidad</small>
                                    </div>
                                    <strong className="confirmacion_subtotal">
                                        {formatoPrecio(pizza.precio * pizza.count)}
                                    </strong>
                                </li>
                            ))}
                        </ul>
                        <div className="confirmacion_cantidad">
                            <span>Cantidad de pizzas</span>
                            <strong>{pedidoConfirmado.cantidad}</strong>
                        </div>
                        <div className="confirmacion_total">
                            <span>Total del pedido</span>
                            <strong>{formatoPrecio(pedidoConfirmado.total)}</strong>
                        </div>
                    </section>

                    <p className="confirmacion_demo">
                        Este es un pedido de demostración. No se ha realizado ningún cobro.
                    </p>

                    {!pedidoConfirmado.historialGuardado && (
                        <p role="status" className="confirmacion_demo">
                            Tu pedido está confirmado, pero no fue posible guardarlo en el historial de este navegador.
                        </p>
                    )}

                    <div className="confirmacion_despedida">
                        <i className="bi bi-heart" aria-hidden="true"></i>
                        <h3>¡Esperamos verte pronto!</h3>
                        <p>Gracias por elegirnos para compartir un momento delicioso.</p>
                    </div>

                    {pedidoConfirmado.historialGuardado && token && (
                        <Link to="/profile" className="btn_seguir_comprando confirmacion_volver">
                            <i className="bi bi-receipt" aria-hidden="true"></i>
                            Ver mis pedidos
                        </Link>
                    )}

                    <Link to="/" className="btn_pagar confirmacion_volver">
                        <i className="bi bi-house" aria-hidden="true"></i>
                        Volver al inicio
                    </Link>
                </div>

            ) : cart.length === 0 ? (



    // Carrito vacío

                <div className="carrito_vacio">

                    <i
                        className="bi bi-cart"
                        aria-hidden="true"
                    ></i>

                    <h2>Tu carrito está vacío</h2>

                    <p>
                        Elige tus pizzas favoritas para comenzar
                        un pedido.
                    </p>

                    <Link to="/" className="btn_seguir_comprando">
                        Ver menú de pizzas
                    </Link>

                </div>

            ) : (

                <>

                    <p className="carrito_instrucciones">
                        Revisa tus pizzas y cantidades antes
                        de confirmar tu pedido.
                    </p>

                    <div className="contenedor_items_carrito">

                        {cart.map((pizza) => (

                            <div
                                className="item_carrito"
                                key={pizza.id}
                            >

                                <div className="item_carrito_col1">

                                    <img
                                        src={pizza.img}
                                        alt={pizza.nombre}
                                    />

                                    <div>

                                        <h3 className="titulo_item_carrito">
                                            {pizza.nombre}
                                        </h3>

                                        <p className="precio_unitario">
                                            {formatoPrecio(pizza.precio)}
                                            {" por unidad"}
                                        </p>

                                        <button
                                            type="button"
                                            className="btn_eliminar"
                                            disabled={procesando}
                                            onClick={() =>
                                                eliminarDelCarrito(pizza.id)
                                            }
                                            aria-label={`Eliminar ${pizza.nombre}`}>
                                            <i
                                                className="bi bi-trash"
                                                aria-hidden="true"
                                            ></i>
                                            {" Eliminar"}
                                        </button>

                                    </div>

                                </div>

                                <div className="item_carrito_col2">

                                    <div className="control_cantidad">

                                        <button
                                            type="button"
                                            className="btn_restar"
                                            disabled={procesando}
                                            aria-label={`Quitar una ${pizza.nombre}`}
                                            onClick={() =>
                                                restarDelCarrito(pizza.id)
                                            } >
                                            −
                                        </button>

                                        <span className="cantidad">
                                            {pizza.count}
                                        </span>

                                        <button
                                            type="button"
                                            className="btn_sumar"
                                            disabled={procesando}
                                            aria-label={`Agregar una ${pizza.nombre}`}
                                            onClick={() =>
                                                agregarAlCarrito(pizza)
                                            }>
                                            +
                                        </button>

                                    </div>

                                    <div className="subtotal">
                                        {formatoPrecio(
                                            pizza.precio * pizza.count
                                        )}
                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>

    {/* Resumen del pedido */}


                    <div className="resumen_pedido">

                        <h2>Resumen del pedido</h2>

                        <div className="total_carrito" aria-live="polite">
                            <span>Total:</span>
                            <strong>
                                {formatoPrecio(sumaTotalcarrito)}
                            </strong>
                        </div>

                        {!token && (

                            <div className="aviso_login">

                                <strong>
                                    <i
                                        className="bi bi-lock"
                                        aria-hidden="true"
                                    ></i>
                                    {" Inicia sesión para continuar"}
                                </strong>
                                <p>Tus pizzas quedarán guardadas mientras ingresas a tu cuenta.</p>
                            </div>

                        )}

                        {error && (

                            <p className="mensaje_error" role="alert">
                                {error}
                            </p>

                        )}

                        <button
                            type="button"
                            className="btn_pagar"
                            disabled={procesando}
                            onClick={handlePagar}>

                            {procesando
                                ? "Confirmando pedido..."
                                : token
                                    ? "Confirmar pedido"
                                    : "Continuar e iniciar sesión"
                            }

                            <i
                                className="bi bi-arrow-right"
                                aria-hidden="true"
                            ></i>

                        </button>

                        {!procesando && (
                            <Link
                                to="/"
                                className="btn_seguir_comprando"
                            >
                                <i
                                    className="bi bi-arrow-left"
                                    aria-hidden="true"
                                ></i>
                                {" Seguir comprando"}
                            </Link>
                        )}

                    </div>

                </>

            )}

        </section>

    );
}

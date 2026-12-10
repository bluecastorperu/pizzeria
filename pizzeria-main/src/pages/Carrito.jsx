
import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import UserContext from '../context/UserContext';

export default function Carrito() {

const {
        cart,
        agregarAlCarrito,
        restarDelCarrito,
        eliminarDelCarrito,
        vaciarCarrito,
        sumaTotalcarrito
    } = useContext(CartContext);

    const { token } = useContext(UserContext);

    const navigate = useNavigate();

    const [compraExitosa, setCompraExitosa] = useState(false);
    const [procesando, setProcesando] = useState(false);
    const [error, setError] = useState("");

// Cambio del formato a precios en pesos chilenos

    const formatoPrecio = (precio) => {
        return Number(precio).toLocaleString("es-CL", {
            style: "currency",
            currency: "CLP"
        });
    };

// Procesar el pedido
    const handlePagar = async () => {

        if (cart.length === 0 || procesando) return;

        setError("");

// Si no existe sesión, enviar al login

     if (!token) {navigate("/login?desde=carrito");
         return;
        }

        setProcesando(true);

        try {const response = await fetch(
                "http://localhost:5001/api/checkouts",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ cart }),
                }
            );

         const data = await response.json();

            if (response.ok) {

                vaciarCarrito();
                setCompraExitosa(true);

            } else {

                setError(
                    data.message ||
                    "No pudimos confirmar tu pedido. Inténtalo nuevamente."
                );

            }

        } catch {

            setError(
                "No pudimos conectarnos con el servidor. Tu carrito sigue guardado."
            );

        } finally {

            setProcesando(false);

        }
    };

    return (

        <section className="carrito_contenedor">

            <h1 className="titulo_carrito">
                Mi pedido
            </h1>

            {/* Confirmación exitosa */}

            {compraExitosa ? (

                <div className="pedido_exitoso">

                    <i
                        className="bi bi-check-circle-fill"
                        aria-hidden="true"
                    ></i>

                    <h2>¡Pedido confirmado!</h2>

                    <p role="status">
                        Tu pedido se ha recibido correctamente.
                    </p>

                    <Link to="/" className="btn_seguir_comprando">
                        Volver al menú
                    </Link>

                </div>

            ) : cart.length === 0 ? (

                /* Carrito vacío */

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
                                            aria-label={`Eliminar ${pizza.nombre}`}
                                        >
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
                                            }
                                        >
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
                                            }
                                        >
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
                            onClick={handlePagar}
                        >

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

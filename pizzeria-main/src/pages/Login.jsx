
import { useContext, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import UserContext from "../context/UserContext";
import { CartContext } from "../context/CartContext";

export default function Login() {
     const [email, setEmail] = useState("");
     const [password, setPassword] = useState("");
     const [error, setError] = useState("");
     const [confirmacion, setConfirmacion] = useState(false);
     const [mostrarPassword, setMostrarPassword] = useState(false);
     const [procesando, setProcesando] = useState(false);

    
    const { login } = useContext(UserContext);

// Informacion del carrito
    const {
        cantidadProductos,
        sumaTotalcarrito
    } = useContext(CartContext);

// Identificar si el usuario viene desde el carrito
    const location = useLocation();

    const desdeCarrito =
        new URLSearchParams(location.search)
            .get("desde") === "carrito";


    const formatoPrecio = (precio) =>
        Number(precio).toLocaleString("es-CL", {
            style: "currency",
            currency: "CLP"
        });

// proceso de inicio de sesión

    const handleEmail = (e) => {
        setEmail(e.target.value);
        setError("");
    };
    const handlePassword = (e) => {
        setPassword(e.target.value);
        setError("");
    };


   const validarDatos = async (e) => {

        e.preventDefault();

        if (procesando) return;

        setError("");
        setConfirmacion(false);

        if (email.trim() === "" || password === "") {

            setError(
                "Por favor, completa tu correo electrónico y contraseña."
            );

            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {

            setError(
                "Por favor, ingresa un correo electrónico válido."
            );

            return;
        }
        if (password.length < 6) {

            setError(
                "Tu contraseña debe tener al menos 6 caracteres."
            );

            return;
        }

        setProcesando(true);

        try {

            const result = await login(
                email.trim(),
                password
            );

            if (result.success) {

                setConfirmacion(true);
                setEmail("");
                setPassword("");

            } else {

                setError(
                    "No pudimos iniciar sesión. Revisa tu correo y contraseña e inténtalo nuevamente."
                );

            }

        } catch {

            setError(
                "No pudimos conectarnos con el servidor. Por favor, inténtalo nuevamente."
            );

        } finally {

            setProcesando(false);

        }
    };



    return (

        <main className="auth_contenedor">
            <div className="auth_encabezado">

                {desdeCarrito && (

                    <div
                        className="auth_progreso"
                        aria-label="Etapas del proceso de compra">

                        <span>✓ Mi pedido</span>

                        <span aria-hidden="true">›</span>

                        <strong aria-current="step">
                            Identificación
                        </strong>

                        <span aria-hidden="true">›</span>

                        <span>Confirmación</span>

                    </div>

                )}

                <h1>¡Qué gusto tenerte aquí!</h1>

                <p>
                    {desdeCarrito
                        ? "Inicia sesión para continuar con tu pedido."
                        : "Inicia sesión para disfrutar tus pizzas favoritas."
                    }
                </p>

            </div>

            {desdeCarrito && cantidadProductos > 0 && (

                <div className="auth_carrito_guardado">

                    <i
                        className="bi bi-cart-check"
                        aria-hidden="true"
                    ></i>

                    <div>

                        <strong>
                            Tu carrito está guardado
                        </strong>

                        <p>
                            {cantidadProductos}

                            {cantidadProductos === 1
                                ? " pizza"
                                : " pizzas"
                            }

                            {" · "}

                            {formatoPrecio(sumaTotalcarrito)}
                        </p>

                        <small>
                            No tendrás que agregar tus productos
                            nuevamente.
                        </small>
                    </div>
                </div>
             )}

            <form
                className="auth_formulario"
                onSubmit={validarDatos}
                noValidate
                aria-busy={procesando}>

                {error && (

                    <p
                        className="auth_mensaje_error"
                        role="alert">
                        {error}
                    </p>

                )}

                {confirmacion && (

                    <p
                        className="auth_mensaje_exito"
                        role="status"  >
                        ¡Bienvenido! Has iniciado sesión correctamente.
                    </p>

                )}

                <div className="auth_campo">

                    <label htmlFor="correo_form">
                        Correo electrónico
                    </label>

                    <input
                        type="email"
                        id="correo_form"
                        name="email"
                        placeholder="nombre@correo.cl"
                        autoComplete="email"
                        onChange={handleEmail}
                        value={email}
                        disabled={procesando}
                        required
                    />

                </div>

                <div className="auth_campo">

                    <label htmlFor="password_form">
                        Contraseña
                    </label>

                    <div className="auth_password">

                        <input
                            type={
                                mostrarPassword
                                    ? "text"
                                    : "password"
                            }
                            id="password_form"
                            name="password"
                            placeholder="Ingresa tu contraseña"
                            autoComplete="current-password"
                            onChange={handlePassword}
                            value={password}
                            disabled={procesando}
                            minLength={6}
                            required
                        />

                        <button
                            type="button"
                            className="auth_mostrar_password"
                            onClick={() =>
                                setMostrarPassword(anterior => !anterior)
                            }
                            aria-label={
                                mostrarPassword
                                    ? "Ocultar contraseña"
                                    : "Mostrar contraseña"
                             } >

                            <i
                                className={
                                    mostrarPassword
                                        ? "bi bi-eye-slash"
                                        : "bi bi-eye"
                                }
                                aria-hidden="true"
                            ></i>

                        </button>

                    </div>

                    <small className="auth_ayuda">
                        Mínimo 6 caracteres.
                    </small>

                </div>


                <button
                    type="submit"
                    className="auth_boton_principal"
                    disabled={procesando}
                >

                    {procesando
                        ? "Iniciando sesión..."
                        : desdeCarrito
                            ? "Iniciar sesión y continuar"
                            : "Iniciar sesión"
                    }

                    {!procesando && (

                        <i
                            className="bi bi-arrow-right"
                            aria-hidden="true"
                        ></i>

                    )}

                </button>

            </form>


            <div className="auth_acciones">

                <p>¿Todavía no tienes una cuenta?</p>

                <Link
                    to={
                        desdeCarrito
                            ? "/registro?desde=carrito"
                            : "/registro"
                    }
                    className="auth_boton_secundario"
                >
                    Crear una cuenta
                </Link>

                <Link
                    to={desdeCarrito ? "/carrito" : "/"}
                    className="auth_volver"
                >

                    <i
                        className="bi bi-arrow-left"
                        aria-hidden="true"
                    ></i>

                    {desdeCarrito
                        ? "Volver a mi pedido"
                        : "Volver al menú"
                    }

                </Link>

            </div>

        </main>

    );
}

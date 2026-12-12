
import { useContext, useState } from "react";
import { Link, useLocation, useNavigate} from "react-router-dom";

import UserContext from "../context/UserContext";
import { CartContext } from "../context/CartContext";


export default function Registro() {

    const [email, setEmail] = useState("");
    const [contraseña, setContraseña] = useState("");
    const [confirmarContraseña, setConfirmarContraseña] = useState("");

    const [error, setError] = useState("");
    const [procesando, setProcesando] = useState(false);

    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);


    const { register } = useContext(UserContext);

    const {
        cantidadProductos,
        sumaTotalcarrito
    } = useContext(CartContext);


    const location = useLocation();
    const navigate = useNavigate();

    const desdeCarrito =
        new URLSearchParams(location.search)
            .get("desde") === "carrito";


    const formatoPrecio = (precio) =>
        Number(precio).toLocaleString("es-CL", {
            style: "currency",
            currency: "CLP"
        });

    
    const validarDatos = async (e) => {

        e.preventDefault();

        if (procesando) return;

        setError("");

        
        if (
            email.trim() === "" ||
            contraseña === "" ||
            confirmarContraseña === ""
        ) {
            setError("Por favor, completa todos los campos.");
            return;
        }

      
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {

            setError(
                "Por favor, ingresa un correo electrónico válido."
            );

            return;
        }
        if (contraseña.length < 6) {

            setError(
                "Tu contraseña debe tener al menos 6 caracteres."
            );

            return;
        }
        if (contraseña !== confirmarContraseña) {

            setError(
                "Las contraseñas no coinciden. Revísalas e inténtalo nuevamente."
            );

            return;
        }
        setProcesando(true);

        try {
            const result = await register(
                email.trim(),
                contraseña
            );

            if (result.success) {

                setEmail("");
                setContraseña("");
                setConfirmarContraseña("");
                navigate(
                    desdeCarrito
                        ? "/login?desde=carrito"
                        : "/login",
                    { replace: true }
                );

            } else {
                setError(
                    "No pudimos crear tu cuenta. Revisa tus datos o intenta iniciar sesión si ya estás registrado."
                );
            }

        } catch {
            setError(
                "No pudimos conectarnos con el servidor. Inténtalo nuevamente. Tu carrito sigue guardado."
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

                <i
                    className="bi bi-person-plus auth_icono_registro"
                    aria-hidden="true"
                ></i>

                <h1>¡Bienvenido a Mamma Mia!</h1>

                <p>
                    {desdeCarrito
                        ? "Crea tu cuenta para continuar con tu pedido."
                        : "Crea tu cuenta y disfruta tus pizzas favoritas."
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
                            Tu pedido sigue guardado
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
                            No tendrás que seleccionar tus pizzas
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
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setError("");
                        }}
                        disabled={procesando}
                        required
                    />

                </div>

                <div className="auth_campo">

                    <label htmlFor="password1_form">
                        Contraseña
                    </label>

                    <div className="auth_password">

                        <input
                            type={
                                mostrarPassword
                                    ? "text"
                                    : "password"
                            }
                            id="password1_form"
                            name="password"
                            placeholder="Crea tu contraseña"
                            autoComplete="new-password"
                            value={contraseña}
                            onChange={(e) => {
                                setContraseña(e.target.value);
                                setError("");
                            }}
                            minLength={6}
                            disabled={procesando}
                            required/>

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
                            }>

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

                <div className="auth_campo">

                    <label htmlFor="password2_form">
                        Confirmar contraseña
                    </label>

                    <div className="auth_password">

                        <input
                            type={
                                mostrarConfirmacion
                                    ? "text"
                                    : "password"
                            }
                            id="password2_form"
                            name="confirmarPassword"
                            placeholder="Repite tu contraseña"
                            autoComplete="new-password"
                            value={confirmarContraseña}
                            onChange={(e) => {
                                setConfirmarContraseña(e.target.value);
                                setError("");
                            }}
                            disabled={procesando}
                            required/>

                        <button
                            type="button"
                            className="auth_mostrar_password"
                            onClick={() =>
                                setMostrarConfirmacion(
                                    anterior => !anterior
                                )
                            }
                            aria-label={
                                mostrarConfirmacion
                                    ? "Ocultar confirmación de contraseña"
                                    : "Mostrar confirmación de contraseña"
                            }>

                            <i
                                className={
                                    mostrarConfirmacion
                                        ? "bi bi-eye-slash"
                                        : "bi bi-eye"
                                }
                                aria-hidden="true"
                            ></i>

                        </button>
                    </div>

                    {confirmarContraseña !== "" && (

                        <small
                            className={
                                contraseña === confirmarContraseña
                                    ? "auth_coincidencia_correcta"
                                    : "auth_coincidencia_error"
                            }
                            aria-live="polite">

                            {contraseña === confirmarContraseña
                                ? "✓ Las contraseñas coinciden."
                                : "Las contraseñas aún no coinciden."
                            }

                        </small>
                    )}

                </div>

                <button
                    type="submit"
                    className="auth_boton_principal"
                    disabled={procesando}>

                    {procesando
                        ? "Creando tu cuenta..."
                        : desdeCarrito
                            ? "Crear mi cuenta y continuar"
                            : "Crear mi cuenta"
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

                <p>¿Ya tienes una cuenta?</p>

                <Link
                    to={
                        desdeCarrito
                            ? "/login?desde=carrito"
                            : "/login"
                    }
                    className="auth_boton_secundario">
                    Iniciar sesión
                </Link>

                <Link
                    to={desdeCarrito ? "/carrito" : "/"}
                    className="auth_volver">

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

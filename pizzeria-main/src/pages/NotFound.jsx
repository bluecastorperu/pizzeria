import { Link } from "react-router-dom";
import iconoPizza from "../assets/img/icono-pizza.webp";

export default function NotFound() {
    return (
        <main className="mm_pagina_simple">
            <img src={iconoPizza} alt="" />
            <span className="mm_codigo_error" aria-hidden="true">404</span>
            <h1>¡Uy! Página no encontrada</h1>
            <p>Parece que la pizza que buscas no está en el menú. Puedes volver al inicio y seguir explorando.</p>
            <Link to="/" className="mm_boton">Volver al inicio</Link>
        </main>
    );
}





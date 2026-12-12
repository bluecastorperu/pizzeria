import { useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import UserContext from "../context/UserContext";
import iconoPizza from "../assets/img/icono-pizza.webp";


export default function Profile() {
    const { token, email, logout } = useContext(UserContext);
    const navigate = useNavigate();

    useEffect(() => {
        if (!token) navigate("/login");
    }, [token, navigate]);

    const onLogout = () => {
        logout();
        navigate("/login");
    };
    

    return (
        <main className="mm_pagina_simple">
            <img src={iconoPizza} alt="" />
            <h1>Mi perfil</h1>
            <p>¡Qué gusto tenerte en Mamma Mia!</p>
            <p><strong>Correo electrónico:</strong> {email}</p>
            <button type="button" className="mm_boton" onClick={onLogout}>
                Cerrar sesión
            </button>
        </main>
    );
}

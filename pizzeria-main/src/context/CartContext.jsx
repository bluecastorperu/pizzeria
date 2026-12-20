
import { createContext, useState, useEffect, useCallback } from "react";


const CartContext = createContext();


// Clave para almacenar el carrito en localStorage

const STORAGE_KEY = "pizzeria_carrito";

const recuperarCarrito = () => {
    try {
        const guardado = localStorage.getItem(STORAGE_KEY);
        const productos = guardado ? JSON.parse(guardado) : [];

        return Array.isArray(productos) ? productos : [];
    } catch {
        return [];
    }
};



const CartProvider = ({ children }) => {
 // Recuperar el carrito al iniciar la aplicación
    const [cart, setCart] = useState(recuperarCarrito);
    const [avisoCarrito, setAvisoCarrito] = useState(null);
    const [productoAgregado, setProductoAgregado] = useState(null);
    const cerrarAviso = useCallback(() => setAvisoCarrito(null), []);
    const cerrarModalCarrito = useCallback(() => setProductoAgregado(null), []);



// Guardar el carrito cada vez que cambia
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch (error) {
            console.error("No se pudo guardar el carrito", error);
        }
    }, [cart]);



// Agregar una pizza
    const agregarAlCarrito = (pizza, { mostrarModal = false } = {}) => {
        setCart(anterior => {
            const existe = anterior.some(
                item => item.id === pizza.id
            );

            if (existe) {
                return anterior.map(item =>
                    item.id === pizza.id
                        ? { ...item, count: item.count + 1 }
                        : item
                );
            }

            return [...anterior, { ...pizza, count: 1 }];
        });

        const producto = { nombre: pizza.nombre || pizza.name || "Pizza" };
        if (mostrarModal) {
            cerrarAviso();
            setProductoAgregado(producto);
        } else {
            setAvisoCarrito(producto);
        }
    };


// Disminuir la cantidad de una pizza
    const restarDelCarrito = (pizzaId) => {
        setCart(anterior =>
            anterior
                .map(item =>
                    item.id === pizzaId
                        ? { ...item, count: item.count - 1 }
                        : item
                )
                .filter(item => item.count > 0)
        );
    };


// Eliminar un producto completamente
    const eliminarDelCarrito = (pizzaId) => {
        setCart(anterior =>
            anterior.filter(item => item.id !== pizzaId)
        );
    };


// Vaciar después de confirmar el pedido
    const vaciarCarrito = () => {
        setCart([]);
        cerrarAviso();
        cerrarModalCarrito();
    };

// Calcular el total
    const sumaTotalcarrito = cart.reduce(
        (total, item) => total + item.precio * item.count,
        0
    );

    const cantidadProductos = cart.reduce(
        (total, item) => total + item.count,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cart,
                agregarAlCarrito,
                restarDelCarrito,
                eliminarDelCarrito,
                vaciarCarrito,
                sumaTotalcarrito,
                cantidadProductos,
                avisoCarrito,
                cerrarAviso,
                productoAgregado,
                cerrarModalCarrito
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export { CartContext, CartProvider };

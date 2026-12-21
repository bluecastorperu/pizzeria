
import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import CardPizza from '../components/CardPizza';
import { imagenPizza } from '../utilidades/imagenPizza';
import { useFavoritos } from '../context/FavoritosContext';


export default function Home() {
  const [pizzas, setPizzas] = useState([]);
  const { estado, error, cargar } = useFavoritos();

  useEffect(() => {
    const fetchPizzas = async () => {
      try {
        const res = await fetch('http://localhost:5001/api/pizzas');
        const data = await res.json();
        setPizzas(data);
      } catch (error) {
        console.error('Error al obtener pizzas:', error);
      }
    };
    fetchPizzas();
  }, []);

  return (
    <div>
      <Header />
      {error && <div className="favoritos_error" role="alert">{error} {estado === 'error' && <button type="button" onClick={() => cargar()}>Reintentar</button>}</div>}
      <div className='contenedor_productos'>
        {pizzas.map((pizza) => (
          <CardPizza
            key={pizza.id}
            id={pizza.id}
            img={imagenPizza(pizza.img)}
            nombre={pizza.name}
            precio={pizza.price}
            ingredientes={pizza.ingredients}
          />
        ))}
      </div>
    </div>
  );
}

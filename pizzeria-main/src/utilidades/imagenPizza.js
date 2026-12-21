export const imagenPizza = img =>
  typeof img === 'string' && img.startsWith('/api/pizzas/')
    ? `http://localhost:5001${img}`
    : img;

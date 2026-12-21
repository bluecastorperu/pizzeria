-- Carga inicial; requiere un administrador activo y no reemplaza pizzas existentes.
BEGIN;

DO $$
DECLARE
    administrador_id INTEGER;
    descripcion_comun TEXT := 'La pizza es una preparación culinaria que consiste en un pan plano, habitualmente de forma circular, elaborado con harina de trigo, levadura, agua y sal (a veces aceite de oliva) que comúnmente se cubre con salsa de tomate, queso y otros muchos ingredientes, y que se hornea a alta temperatura, tradicionalmente en un horno de leña.';
BEGIN
    SELECT id INTO administrador_id FROM users
    WHERE role = 'admin' AND active ORDER BY id LIMIT 1;
    IF administrador_id IS NULL THEN
        RAISE EXCEPTION 'Se requiere un administrador activo antes de cargar las pizzas';
    END IF;
    IF EXISTS (SELECT 1 FROM pizzas WHERE id IN ('p001', 'p002', 'p003', 'p004', 'p005', 'p006')) THEN
        RAISE EXCEPTION 'Ya existe alguna pizza inicial; no se modificaron los datos';
    END IF;

    INSERT INTO pizzas (id, name, "desc", img, price, created_by) VALUES
      ('p001', 'napolitana', 'La pizza napolitana, de masa tierna y delgada pero bordes altos, es la versión propia de la cocina napolitana de la pizza redonda. El término pizza napoletana, por su importancia histórica o regional, se emplea en algunas zonas como sinónimo de pizza tonda.', 'http://localhost:5001/img/napolitana.webp', 5950, administrador_id),
      ('p002', 'española', descripcion_comun, 'http://localhost:5001/img/espanola.webp', 7250, administrador_id),
      ('p003', 'salame', descripcion_comun, 'http://localhost:5001/img/salame.webp', 5990, administrador_id),
      ('p004', 'cuatro estaciones', descripcion_comun, 'http://localhost:5001/img/cuatro-estaciones.webp', 9590, administrador_id),
      ('p005', 'bacon', descripcion_comun, 'http://localhost:5001/img/bacon.webp', 6450, administrador_id),
      ('p006', 'pollo picante', descripcion_comun, 'http://localhost:5001/img/pollo-picante.webp', 8500, administrador_id);

    INSERT INTO ingredients (name)
    SELECT DISTINCT nombre FROM (VALUES
      ('mozzarella'), ('tomates'), ('jamón'), ('orégano'), ('choricillo'),
      ('salame'), ('aceitunas'), ('champiñones'), ('tomates cherry'),
      ('bacon'), ('pimientos'), ('pollo grillé')
    ) AS ingredientes(nombre)
    ON CONFLICT (name) DO NOTHING;

    INSERT INTO pizza_ingredients (pizza_id, ingredient_id)
    SELECT relacion.pizza_id, i.id FROM (VALUES
      ('p001', 'mozzarella'), ('p001', 'tomates'), ('p001', 'jamón'), ('p001', 'orégano'),
      ('p002', 'mozzarella'), ('p002', 'tomates'), ('p002', 'jamón'), ('p002', 'choricillo'),
      ('p003', 'mozzarella'), ('p003', 'tomates'), ('p003', 'salame'), ('p003', 'orégano'),
      ('p004', 'mozzarella'), ('p004', 'salame'), ('p004', 'aceitunas'), ('p004', 'champiñones'),
      ('p005', 'mozzarella'), ('p005', 'tomates cherry'), ('p005', 'bacon'), ('p005', 'orégano'),
      ('p006', 'mozzarella'), ('p006', 'pimientos'), ('p006', 'pollo grillé'), ('p006', 'orégano')
    ) AS relacion(pizza_id, nombre)
    JOIN ingredients i ON i.name = relacion.nombre;
END $$;

COMMIT;

-- Para bases creadas antes de admitir imágenes en PostgreSQL.
ALTER TABLE pizzas
    ADD COLUMN IF NOT EXISTS image_data BYTEA,
    ADD COLUMN IF NOT EXISTS image_type VARCHAR(20);

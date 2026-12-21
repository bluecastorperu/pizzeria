CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL REFERENCES users(id),
    pizza_id VARCHAR(20) NOT NULL REFERENCES pizzas(id),
    PRIMARY KEY (user_id, pizza_id)
);

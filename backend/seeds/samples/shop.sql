-- Orders from a small online store. Prices are in rupees.
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  city        TEXT NOT NULL,
  joined_on   TEXT NOT NULL
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL,
  price      INTEGER NOT NULL,
  in_stock   INTEGER NOT NULL
);

CREATE TABLE orders (
  order_id    INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  ordered_on  TEXT NOT NULL,
  status      TEXT NOT NULL
);

CREATE TABLE order_items (
  order_id   INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity   INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE payments (
  payment_id INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(order_id),
  amount     INTEGER NOT NULL,
  method     TEXT NOT NULL,
  paid_on    TEXT NOT NULL
);

INSERT INTO customers VALUES
  (1, 'Sara Yousaf', 'Lahore', '2026-01-12'),
  (2, 'Danish Raza', 'Karachi', '2026-02-03'),
  (3, 'Mehwish Iqbal', 'Lahore', '2026-02-20'),
  (4, 'Fahad Noor', 'Islamabad', '2026-03-08'),
  (5, 'Komal Shah', 'Multan', '2026-03-15'),
  (6, 'Imran Baig', 'Karachi', '2026-04-01'),
  (7, 'Rabia Saleem', 'Lahore', '2026-04-22'),
  (8, 'Hassan Javed', 'Faisalabad', '2026-05-05'),
  (9, 'Nida Aslam', 'Islamabad', '2026-05-19'),
  (10, 'Talha Mirza', 'Peshawar', '2026-06-02');

INSERT INTO products VALUES
  (1, 'Wireless mouse', 'Electronics', 1800, 40),
  (2, 'Keyboard', 'Electronics', 3200, 25),
  (3, 'USB cable', 'Electronics', 450, 120),
  (4, 'Desk lamp', 'Home', 2400, 18),
  (5, 'Coffee mug', 'Home', 650, 75),
  (6, 'Notebook', 'Stationery', 250, 200),
  (7, 'Gel pens', 'Stationery', 380, 150),
  (8, 'Backpack', 'Bags', 4500, 12),
  (9, 'Water bottle', 'Home', 950, 60),
  (10, 'Laptop sleeve', 'Bags', 1600, 0);

INSERT INTO orders VALUES
  (1, 1, '2026-06-05', 'delivered'),
  (2, 2, '2026-06-07', 'delivered'),
  (3, 1, '2026-06-18', 'delivered'),
  (4, 3, '2026-06-21', 'cancelled'),
  (5, 4, '2026-07-02', 'delivered'),
  (6, 5, '2026-07-09', 'delivered'),
  (7, 6, '2026-07-15', 'shipped'),
  (8, 2, '2026-07-20', 'shipped'),
  (9, 7, '2026-07-28', 'pending'),
  (10, 1, '2026-08-01', 'pending'),
  (11, 8, '2026-08-03', 'delivered'),
  (12, 4, '2026-08-10', 'pending');

INSERT INTO order_items VALUES
  (1, 1, 1), (1, 3, 2),
  (2, 8, 1),
  (3, 6, 5), (3, 7, 2),
  (4, 4, 1),
  (5, 2, 1), (5, 1, 1),
  (6, 5, 4),
  (7, 9, 2), (7, 6, 3),
  (8, 3, 1),
  (9, 2, 1),
  (10, 5, 2), (10, 9, 1),
  (11, 8, 1), (11, 7, 1),
  (12, 1, 2);

INSERT INTO payments VALUES
  (1, 1, 2700, 'card', '2026-06-05'),
  (2, 2, 4500, 'cash', '2026-06-10'),
  (3, 3, 2010, 'card', '2026-06-18'),
  (4, 5, 3000, 'card', '2026-07-02'),
  (5, 5, 2000, 'card', '2026-07-05'),
  (6, 6, 2600, 'cash', '2026-07-12'),
  (7, 7, 2650, 'wallet', '2026-07-15'),
  (8, 8, 450, 'wallet', '2026-07-20'),
  (9, 11, 4880, 'cash', '2026-08-06'),
  (10, 12, 1800, 'card', '2026-08-10');

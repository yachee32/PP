DROP DATABASE IF EXISTS kuzovok;
CREATE DATABASE kuzovok CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kuzovok;

CREATE TABLE roles (
  id TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE users (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  role_id TINYINT UNSIGNED NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE vehicles (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  body_type VARCHAR(40) NOT NULL,
  capacity_kg INT UNSIGNED NOT NULL,
  volume_m3 DECIMAL(5,1) NOT NULL,
  length_m DECIMAL(4,1) NOT NULL,
  description VARCHAR(255),
  image VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE tariffs (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  price_per_km DECIMAL(8,2) NOT NULL,
  min_price DECIMAL(10,2) NOT NULL,
  loading_price DECIMAL(8,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

CREATE TABLE order_statuses (
  id TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE orders (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  tariff_id INT UNSIGNED NOT NULL,
  status_id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  contact_name VARCHAR(100) NOT NULL,
  contact_phone VARCHAR(20) NOT NULL,
  city_from VARCHAR(80) NOT NULL,
  city_to VARCHAR(80) NOT NULL,
  distance_km INT UNSIGNED NOT NULL,
  cargo VARCHAR(255) NOT NULL,
  weight_kg INT UNSIGNED NOT NULL,
  ship_date DATE NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  comment VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (tariff_id) REFERENCES tariffs(id),
  FOREIGN KEY (status_id) REFERENCES order_statuses(id)
);

INSERT INTO roles (name) VALUES ('user'), ('admin');

-- Хэши паролей проставляет db/init.js (admin: admin123, клиенты: user123)
INSERT INTO users (role_id, full_name, email, phone, password_hash) VALUES
(2, 'Администратор', 'admin@kuzovok.ru', '+7 900 000-00-01', 'x'),
(1, 'Иван Петров', 'ivan@mail.ru', '+7 900 111-22-33', 'x'),
(1, 'ООО «Стройторг»', 'stroytorg@mail.ru', '+7 900 444-55-66', 'x');

INSERT INTO vehicles (name, body_type, capacity_kg, volume_m3, length_m, description) VALUES
('ГАЗель Next', 'Тент', 1500, 16.0, 4.2, 'Городские и межгородские перевозки малых партий'),
('ГАЗон Next', 'Бортовой', 5000, 36.0, 6.2, 'Стройматериалы, оборудование, паллеты'),
('Isuzu NQR', 'Рефрижератор', 4500, 28.0, 5.5, 'Перевозка продуктов с температурным режимом'),
('КАМАЗ 5490', 'Тягач + полуприцеп', 20000, 82.0, 13.6, 'Магистральные перевозки крупных партий'),
('Ford Transit', 'Фургон', 1200, 11.0, 3.3, 'Быстрая доставка небольших грузов по городу'),
('Mercedes Sprinter', 'Изотермический фургон', 2000, 18.0, 4.5, 'Перевозка грузов с сохранением температуры'),
('Hyundai HD78', 'Бортовой с манипулятором', 3500, 24.0, 5.0, 'Погрузка и перевозка стройматериалов и оборудования'),
('МАЗ 5440', 'Контейнеровоз', 15000, 60.0, 12.0, 'Перевозка морских контейнеров 20/40 футов'),
('Volvo FH', 'Самосвал', 25000, 18.0, 6.5, 'Песок, щебень, грунт и сыпучие материалы'),
('Scania R450', 'Цистерна', 28000, 30.0, 9.0, 'Перевозка жидких и наливных грузов');

INSERT INTO tariffs (vehicle_id, name, price_per_km, min_price, loading_price) VALUES
(1, 'Город / малый груз', 28.00, 1500.00, 500.00),
(1, 'Межгород', 24.00, 3500.00, 500.00),
(2, 'Стандарт', 38.00, 4500.00, 1200.00),
(3, 'Холод', 52.00, 6000.00, 1500.00),
(4, 'Магистраль', 65.00, 25000.00, 3000.00),
(5, 'Город', 22.00, 1200.00, 400.00),
(6, 'Межгород', 34.00, 4000.00, 800.00),
(7, 'Манипулятор', 45.00, 5000.00, 0.00),
(8, 'Контейнер', 58.00, 18000.00, 2000.00),
(9, 'Карьер / стройка', 48.00, 9000.00, 0.00),
(10, 'Налив', 60.00, 20000.00, 2500.00);

INSERT INTO order_statuses (name) VALUES ('Новая'), ('В работе'), ('Выполнена'), ('Отменена');

INSERT INTO orders (user_id, tariff_id, status_id, contact_name, contact_phone, city_from, city_to, distance_km, cargo, weight_kg, ship_date, price, comment) VALUES
(2, 2, 2, 'Иван Петров', '+7 900 111-22-33', 'Москва', 'Тула', 190, 'Бытовая техника', 900, '2026-12-20', 5060.00, 'Нужен грузчик'),
(3, 3, 1, 'ООО «Стройторг»', '+7 900 444-55-66', 'Москва', 'Рязань', 200, 'Строительные смеси, паллеты', 4000, '2026-12-22', 8800.00, NULL),
(NULL, 1, 3, 'Анна Смирнова', '+7 900 777-88-99', 'Москва', 'Москва', 25, 'Мебель', 300, '2026-12-10', 1500.00, 'Заявка гостя');

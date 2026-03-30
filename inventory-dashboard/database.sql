CREATE DATABASE IF NOT EXISTS inventory_db;
USE inventory_db;

CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO products (sku, name, category, price, stock, status) VALUES
('PRD-8902', 'Industrial Server Rack 42U', 'Hardware', 84900.00, 2, 'Critical'),
('NET-3321', 'Cat6 Ethernet Cable (1000ft)', 'Networking', 18999.00, 4, 'Low'),
('SYS-1150', 'Enterprise Router MX400', 'Networking', 125000.00, 45, 'In Stock'),
('PWR-2200', 'UPS Battery Backup', 'Electrical', 32000.00, 20, 'In Stock'),
('CMP-1104', 'Cooling Fan Module 120mm', 'Components', 2450.00, 15, 'Critical')
ON DUPLICATE KEY UPDATE sku=sku;

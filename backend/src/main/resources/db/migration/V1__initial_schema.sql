-- FlashFood Simulator - Database Initialization Script
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table (Authentication with BCrypt & Role Based Access)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(180) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'ROLE_USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast user authentication queries
CREATE INDEX idx_users_email ON users(email);

-- 2. Products / Menu Catalog
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(120) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Simulation Sessions (User-scoped sessions for IDOR protection)
CREATE TABLE simulation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'RUNNING',
    customer_arrival_interval_ms BIGINT NOT NULL,
    cook_fulfillment_interval_ms BIGINT NOT NULL,
    order_taker_time_ms BIGINT NOT NULL,
    server_delivery_time_ms BIGINT NOT NULL,
    dining_time_ms BIGINT NOT NULL,
    speed_multiplier NUMERIC(4, 2) DEFAULT 1.0,
    max_run_time_seconds BIGINT,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP WITH TIME ZONE,
    total_orders INT DEFAULT 0,
    total_revenue NUMERIC(12, 2) DEFAULT 0.0,
    avg_wait_time_ms BIGINT DEFAULT 0
);

CREATE INDEX idx_sessions_user_id ON simulation_sessions(user_id);

-- 4. Customers in Simulation
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    state VARCHAR(40) NOT NULL DEFAULT 'IN_ARRIVAL_LINE',
    arrived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    picked_up_at TIMESTAMP WITH TIME ZONE,
    dining_finished_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_customers_session ON customers(session_id);

-- 5. Orders (Stores Dual-Promise states: CookPromise and CustomerPromise)
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    order_number INT NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'WAITING_COOK',
    cook_promise_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    customer_promise_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    total_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    cook_started_at TIMESTAMP WITH TIME ZONE,
    cook_finished_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    picked_up_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_orders_session ON orders(session_id);

-- 6. Order Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE RESTRICT,
    product_name VARCHAR(120) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
-- Menu items are managed per restaurant; no demonstration catalog is seeded.

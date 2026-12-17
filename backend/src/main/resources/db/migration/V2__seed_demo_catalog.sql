-- Seed menu catalog for portfolio/simulator demonstration if catalog is empty
INSERT INTO products (name, category, description, price, is_active)
SELECT v.name, v.category, v.description, v.price, TRUE
FROM (VALUES
    ('Smash Burger Clássico', 'Lanches', 'Blend bovino 160g, queijo prato, picles e molho da casa no brioche.', 28.90),
    ('Duplo Bacon Cheddar', 'Lanches', 'Dois burgers 130g, cheddar cremoso e bacon crocante.', 36.90),
    ('Batata Rústica', 'Acompanhamentos', 'Batatas crocantes com alecrim e flor de sal.', 18.50),
    ('Fritas Cheddar & Bacon', 'Acompanhamentos', 'Porção de fritas com cobertura de cheddar e cubos de bacon.', 24.00),
    ('Nuggets Crocantes (8 un)', 'Acompanhamentos', 'Iscas de frango empanadas com molho barbecue.', 22.00),
    ('Milkshake de Morango 400ml', 'Bebidas', 'Sorvete artesanal batido com calda de morango.', 19.90),
    ('Refrigerante Lata 350ml', 'Bebidas', 'Refrigerante gelado tradicional ou zero.', 7.50),
    ('Sundae de Caramelo', 'Sobremesas', 'Sorvete de baunilha com calda quente de caramelo e amendoim.', 14.90)
) AS v(name, category, description, price)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);

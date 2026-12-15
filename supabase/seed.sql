-- ============================================================
-- Nova Market — seed data
-- Store (Schiltigheim), default hours, settings, categories, products.
-- Idempotent: safe to run on a fresh database.
-- ============================================================

-- Store
insert into stores (name, address, postcode, city, timezone, offers_pickup, offers_delivery, sort_order)
values ('Nova Market', '103 Route de Bischwiller', '67300', 'Schiltigheim', 'Europe/Paris', true, false, 1)
on conflict do nothing;

-- Opening hours: Mon-Sat 09:00-20:00, Sun closed
insert into store_hours (store_id, weekday, opens_at, closes_at, is_closed)
select s.id, wd,
  case when wd = 0 then null else time '09:00' end,
  case when wd = 0 then null else time '20:00' end,
  (wd = 0)
from stores s cross join generate_series(0,6) as wd
where s.name = 'Nova Market'
on conflict (store_id, weekday) do nothing;

-- Settings
insert into settings (key, value, is_public) values
  ('shop', '{"name":"Nova Market","tagline":"Votre épicerie à Schiltigheim","email":null,"phone":null}'::jsonb, true),
  ('appearance', '{"primary_hsl":"103 92% 31%","accent_hsl":"32 92% 50%","logo_url":"/logo-nova-market.jpg"}'::jsonb, true),
  ('announcement', '{"enabled":false,"text":""}'::jsonb, true),
  ('ordering', '{"pickup_enabled":true,"delivery_enabled":false,"slot_length_minutes":30,"lead_time_minutes":60,"max_orders_per_slot":8}'::jsonb, true),
  ('payments', '{"pay_at_store":true,"online":false}'::jsonb, true),
  ('notifications', '{"order_email":null,"new_order_sound":true}'::jsonb, true),
  ('legal', '{"mentions_legales":"","cgv":"","privacy":""}'::jsonb, true),
  ('setup', '{"completed":false}'::jsonb, false)
on conflict (key) do nothing;

-- Categories
insert into categories (slug, name, sort_order) values
  ('boulangerie', 'Boulangerie', 1),
  ('boissons', 'Boissons', 2),
  ('laiterie', 'Laiterie', 3),
  ('epices-et-huile', 'Épices et huile', 4),
  ('sauces', 'Sauces', 5),
  ('conserves', 'Conserves', 6),
  ('produits-secs', 'Produits secs', 7),
  ('chips-et-apero', 'Chips & Apéro', 8),
  ('biscuits', 'Biscuits', 9)
on conflict (slug) do nothing;

-- Products
insert into products (category_id, slug, name, unit_label, price_cents, sort_order, is_active) values
  ((select id from categories where slug='boulangerie'), 'baguette', 'Baguette', 'pièce', 69, 1, true),
  ((select id from categories where slug='boulangerie'), 'crepe-salee-pdt-legumes', 'Crêpe salée (pomme de terre et légumes)', 'pièce', 199, 2, true),
  ((select id from categories where slug='boulangerie'), 'samosa-viande-hachee', 'Samosa à la viande hachée', 'pièce', 249, 3, true),
  ((select id from categories where slug='boulangerie'), 'tortilla-25cm', 'Tortilla 25 cm', 'pièce', 249, 4, true),
  ((select id from categories where slug='boulangerie'), 'pain-burger', 'Pain Burger', 'paquet', 179, 5, true),
  ((select id from categories where slug='boulangerie'), 'pain-sandwich', 'Pain Sandwich', 'paquet', 179, 6, true),
  ((select id from categories where slug='boissons'), 'redbull-original', 'Red Bull Original', 'canette', 199, 1, true),
  ((select id from categories where slug='boissons'), 'redbull-mure-vanille', 'Red Bull Mûre Vanille', 'canette', 219, 2, true),
  ((select id from categories where slug='boissons'), 'redbull-pistache', 'Red Bull Pistache', 'canette', 219, 3, true),
  ((select id from categories where slug='boissons'), 'monster-original', 'Monster Original', 'canette', 199, 4, true),
  ((select id from categories where slug='boissons'), 'monster-pomme', 'Monster Pomme', 'canette', 219, 5, true),
  ((select id from categories where slug='boissons'), 'monster-sans-sucre', 'Monster Sans Sucre', 'canette', 219, 6, true),
  ((select id from categories where slug='boissons'), 'coca-cola-sans-sucre-1-5l', 'Coca-Cola Sans Sucre 1,5 L', 'bouteille', 219, 7, true),
  ((select id from categories where slug='boissons'), 'coca-cola-original', 'Coca-Cola Original', 'bouteille', 199, 8, true),
  ((select id from categories where slug='boissons'), 'eau-cristalline-6x1-5l', 'Eau Cristalline 6 x 1,5 L', 'pack', 149, 9, true),
  ((select id from categories where slug='boissons'), 'eau-cristalline-12x50cl', 'Eau Cristalline 12 x 50 cl', 'pack', 449, 10, true),
  ((select id from categories where slug='laiterie'), 'lait-de-france', 'Lait de France', 'bouteille', 149, 1, true),
  ((select id from categories where slug='laiterie'), 'lait-viva', 'Lait Viva', 'bouteille', 149, 2, true),
  ((select id from categories where slug='laiterie'), 'ayran-1l', 'Ayran 1 L', 'bouteille', 159, 3, true),
  ((select id from categories where slug='laiterie'), 'mascarpone', 'Mascarpone', 'pot', 249, 4, true),
  ((select id from categories where slug='laiterie'), 'yaourt-1kg', 'Yaourt 1 kg', 'pot', 279, 5, true),
  ((select id from categories where slug='epices-et-huile'), 'ail-en-poudre-100g', 'Ail en Poudre 100 g', 'pièce', 149, 1, true),
  ((select id from categories where slug='epices-et-huile'), 'cardamome-100g', 'Cardamome 100 g', 'pièce', 899, 2, true),
  ((select id from categories where slug='epices-et-huile'), 'cardamome-50g', 'Cardamome 50 g', 'pièce', 449, 3, true),
  ((select id from categories where slug='epices-et-huile'), 'coriandre-moulue-250g', 'Coriandre Moulue 250 g', 'pièce', 199, 4, true),
  ((select id from categories where slug='sauces'), 'ketchup-500ml', 'Ketchup 500 ml', 'pièce', 299, 1, true),
  ((select id from categories where slug='sauces'), 'mayonnaise-500ml', 'Mayonnaise 500 ml', 'pièce', 299, 2, true),
  ((select id from categories where slug='sauces'), 'algerienne-500ml', 'Sauce Algérienne 500 ml', 'pièce', 299, 3, true),
  ((select id from categories where slug='conserves'), 'dessert-du-ble', 'Dessert du Blé', 'pièce', 299, 1, true),
  ((select id from categories where slug='conserves'), 'hummus', 'Hummus', 'pièce', 249, 2, true),
  ((select id from categories where slug='conserves'), 'concentre-de-tomate-830g', 'Concentré de Tomate 830 g', 'pièce', 250, 3, true),
  ((select id from categories where slug='conserves'), 'haricots-rouges-800g', 'Haricots Rouges 800 g', 'pièce', 199, 4, true),
  ((select id from categories where slug='produits-secs'), 'ble-1kg', 'Blé 1 kg', 'paquet', 119, 1, true),
  ((select id from categories where slug='produits-secs'), 'bulduk-poulet', 'Bulduk Poulet', 'pièce', 199, 2, true),
  ((select id from categories where slug='produits-secs'), 'couscous-1kg', 'Couscous 1 kg', 'paquet', 349, 3, true),
  ((select id from categories where slug='produits-secs'), 'yum-poulet', 'Yum Poulet', 'pièce', 69, 4, true),
  ((select id from categories where slug='produits-secs'), 'haricots-rouges-1kg', 'Haricots Rouges 1 kg', 'paquet', 549, 5, true),
  ((select id from categories where slug='produits-secs'), 'pois-chiches-1kg', 'Pois Chiches 1 kg', 'paquet', 499, 6, true),
  ((select id from categories where slug='chips-et-apero'), 'takis-churros-100g', 'Takis Churros 100 g', 'paquet', 299, 1, true),
  ((select id from categories where slug='chips-et-apero'), 'doritos-chilli-160g', 'Doritos Chilli 160 g', 'paquet', 249, 2, true),
  ((select id from categories where slug='chips-et-apero'), 'pastos-3d-100g', 'Pastos 3D 100 g', 'paquet', 199, 3, true),
  ((select id from categories where slug='chips-et-apero'), 'brets-sauce-curry-125g', 'Bret''s Sauce Curry 125 g', 'paquet', 249, 4, true),
  ((select id from categories where slug='chips-et-apero'), 'lays-barbecue-135g', 'Lay''s Barbecue 135 g', 'paquet', 249, 5, true),
  ((select id from categories where slug='chips-et-apero'), 'pringles-barbecue-175g', 'Pringles Barbecue 175 g', 'paquet', 299, 6, true),
  ((select id from categories where slug='biscuits'), 'browni-gold', 'Browni Gold', 'paquet', 349, 1, true),
  ((select id from categories where slug='biscuits'), 'browni-intense', 'Browni Intense', 'paquet', 349, 2, true),
  ((select id from categories where slug='biscuits'), 'oreo', 'Oreo', 'paquet', 299, 3, true),
  ((select id from categories where slug='biscuits'), 'lu-petit-ecolier', 'LU Petit Écolier', 'paquet', 250, 4, true),
  ((select id from categories where slug='biscuits'), 'kinder-bueno', 'Kinder Bueno', 'pièce', 149, 5, true)
on conflict (slug) do nothing;

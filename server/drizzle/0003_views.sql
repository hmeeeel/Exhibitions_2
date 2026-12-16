CREATE VIEW v_exhibition_cards AS
SELECT
  e.id,
  e.title,
  e.description,
  e.category_id,
  c.name AS category_name,
  e.city_id,
  ci.name AS city_name,
  e.address,
  e.lat,
  e.lng,
  e.start_date,
  e.end_date,
  e.price,
  e.image_url,
  e.saved_count,
  e.created_at,
  e.updated_at
FROM exhibitions e
JOIN categories c ON c.id = e.category_id
JOIN cities ci ON ci.id = e.city_id;

-- v_category_engagement: статистика администратора по категориям.
-- LEFT JOIN - категории без выставок тоже попадают в список (с нулями).
-- count() и sum() возвращают bigint (в JS пришёл бы строкой), поэтому приводим к integer.
CREATE VIEW v_category_engagement AS
SELECT
  c.id AS category_id,
  c.name AS category_name,
  count(e.id)::integer AS exhibitions_count,
  coalesce(sum(e.saved_count), 0)::integer AS saved_total
FROM categories c
LEFT JOIN exhibitions e ON e.category_id = c.id
GROUP BY c.id, c.name;

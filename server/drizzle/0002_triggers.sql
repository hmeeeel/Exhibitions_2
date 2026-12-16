CREATE OR REPLACE FUNCTION fn_touch_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
 
CREATE TRIGGER trg_touch_users
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();
 
CREATE TRIGGER trg_touch_exhibitions
  BEFORE UPDATE ON exhibitions
  FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();
 
CREATE TRIGGER trg_touch_submissions
  BEFORE UPDATE ON submissions
  FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();
 

-- trg_saved_count: поддерживает exhibitions.saved_count при добавлении и удалении из личного списка,
-- чтобы статистика популярности читалась без подсчёта строк при каждом запросе.
-- TG_OP - какая операция вызвала триггер; NEW - добавленная строка, OLD - удалённая.
CREATE OR REPLACE FUNCTION fn_saved_count() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE exhibitions SET saved_count = saved_count + 1 WHERE id = NEW.exhibition_id;
  ELSE
    UPDATE exhibitions SET saved_count = saved_count - 1 WHERE id = OLD.exhibition_id;
  END IF;
  -- Для AFTER-триггера возвращаемое значение не используется.
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
 
CREATE TRIGGER trg_saved_count
  AFTER INSERT OR DELETE ON saved_exhibitions
  FOR EACH ROW EXECUTE FUNCTION fn_saved_count();

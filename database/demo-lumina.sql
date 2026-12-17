-- Demostración académica propia, adicional al conjunto NetflixDB docente.
BEGIN;
DO $$
DECLARE
  demo_series_id bigint;
BEGIN
  SELECT id INTO demo_series_id FROM tv_show
  WHERE title = 'Lúmina: Memorias de la Mitad del Mundo';
  IF demo_series_id IS NULL THEN
    INSERT INTO tv_show (title, locale, available_globally, created_date, modified_date)
    VALUES ('Lúmina: Memorias de la Mitad del Mundo', 'es-EC', false, clock_timestamp(), clock_timestamp())
    RETURNING id INTO demo_series_id;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM season WHERE tv_show_id = demo_series_id
      AND title = 'Ecuador: historias que conectan' AND season_number = 1
  ) THEN
    INSERT INTO season (title, tv_show_id, season_number, runtime, created_date, modified_date)
    VALUES ('Ecuador: historias que conectan', demo_series_id, 1, 240, clock_timestamp(), clock_timestamp());
  END IF;
END $$;
COMMIT;


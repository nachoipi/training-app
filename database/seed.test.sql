-- FitCore — LOCAL TEST seed (only applied by `npm run db:test:reset`, never on
-- Supabase). Adds the multi-coach scenario on top of seed.sql.
-- Every password is '123456' (same bcrypt hash as seed.sql).
--
--   test_trainer1  Test Trainer    (from seed.sql)
--   test_trainer2  Test Trainer 2  second coach
--   test_athlete1  Test Athlete    (from seed.sql) coach: trainer1
--   test_athlete2  Test Athlete 2  coaches: trainer1 AND trainer2
--   test_athlete3  Test Free       no coach (free athlete)

INSERT INTO users (id, email, password_hash, role, name, avatar, username) VALUES
    ('test_trainer2', 'test_trainer2@fitcore.com', '$2a$10$QvQSeNXOD0th7J6D8dHOIOXN.uK.Yh3XVTvrDPKW/Trgj9eVU7NfO', 'trainer', 'Test Trainer 2', 'T', 'test_trainer2'),
    ('test_athlete2', 'test_athlete2@fitcore.com', '$2a$10$QvQSeNXOD0th7J6D8dHOIOXN.uK.Yh3XVTvrDPKW/Trgj9eVU7NfO', 'athlete', 'Test Athlete 2', 'T', 'test_athlete2'),
    ('test_athlete3', 'test_free@fitcore.com',     '$2a$10$QvQSeNXOD0th7J6D8dHOIOXN.uK.Yh3XVTvrDPKW/Trgj9eVU7NfO', 'athlete', 'Test Free',      'F', 'test_free')
ON CONFLICT (id) DO NOTHING;

INSERT INTO athlete_professionals (athlete_id, professional_id, kind, status) VALUES
    ('test_athlete2', 'test_trainer1', 'coach', 'active'),
    ('test_athlete2', 'test_trainer2', 'coach', 'active')
ON CONFLICT (athlete_id, professional_id) DO NOTHING;

-- One published 1-week / 1-day plan per coach for the shared athlete, and one
-- for test_athlete1, so per-coach isolation can be checked.
INSERT INTO planifications (id, athlete_id, created_by, name, weeks, week_days, status) VALUES
    ('test_plan_t1_a1', 'test_athlete1', 'test_trainer1', 'Plan T1 · Atleta 1', 1,
     '[[{"dayNumber": 1, "blocks": [{"label": "A", "exercises": [{"position": "A1", "kind": "exercise", "exerciseId": "", "exerciseName": "Sentadilla", "series": "3", "reps": "8", "medida": "Peso", "carga": "40", "comentario": ""}]}]}]]', 'published'),
    ('test_plan_t1_a2', 'test_athlete2', 'test_trainer1', 'Plan T1 · Atleta 2', 1,
     '[[{"dayNumber": 1, "blocks": [{"label": "A", "exercises": [{"position": "A1", "kind": "exercise", "exerciseId": "", "exerciseName": "Peso muerto", "series": "3", "reps": "5", "medida": "Peso", "carga": "60", "comentario": ""}]}]}]]', 'published'),
    ('test_plan_t2_a2', 'test_athlete2', 'test_trainer2', 'Plan T2 · Atleta 2', 1,
     '[[{"dayNumber": 1, "blocks": [{"label": "A", "exercises": [{"position": "A1", "kind": "exercise", "exerciseId": "", "exerciseName": "Press banca", "series": "3", "reps": "10", "medida": "Peso", "carga": "30", "comentario": ""}]}]}]]', 'published')
ON CONFLICT (id) DO NOTHING;

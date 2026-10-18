-- 002: Create cities table

CREATE TABLE cities (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    region      VARCHAR(100) NOT NULL,
    country     VARCHAR(100) NOT NULL DEFAULT 'Ethiopia',
    latitude    NUMERIC(10,7),
    longitude   NUMERIC(10,7),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (name, region)
);

CREATE INDEX idx_cities_active ON cities(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_cities_name ON cities(name);

-- Seed Ethiopian cities
INSERT INTO cities (name, region) VALUES
('Addis Ababa', 'Addis Ababa'),
('Adama', 'Oromia'),
('Bahir Dar', 'Amhara'),
('Hawassa', 'Sidama'),
('Mekelle', 'Tigray'),
('Dire Dawa', 'Dire Dawa'),
('Jimma', 'Oromia'),
('Gondar', 'Amhara'),
('Dessie', 'Amhara'),
('Shashamane', 'Oromia');

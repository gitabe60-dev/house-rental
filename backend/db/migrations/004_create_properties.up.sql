-- 004: Create properties, property_images, amenities, property_amenities

CREATE TABLE properties (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    property_type       property_type NOT NULL,
    city_id             UUID NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
    sub_admin_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    owner_id            UUID REFERENCES users(id) ON DELETE SET NULL,
    address             TEXT NOT NULL,
    sub_city            VARCHAR(100),
    woreda              VARCHAR(100),
    latitude            NUMERIC(10,7),
    longitude           NUMERIC(10,7),
    monthly_price       NUMERIC(12,2) NOT NULL CHECK (monthly_price >= 0),
    currency            VARCHAR(3) NOT NULL DEFAULT 'ETB',
    bedrooms            SMALLINT CHECK (bedrooms >= 0),
    bathrooms           SMALLINT CHECK (bathrooms >= 0),
    area_sqm            NUMERIC(8,2) CHECK (area_sqm >= 0),
    floor_number        SMALLINT,
    total_floors        SMALLINT,
    is_furnished        BOOLEAN NOT NULL DEFAULT FALSE,
    has_parking         BOOLEAN NOT NULL DEFAULT FALSE,
    has_water           BOOLEAN NOT NULL DEFAULT TRUE,
    has_electricity     BOOLEAN NOT NULL DEFAULT TRUE,
    has_internet        BOOLEAN NOT NULL DEFAULT FALSE,
    is_available        BOOLEAN NOT NULL DEFAULT TRUE,
    available_from      DATE,
    is_verified         BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at         TIMESTAMPTZ,
    view_count          INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_properties_city ON properties(city_id);
CREATE INDEX idx_properties_type ON properties(property_type);
CREATE INDEX idx_properties_owner ON properties(owner_id);
CREATE INDEX idx_properties_sub_admin ON properties(sub_admin_id);
CREATE INDEX idx_properties_available ON properties(is_available)
    WHERE is_available = TRUE AND deleted_at IS NULL;
CREATE INDEX idx_properties_city_type ON properties(city_id, property_type);
CREATE INDEX idx_properties_price ON properties(monthly_price);
CREATE INDEX idx_properties_search ON properties
    USING GIN (to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Property Images
CREATE TABLE property_images (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    image_url       VARCHAR(500) NOT NULL,
    thumbnail_url   VARCHAR(500),
    caption         VARCHAR(200),
    display_order   SMALLINT NOT NULL DEFAULT 0,
    is_primary      BOOLEAN NOT NULL DEFAULT FALSE,
    file_size_kb    INT,
    mime_type       VARCHAR(50),
    uploaded_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_property_images_property ON property_images(property_id);
CREATE UNIQUE INDEX idx_property_images_primary
    ON property_images(property_id) WHERE is_primary = TRUE;

-- Amenities master list
CREATE TABLE amenities (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL UNIQUE,
    icon_name   VARCHAR(50),
    category    VARCHAR(50),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Property ↔ Amenity
CREATE TABLE property_amenities (
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    amenity_id  UUID NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (property_id, amenity_id)
);

-- Seed amenities
INSERT INTO amenities (name, icon_name, category) VALUES
('Wi-Fi', 'wifi', 'utilities'),
('Generator', 'zap', 'utilities'),
('Elevator', 'arrow-up', 'building'),
('Parking', 'car', 'building'),
('Security Guard', 'shield', 'safety'),
('Water Tank', 'droplet', 'utilities'),
('Furnished', 'sofa', 'interior'),
('Air Conditioning', 'wind', 'interior'),
('Balcony', 'sun', 'interior'),
('CCTV', 'camera', 'safety'),
('Gym', 'activity', 'facilities'),
('Swimming Pool', 'droplets', 'facilities'),
('Garden', 'tree', 'exterior'),
('Solar Power', 'sun', 'utilities'),
('Laundry', 'wind', 'interior');

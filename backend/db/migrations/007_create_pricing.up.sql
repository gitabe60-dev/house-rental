-- 007: Price settings and service fees

CREATE TABLE price_settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id         UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    property_type   property_type NOT NULL,
    monthly_price   NUMERIC(12,2) NOT NULL CHECK (monthly_price >= 0),
    currency        VARCHAR(3) NOT NULL DEFAULT 'ETB',
    effective_from  DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_to    DATE,
    set_by          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (city_id, property_type, effective_from)
);

CREATE INDEX idx_price_settings_city ON price_settings(city_id);
CREATE INDEX idx_price_settings_type ON price_settings(property_type);

CREATE TABLE service_fees (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    fee_type    VARCHAR(20) NOT NULL CHECK (fee_type IN ('percentage', 'fixed')),
    value       NUMERIC(10,2) NOT NULL CHECK (value >= 0),
    applies_to  property_type,
    city_id     UUID REFERENCES cities(id) ON DELETE CASCADE,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

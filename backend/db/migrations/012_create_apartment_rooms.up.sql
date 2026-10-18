-- 012: Apartment rooms (one apartment holds many rooms)

CREATE TYPE room_status AS ENUM ('available', 'booked', 'maintenance', 'unavailable');

CREATE TYPE room_type AS ENUM ('studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_bedroom', 'shared', 'other');

CREATE TABLE apartment_rooms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_number     VARCHAR(20) NOT NULL,
    room_type       room_type NOT NULL DEFAULT 'one_bedroom',
    floor_number    SMALLINT,
    area_sqm        NUMERIC(8,2),
    monthly_price   NUMERIC(12,2) NOT NULL CHECK (monthly_price >= 0),
    currency        VARCHAR(3) NOT NULL DEFAULT 'ETB',
    max_occupants   SMALLINT NOT NULL DEFAULT 1,
    is_furnished    BOOLEAN NOT NULL DEFAULT FALSE,
    has_private_bathroom BOOLEAN NOT NULL DEFAULT TRUE,
    has_balcony     BOOLEAN NOT NULL DEFAULT FALSE,
    status          room_status NOT NULL DEFAULT 'available',
    description     TEXT,
    current_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
    available_from  DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (property_id, room_number)
);

CREATE INDEX idx_rooms_property ON apartment_rooms(property_id);
CREATE INDEX idx_rooms_status ON apartment_rooms(status);
CREATE INDEX idx_rooms_type ON apartment_rooms(room_type);

CREATE TRIGGER trg_rooms_updated
    BEFORE UPDATE ON apartment_rooms
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Add room_id to bookings so a booking can reference a specific room
ALTER TABLE bookings ADD COLUMN room_id UUID REFERENCES apartment_rooms(id) ON DELETE SET NULL;
CREATE INDEX idx_bookings_room ON bookings(room_id);

-- 005: Create bookings and booking_status_history

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE bookings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code        VARCHAR(20) NOT NULL UNIQUE,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    property_id         UUID NOT NULL REFERENCES properties(id) ON DELETE RESTRICT,
    owner_id            UUID REFERENCES users(id) ON DELETE SET NULL,
    sub_admin_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    check_in_date       DATE NOT NULL,
    check_out_date      DATE NOT NULL,
    number_of_guests    SMALLINT NOT NULL DEFAULT 1 CHECK (number_of_guests > 0),
    number_of_months    SMALLINT NOT NULL DEFAULT 1 CHECK (number_of_months > 0),
    monthly_price       NUMERIC(12,2) NOT NULL,
    subtotal            NUMERIC(12,2) NOT NULL,
    service_fee         NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount        NUMERIC(12,2) NOT NULL,
    currency            VARCHAR(3) NOT NULL DEFAULT 'ETB',
    status              booking_status NOT NULL DEFAULT 'pending',
    special_requests    TEXT,
    cancellation_reason TEXT,
    cancelled_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    cancelled_at        TIMESTAMPTZ,
    confirmed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_booking_dates CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_booking_amounts CHECK (total_amount >= 0)
);

-- Prevent double bookings on confirmed/checked_in
ALTER TABLE bookings
ADD CONSTRAINT no_overlapping_confirmed_bookings
EXCLUDE USING gist (
    property_id WITH =,
    daterange(check_in_date, check_out_date, '[]') WITH &&
)
WHERE (status IN ('confirmed', 'checked_in'));

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_property ON bookings(property_id);
CREATE INDEX idx_bookings_owner ON bookings(owner_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_dates ON bookings(check_in_date, check_out_date);
CREATE INDEX idx_bookings_code ON bookings(booking_code);

-- Booking status audit trail
CREATE TABLE booking_status_history (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id  UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    old_status  booking_status,
    new_status  booking_status NOT NULL,
    changed_by  UUID REFERENCES users(id) ON DELETE SET NULL,
    reason      TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_booking_history_booking ON booking_status_history(booking_id);

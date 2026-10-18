-- 006: Create payments and payment_verifications

CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_code        VARCHAR(20) NOT NULL UNIQUE,
    booking_id          UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    method              payment_method NOT NULL,
    amount              NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency            VARCHAR(3) NOT NULL DEFAULT 'ETB',
    transaction_id      VARCHAR(100) NOT NULL,
    screenshot_url      VARCHAR(500) NOT NULL,
    screenshot_hash     VARCHAR(64),
    payer_name          VARCHAR(150),
    payer_phone         VARCHAR(20),
    payment_date        TIMESTAMPTZ,
    notes               TEXT,
    status              payment_status NOT NULL DEFAULT 'pending',
    verified_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at         TIMESTAMPTZ,
    rejection_reason    TEXT,
    refund_amount       NUMERIC(12,2),
    refunded_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (booking_id, transaction_id)
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_method ON payments(method);
CREATE INDEX idx_payments_txn ON payments(transaction_id);
CREATE INDEX idx_payments_created ON payments(created_at DESC);

-- Admin verification log
CREATE TABLE payment_verifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id  UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    verifier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    action      VARCHAR(20) NOT NULL CHECK (action IN ('approved', 'rejected', 'flagged')),
    remarks     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_verif_payment ON payment_verifications(payment_id);
CREATE INDEX idx_payment_verif_verifier ON payment_verifications(verifier_id);

-- 010: Triggers and views

-- Auto-update updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cities_updated
    BEFORE UPDATE ON cities FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_users_updated
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_properties_updated
    BEFORE UPDATE ON properties FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_bookings_updated
    BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_payments_updated
    BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_price_settings_updated
    BEFORE UPDATE ON price_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_support_tickets_updated
    BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- VIEWS
-- ============================================================

CREATE VIEW v_property_summary AS
SELECT
    p.id,
    p.title,
    p.property_type,
    c.name AS city_name,
    c.id AS city_id,
    p.monthly_price,
    p.currency,
    p.is_available,
    p.is_verified,
    p.address,
    p.bedrooms,
    p.bathrooms,
    p.area_sqm,
    p.is_furnished,
    u.full_name AS owner_name,
    u.id AS owner_id,
    u.phone AS owner_phone,
    pi_primary.image_url AS primary_image,
    COUNT(DISTINCT pi.id) AS image_count,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'confirmed') AS confirmed_bookings,
    COALESCE(AVG(r.rating), 0) AS avg_rating,
    COUNT(DISTINCT r.id) AS review_count
FROM properties p
JOIN cities c ON c.id = p.city_id
LEFT JOIN users u ON u.id = p.owner_id
LEFT JOIN property_images pi ON pi.property_id = p.id
LEFT JOIN property_images pi_primary ON pi_primary.property_id = p.id AND pi_primary.is_primary = TRUE
LEFT JOIN bookings b ON b.property_id = p.id
LEFT JOIN reviews r ON r.property_id = p.id AND r.is_published = TRUE
WHERE p.deleted_at IS NULL
GROUP BY p.id, c.name, c.id, u.full_name, u.id, u.phone, pi_primary.image_url;

CREATE VIEW v_pending_payments AS
SELECT
    pay.id,
    pay.payment_code,
    b.booking_code,
    u.full_name AS payer_name,
    u.email AS payer_email,
    u.phone AS payer_phone,
    pay.method,
    pay.amount,
    pay.currency,
    pay.transaction_id,
    pay.screenshot_url,
    pay.payer_name AS submitted_payer_name,
    pay.created_at,
    p.title AS property_title,
    p.property_type,
    c.name AS city_name
FROM payments pay
JOIN bookings b ON b.id = pay.booking_id
JOIN users u ON u.id = pay.user_id
JOIN properties p ON p.id = b.property_id
JOIN cities c ON c.id = p.city_id
WHERE pay.status IN ('pending', 'under_review')
ORDER BY pay.created_at ASC;

CREATE VIEW v_owner_dashboard AS
SELECT
    p.owner_id,
    COUNT(DISTINCT p.id) AS total_properties,
    COUNT(DISTINCT b.id) AS total_bookings,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'confirmed') AS confirmed_bookings,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'pending') AS pending_bookings,
    COALESCE(SUM(pay.amount) FILTER (WHERE pay.status = 'verified'), 0) AS total_revenue_etb
FROM properties p
LEFT JOIN bookings b ON b.property_id = p.id
LEFT JOIN payments pay ON pay.booking_id = b.id
WHERE p.deleted_at IS NULL
GROUP BY p.owner_id;

CREATE VIEW v_sub_admin_dashboard AS
SELECT
    p.sub_admin_id,
    c.name AS city_name,
    COUNT(DISTINCT p.id) AS total_properties,
    COUNT(DISTINCT p.id) FILTER (WHERE p.property_type = 'house') AS total_houses,
    COUNT(DISTINCT p.id) FILTER (WHERE p.property_type = 'apartment') AS total_apartments,
    COUNT(DISTINCT p.id) FILTER (WHERE p.property_type = 'office') AS total_offices,
    COUNT(DISTINCT p.id) FILTER (WHERE p.property_type = 'other') AS total_others,
    COUNT(DISTINCT b.id) AS total_bookings,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'confirmed') AS confirmed_bookings,
    COALESCE(SUM(pay.amount) FILTER (WHERE pay.status = 'verified'), 0) AS total_revenue_etb
FROM properties p
JOIN cities c ON c.id = p.city_id
LEFT JOIN bookings b ON b.property_id = p.id
LEFT JOIN payments pay ON pay.booking_id = b.id
WHERE p.deleted_at IS NULL
GROUP BY p.sub_admin_id, c.name;

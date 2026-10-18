DROP VIEW IF EXISTS v_sub_admin_dashboard;
DROP VIEW IF EXISTS v_owner_dashboard;
DROP VIEW IF EXISTS v_pending_payments;
DROP VIEW IF EXISTS v_property_summary;

DROP TRIGGER IF EXISTS trg_support_tickets_updated ON support_tickets;
DROP TRIGGER IF EXISTS trg_price_settings_updated ON price_settings;
DROP TRIGGER IF EXISTS trg_payments_updated ON payments;
DROP TRIGGER IF EXISTS trg_bookings_updated ON bookings;
DROP TRIGGER IF EXISTS trg_properties_updated ON properties;
DROP TRIGGER IF EXISTS trg_users_updated ON users;
DROP TRIGGER IF EXISTS trg_cities_updated ON cities;

DROP FUNCTION IF EXISTS set_updated_at();

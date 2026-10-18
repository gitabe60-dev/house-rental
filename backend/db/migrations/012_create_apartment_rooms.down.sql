ALTER TABLE bookings DROP COLUMN IF EXISTS room_id;
DROP TABLE IF EXISTS apartment_rooms;
DROP TYPE IF EXISTS room_type;
DROP TYPE IF EXISTS room_status;

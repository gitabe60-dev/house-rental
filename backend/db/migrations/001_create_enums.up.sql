-- 001: Create all ENUM types

CREATE TYPE user_role AS ENUM ('super_admin', 'sub_admin', 'owner', 'user');

CREATE TYPE property_type AS ENUM ('house', 'apartment', 'office', 'other');

CREATE TYPE booking_status AS ENUM (
    'pending', 'confirmed', 'checked_in', 'checked_out',
    'cancelled', 'rejected', 'expired'
);

CREATE TYPE payment_method AS ENUM (
    'telebirr', 'cbe_birr', 'awash_birr', 'dashen_birr',
    'bank_transfer', 'chapa', 'cash'
);

CREATE TYPE payment_status AS ENUM (
    'pending', 'under_review', 'verified', 'rejected', 'refunded'
);

CREATE TYPE notification_type AS ENUM (
    'booking_created', 'booking_confirmed', 'booking_cancelled',
    'payment_submitted', 'payment_verified', 'payment_rejected',
    'account_created', 'password_reset', 'support_reply', 'system'
);

CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');

CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'urgent');

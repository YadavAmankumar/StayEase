USE stayease_db;

-- 1. Create room_types table (one Standard Room category per hotel)
CREATE TABLE IF NOT EXISTS room_types (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hotel_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL DEFAULT 'Standard Room',
    total_rooms INT NOT NULL,
    CONSTRAINT uq_room_types_hotel_id UNIQUE (hotel_id),
    CONSTRAINT fk_room_types_hotel
        FOREIGN KEY (hotel_id) REFERENCES hotels(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_room_types_total_rooms
        CHECK (total_rooms > 0)
);

-- 2. Create bookings table (each row represents exactly 1 room)
CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(30) NOT NULL,
    room_type_id BIGINT NOT NULL,
    guest_name VARCHAR(150) NOT NULL,
    guest_email VARCHAR(150) NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_bookings_reference UNIQUE (booking_reference),
    CONSTRAINT fk_bookings_room_type
        FOREIGN KEY (room_type_id) REFERENCES room_types(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_bookings_dates
        CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_bookings_total_price
        CHECK (total_price >= 0),
    CONSTRAINT chk_bookings_status
        CHECK (status IN ('CONFIRMED', 'CANCELLED')),
    INDEX idx_bookings_availability (room_type_id, status, check_in_date, check_out_date),
    INDEX idx_bookings_guest_email (guest_email)
);

-- 3. Seed one Standard Room category (total_rooms = 5) for each existing hotel
-- Safe to re-run: inserts only for hotels that do not yet have a room_types row
INSERT INTO room_types (hotel_id, name, total_rooms)
SELECT h.id, 'Standard Room', 5
FROM hotels h
WHERE NOT EXISTS (
    SELECT 1
    FROM room_types rt
    WHERE rt.hotel_id = h.id
);

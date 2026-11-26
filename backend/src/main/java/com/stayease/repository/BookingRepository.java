package com.stayease.repository;

import com.stayease.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
            SELECT COUNT(b)
            FROM Booking b
            WHERE b.roomType.id = :roomTypeId
              AND b.status = com.stayease.entity.Booking.BookingStatus.CONFIRMED
              AND b.checkInDate < :checkOutDate
              AND b.checkOutDate > :checkInDate
            """)
    long countOverlappingConfirmedBookings(
            @Param("roomTypeId") Long roomTypeId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate);

    Optional<Booking> findByBookingReferenceIgnoreCaseAndGuestEmailIgnoreCase(
            String bookingReference,
            String guestEmail);

    boolean existsByBookingReference(String bookingReference);
}

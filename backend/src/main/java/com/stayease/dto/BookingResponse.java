package com.stayease.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record BookingResponse(
        String bookingReference,
        Long hotelId,
        String hotelName,
        String hotelLocation,
        String roomTypeName,
        String guestName,
        String guestEmail,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        long nights,
        BigDecimal totalPrice,
        String status,
        Instant createdAt
) {
}

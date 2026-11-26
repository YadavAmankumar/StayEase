package com.stayease.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record AvailabilityResponse(
        Long hotelId,
        String hotelName,
        String roomTypeName,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        long nights,
        int totalRooms,
        long bookedRooms,
        long availableRooms,
        boolean available,
        BigDecimal pricePerNight,
        BigDecimal estimatedTotalPrice
) {
}

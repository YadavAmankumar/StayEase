package com.stayease.dto;

import java.math.BigDecimal;

public record SmartMatchResponse(
        Long hotelId,
        String hotelName,
        String location,
        String description,
        String imageUrl,
        double rating,
        String roomTypeName,
        long availableRooms,
        int totalRooms,
        BigDecimal pricePerNight,
        long nights,
        BigDecimal estimatedTotalPrice,
        int matchScore,
        String matchReason
) {
}

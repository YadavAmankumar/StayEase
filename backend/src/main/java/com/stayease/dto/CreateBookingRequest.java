package com.stayease.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateBookingRequest(
        @NotNull(message = "Hotel ID is required")
        Long hotelId,

        @NotBlank(message = "Guest name is required")
        @Size(max = 150, message = "Guest name must be at most 150 characters")
        String guestName,

        @NotBlank(message = "Guest email is required")
        @Email(message = "Guest email must be a valid email address")
        @Size(max = 150, message = "Guest email must be at most 150 characters")
        String guestEmail,

        @NotNull(message = "Check-in date is required")
        LocalDate checkInDate,

        @NotNull(message = "Check-out date is required")
        LocalDate checkOutDate
) {
}

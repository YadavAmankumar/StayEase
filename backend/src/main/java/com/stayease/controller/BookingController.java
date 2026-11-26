package com.stayease.controller;

import com.stayease.dto.AvailabilityResponse;
import com.stayease.dto.BookingResponse;
import com.stayease.dto.CreateBookingRequest;
import com.stayease.dto.SmartMatchResponse;
import com.stayease.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@CrossOrigin(origins = "http://localhost:4200")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/availability")
    public AvailabilityResponse checkAvailability(
            @RequestParam Long hotelId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        return bookingService.checkAvailability(hotelId, checkIn, checkOut);
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody CreateBookingRequest request) {
        BookingResponse created = bookingService.createBooking(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/lookup")
    public BookingResponse lookupBooking(
            @RequestParam String reference,
            @RequestParam String email) {
        return bookingService.lookupBooking(reference, email);
    }

    @PatchMapping("/{reference}/cancel")
    public BookingResponse cancelBooking(
            @PathVariable String reference,
            @RequestParam String email) {
        return bookingService.cancelBooking(reference, email);
    }

    @GetMapping("/smart-match")
    public List<SmartMatchResponse> smartMatch(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut,
            @RequestParam(required = false) BigDecimal maxBudget,
            @RequestParam(required = false, defaultValue = "BALANCED") String preference,
            @RequestParam(required = false) String keyword) {
        return bookingService.smartMatch(checkIn, checkOut, maxBudget, preference, keyword);
    }
}

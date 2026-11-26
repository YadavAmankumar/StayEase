package com.stayease.service;

import com.stayease.dto.AvailabilityResponse;
import com.stayease.dto.BookingResponse;
import com.stayease.dto.CreateBookingRequest;
import com.stayease.dto.SmartMatchResponse;
import com.stayease.entity.Booking;
import com.stayease.entity.Booking.BookingStatus;
import com.stayease.entity.Hotel;
import com.stayease.entity.RoomType;
import com.stayease.exception.BadRequestException;
import com.stayease.exception.ConflictException;
import com.stayease.exception.ResourceNotFoundException;
import com.stayease.repository.BookingRepository;
import com.stayease.repository.RoomTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class BookingService {

    private static final String REFERENCE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int REFERENCE_LENGTH = 8;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RoomTypeRepository roomTypeRepository;
    private final BookingRepository bookingRepository;

    public BookingService(RoomTypeRepository roomTypeRepository, BookingRepository bookingRepository) {
        this.roomTypeRepository = roomTypeRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse checkAvailability(Long hotelId, LocalDate checkInDate, LocalDate checkOutDate) {
        validateDates(checkInDate, checkOutDate);

        RoomType roomType = roomTypeRepository.findByHotelId(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with ID: " + hotelId));

        long bookedRooms = bookingRepository.countOverlappingConfirmedBookings(
                roomType.getId(), checkInDate, checkOutDate);
        long availableRooms = Math.max(0, roomType.getTotalRooms() - bookedRooms);

        Hotel hotel = roomType.getHotel();
        long nights = ChronoUnit.DAYS.between(checkInDate, checkOutDate);
        BigDecimal estimatedTotalPrice = hotel.getPricePerNight().multiply(BigDecimal.valueOf(nights));

        return new AvailabilityResponse(
                hotel.getId(),
                hotel.getName(),
                roomType.getName(),
                checkInDate,
                checkOutDate,
                nights,
                roomType.getTotalRooms(),
                bookedRooms,
                availableRooms,
                availableRooms > 0,
                hotel.getPricePerNight(),
                estimatedTotalPrice
        );
    }

    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request) {
        validateDates(request.checkInDate(), request.checkOutDate());

        // Lock only the room_types row to serialize concurrent bookings for the same hotel
        RoomType roomType = roomTypeRepository.findByHotelIdForUpdate(request.hotelId())
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with ID: " + request.hotelId()));

        long bookedRooms = bookingRepository.countOverlappingConfirmedBookings(
                roomType.getId(), request.checkInDate(), request.checkOutDate());

        if (bookedRooms >= roomType.getTotalRooms()) {
            throw new ConflictException("No rooms available for the selected dates");
        }

        Hotel hotel = roomType.getHotel();
        long nights = ChronoUnit.DAYS.between(request.checkInDate(), request.checkOutDate());
        BigDecimal totalPrice = hotel.getPricePerNight().multiply(BigDecimal.valueOf(nights));

        Booking booking = new Booking();
        booking.setBookingReference(generateUniqueReference());
        booking.setRoomType(roomType);
        booking.setGuestName(request.guestName().trim());
        booking.setGuestEmail(request.guestEmail().trim());
        booking.setCheckInDate(request.checkInDate());
        booking.setCheckOutDate(request.checkOutDate());
        booking.setTotalPrice(totalPrice);
        booking.setStatus(BookingStatus.CONFIRMED);

        Booking saved = bookingRepository.save(booking);
        return toResponse(saved, roomType, hotel);
    }

    @Transactional(readOnly = true)
    public BookingResponse lookupBooking(String reference, String email) {
        Booking booking = findBookingByReferenceAndEmail(reference, email);
        RoomType roomType = booking.getRoomType();
        Hotel hotel = roomType.getHotel();
        return toResponse(booking, roomType, hotel);
    }

    @Transactional
    public BookingResponse cancelBooking(String reference, String email) {
        Booking booking = findBookingByReferenceAndEmail(reference, email);

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new ConflictException("Booking is already cancelled");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        Booking saved = bookingRepository.save(booking);
        RoomType roomType = saved.getRoomType();
        Hotel hotel = roomType.getHotel();
        return toResponse(saved, roomType, hotel);
    }

    @Transactional(readOnly = true)
    public List<SmartMatchResponse> smartMatch(
            LocalDate checkInDate,
            LocalDate checkOutDate,
            BigDecimal maxBudget,
            String preference,
            String keyword) {
        validateDates(checkInDate, checkOutDate);

        if (maxBudget != null && maxBudget.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Max budget must be greater than zero");
        }

        String normalizedPref = (preference == null || preference.isBlank())
                ? "BALANCED"
                : preference.trim().toUpperCase(Locale.ROOT);
        String normalizedKeyword = (keyword == null) ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        long nights = ChronoUnit.DAYS.between(checkInDate, checkOutDate);

        List<RoomType> roomTypes = roomTypeRepository.findAllWithHotel();
        List<SmartMatchResponse> matches = new ArrayList<>();

        for (RoomType roomType : roomTypes) {
            Hotel hotel = roomType.getHotel();
            if (maxBudget != null && hotel.getPricePerNight().compareTo(maxBudget) > 0) {
                continue;
            }
            if (!normalizedKeyword.isEmpty() && !matchesKeyword(hotel, normalizedKeyword)) {
                continue;
            }

            long bookedRooms = bookingRepository.countOverlappingConfirmedBookings(
                    roomType.getId(), checkInDate, checkOutDate);
            long availableRooms = roomType.getTotalRooms() - bookedRooms;
            if (availableRooms <= 0) {
                continue;
            }

            BigDecimal estimatedTotal = hotel.getPricePerNight().multiply(BigDecimal.valueOf(nights));
            int score = computeMatchScore(hotel, availableRooms, roomType.getTotalRooms(), maxBudget, normalizedPref);
            String reason = buildMatchReason(hotel, availableRooms, maxBudget, normalizedPref);

            matches.add(new SmartMatchResponse(
                    hotel.getId(),
                    hotel.getName(),
                    hotel.getLocation(),
                    hotel.getDescription(),
                    hotel.getImageUrl(),
                    hotel.getRating(),
                    roomType.getName(),
                    availableRooms,
                    roomType.getTotalRooms(),
                    hotel.getPricePerNight(),
                    nights,
                    estimatedTotal,
                    score,
                    reason
            ));
        }

        Comparator<SmartMatchResponse> comparator = switch (normalizedPref) {
            case "BEST_VALUE" -> Comparator
                    .comparing(SmartMatchResponse::pricePerNight)
                    .thenComparing(SmartMatchResponse::rating, Comparator.reverseOrder());
            case "TOP_RATED" -> Comparator
                    .comparing(SmartMatchResponse::rating, Comparator.reverseOrder())
                    .thenComparing(SmartMatchResponse::pricePerNight);
            default -> Comparator
                    .comparingInt(SmartMatchResponse::matchScore).reversed()
                    .thenComparing(SmartMatchResponse::rating, Comparator.reverseOrder());
        };
        matches.sort(comparator);
        return matches;
    }

    private boolean matchesKeyword(Hotel hotel, String keyword) {
        String combined = (hotel.getName() + " " + hotel.getLocation() + " "
                + (hotel.getDescription() == null ? "" : hotel.getDescription()))
                .toLowerCase(Locale.ROOT);
        return combined.contains(keyword);
    }

    private int computeMatchScore(
            Hotel hotel,
            long availableRooms,
            int totalRooms,
            BigDecimal maxBudget,
            String preference) {
        double ratingScore = (hotel.getRating() / 5.0) * 50.0;
        double price = hotel.getPricePerNight().doubleValue();
        double budgetCeiling = (maxBudget != null) ? maxBudget.doubleValue() : 8000.0;
        double valueRatio = Math.max(0.0, Math.min(1.0, (budgetCeiling - price) / Math.max(1000.0, budgetCeiling) + 0.35));
        double valueScore = valueRatio * 35.0;
        double availabilityScore = ((double) availableRooms / Math.max(1, totalRooms)) * 15.0;

        if ("BEST_VALUE".equals(preference)) {
            valueScore *= 1.25;
        } else if ("TOP_RATED".equals(preference)) {
            ratingScore *= 1.25;
        }
        return (int) Math.min(99, Math.max(55, Math.round(ratingScore + valueScore + availabilityScore)));
    }

    private String buildMatchReason(Hotel hotel, long availableRooms, BigDecimal maxBudget, String preference) {
        StringBuilder sb = new StringBuilder();
        if ("TOP_RATED".equals(preference)) {
            sb.append("Top-rated stay (").append(hotel.getRating()).append("★)");
        } else if ("BEST_VALUE".equals(preference)) {
            sb.append("Great nightly value at ₹").append(hotel.getPricePerNight().toPlainString());
        } else {
            sb.append("Balanced pick (").append(hotel.getRating()).append("★)");
        }
        if (maxBudget != null) {
            sb.append(" • Within ₹").append(maxBudget.toPlainString()).append(" budget");
        }
        sb.append(" • ").append(availableRooms)
                .append(availableRooms == 1 ? " room left" : " rooms available");
        return sb.toString();
    }

    private Booking findBookingByReferenceAndEmail(String reference, String email) {
        if (reference == null || reference.isBlank()) {
            throw new BadRequestException("Booking reference is required");
        }
        if (email == null || email.isBlank()) {
            throw new BadRequestException("Guest email is required");
        }
        return bookingRepository.findByBookingReferenceIgnoreCaseAndGuestEmailIgnoreCase(
                        reference.trim(), email.trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Booking not found for the provided reference and email"));
    }

    private void validateDates(LocalDate checkInDate, LocalDate checkOutDate) {
        if (checkInDate == null || checkOutDate == null) {
            throw new BadRequestException("Check-in and check-out dates are required");
        }
        if (checkInDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Check-in date cannot be in the past");
        }
        if (!checkOutDate.isAfter(checkInDate)) {
            throw new BadRequestException("Check-out date must be after check-in date");
        }
    }

    private String generateUniqueReference() {
        String reference;
        do {
            StringBuilder sb = new StringBuilder("SE-");
            for (int i = 0; i < REFERENCE_LENGTH; i++) {
                sb.append(REFERENCE_CHARS.charAt(RANDOM.nextInt(REFERENCE_CHARS.length())));
            }
            reference = sb.toString();
        } while (bookingRepository.existsByBookingReference(reference));
        return reference;
    }

    private BookingResponse toResponse(Booking booking, RoomType roomType, Hotel hotel) {
        long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());
        return new BookingResponse(
                booking.getBookingReference(),
                hotel.getId(),
                hotel.getName(),
                hotel.getLocation(),
                roomType.getName(),
                booking.getGuestName(),
                booking.getGuestEmail(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                nights,
                booking.getTotalPrice(),
                booking.getStatus().name(),
                booking.getCreatedAt()
        );
    }
}

package com.stayease;

import com.stayease.dto.CreateBookingRequest;
import com.stayease.entity.Booking;
import com.stayease.exception.ConflictException;
import com.stayease.repository.BookingRepository;
import com.stayease.service.BookingService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class BookingFlowIntegrationTest {

    private static final String TEST_EMAIL_SUFFIX = "@test.stayease.local";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private BookingRepository bookingRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        cleanTestBookings();
    }

    @AfterEach
    void tearDown() {
        cleanTestBookings();
    }

    private void cleanTestBookings() {
        List<Booking> testBookings = bookingRepository.findAll().stream()
                .filter(b -> b.getGuestEmail() != null && b.getGuestEmail().endsWith(TEST_EMAIL_SUFFIX))
                .toList();
        if (!testBookings.isEmpty()) {
            bookingRepository.deleteAll(testBookings);
        }
    }

    @Test
    void hotelsAndHealthEndpointsWork() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/hotels"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(get("/api/hotels/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void fullBookingLookupCancelAndOverlapFlow() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(10);
        LocalDate checkOut = LocalDate.now().plusDays(13); // 3 nights
        String email = "alice" + TEST_EMAIL_SUFFIX;

        mockMvc.perform(get("/api/bookings/availability")
                        .param("hotelId", "1")
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableRooms").value(5))
                .andExpect(jsonPath("$.nights").value(3))
                .andExpect(jsonPath("$.estimatedTotalPrice").value(13500.0));

        String payload = """
                {
                  "hotelId": 1,
                  "guestName": "Alice Tester",
                  "guestEmail": "%s",
                  "checkInDate": "%s",
                  "checkOutDate": "%s"
                }
                """.formatted(email, checkIn, checkOut);

        MvcResult createResult = mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingReference", startsWith("SE-")))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.totalPrice").value(13500.0))
                .andReturn();

        String body = createResult.getResponse().getContentAsString();
        String ref = body.split("\"bookingReference\":\"")[1].split("\"")[0];

        // Overlapping date reduces availability from 5 to 4
        mockMvc.perform(get("/api/bookings/availability")
                        .param("hotelId", "1")
                        .param("checkIn", checkIn.plusDays(1).toString())
                        .param("checkOut", checkOut.plusDays(1).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableRooms").value(4));

        // Back-to-back stay starting on checkOut date does NOT overlap
        mockMvc.perform(get("/api/bookings/availability")
                        .param("hotelId", "1")
                        .param("checkIn", checkOut.toString())
                        .param("checkOut", checkOut.plusDays(2).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableRooms").value(5));

        // Lookup succeeds with matching email (case-insensitive)
        mockMvc.perform(get("/api/bookings/lookup")
                        .param("reference", ref)
                        .param("email", email.toUpperCase()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.guestName").value("Alice Tester"));

        // Lookup with wrong email returns 404
        mockMvc.perform(get("/api/bookings/lookup")
                        .param("reference", ref)
                        .param("email", "wrong" + TEST_EMAIL_SUFFIX))
                .andExpect(status().isNotFound());

        // Cancel releases availability back to 5
        mockMvc.perform(patch("/api/bookings/" + ref + "/cancel")
                        .param("email", email))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/bookings/availability")
                        .param("hotelId", "1")
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableRooms").value(5));

        // Second cancellation returns 409 Conflict
        mockMvc.perform(patch("/api/bookings/" + ref + "/cancel")
                        .param("email", email))
                .andExpect(status().isConflict());
    }

    @Test
    void validationAndSmartMatchWork() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(5);
        LocalDate checkOut = LocalDate.now().plusDays(7);

        String invalidPayload = """
                {
                  "hotelId": 1,
                  "guestName": "",
                  "guestEmail": "not-an-email",
                  "checkInDate": "%s",
                  "checkOutDate": "%s"
                }
                """.formatted(checkOut, checkIn);

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/bookings/smart-match")
                        .param("checkIn", checkIn.toString())
                        .param("checkOut", checkOut.toString())
                        .param("maxBudget", "5000")
                        .param("preference", "BEST_VALUE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].matchScore", greaterThanOrEqualTo(55)));
    }

    @Test
    void concurrentLastRoomPreventsOverbooking() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(30);
        LocalDate checkOut = LocalDate.now().plusDays(32);

        // Fill 4 of 5 rooms on hotel 2
        for (int i = 1; i <= 4; i++) {
            bookingService.createBooking(new CreateBookingRequest(
                    2L,
                    "Prebook " + i,
                    "prebook" + i + TEST_EMAIL_SUFFIX,
                    checkIn,
                    checkOut
            ));
        }

        // Two threads simultaneously try to book the 5th (last) room
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();

        Future<?> f1 = executor.submit(() -> runConcurrentBook(
                ready, start, successes, conflicts, "racer1" + TEST_EMAIL_SUFFIX, checkIn, checkOut));
        Future<?> f2 = executor.submit(() -> runConcurrentBook(
                ready, start, successes, conflicts, "racer2" + TEST_EMAIL_SUFFIX, checkIn, checkOut));

        ready.await();
        start.countDown();
        f1.get();
        f2.get();
        executor.shutdown();

        assertEquals(1, successes.get(), "Exactly one booking should succeed for the last room");
        assertEquals(1, conflicts.get(), "Exactly one booking should fail with ConflictException");
    }

    private void runConcurrentBook(
            CountDownLatch ready,
            CountDownLatch start,
            AtomicInteger successes,
            AtomicInteger conflicts,
            String email,
            LocalDate checkIn,
            LocalDate checkOut) {
        try {
            ready.countDown();
            start.await();
            bookingService.createBooking(new CreateBookingRequest(
                    2L, "Concurrent Guest", email, checkIn, checkOut));
            successes.incrementAndGet();
        } catch (ConflictException ex) {
            conflicts.incrementAndGet();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            fail("Interrupted during concurrency test");
        }
    }
}

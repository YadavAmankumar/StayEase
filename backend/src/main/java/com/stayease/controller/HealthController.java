package com.stayease.controller;

import com.stayease.repository.HotelRepository;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@CrossOrigin(origins = "http://localhost:4200")
public class HealthController {

    private final HotelRepository hotelRepository;

    public HealthController(HotelRepository hotelRepository) {
        this.hotelRepository = hotelRepository;
    }

    @GetMapping("/api/health")
    public Map<String, String> healthCheck() {
        long hotelCount = hotelRepository.count();
        return Map.of(
                "status", "UP",
                "application", "StayEase",
                "database", "MySQL Connected (" + hotelCount + " hotels)"
        );
    }
}

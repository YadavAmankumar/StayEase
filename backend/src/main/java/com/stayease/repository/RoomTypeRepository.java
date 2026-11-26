package com.stayease.repository;

import com.stayease.entity.RoomType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    Optional<RoomType> findByHotelId(Long hotelId);

    @Query("SELECT rt FROM RoomType rt JOIN FETCH rt.hotel ORDER BY rt.hotel.id")
    List<RoomType> findAllWithHotel();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rt FROM RoomType rt WHERE rt.hotel.id = :hotelId")
    Optional<RoomType> findByHotelIdForUpdate(@Param("hotelId") Long hotelId);
}

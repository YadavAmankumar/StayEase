# StayEase – Design Notes

## 1. Project Overview

StayEase is a hotel booking portal developed as part of an academic assignment.

The application allows users to browse hotels, check room availability, make reservations and manage existing bookings.

The main objective was to build a simple booking process with proper availability checks and price calculation.

## 2. Technology Stack

- Frontend: Angular and TypeScript
- Backend: Java and Spring Boot
- Database: MySQL
- API: REST APIs
- Backend build tool: Maven

## 3. Application Structure

The project is divided into three main parts:

**Frontend:** Handles hotel listings, search, hotel details, booking forms and booking management.

**Backend:** Handles hotel data, availability checks, booking creation, price calculation, cancellation and recommendations.

**Database:** Stores hotel information, room categories and booking records.

## 4. Database Design

The application uses three main tables.

### Hotels
Stores hotel information such as name, location, description, price and rating.

### Room Types
Stores room categories linked to hotels. Each hotel has one Standard Room category with a defined room capacity.

### Bookings
Stores guest details, booking reference, room type, check-in date, check-out date, total price and booking status.

A booking represents one room.

## 5. Booking Process

1. The user selects a hotel.
2. The user chooses check-in and check-out dates.
3. The backend checks room availability.
4. The user enters their name and email.
5. The backend calculates the number of nights.
6. The total price is calculated using the room's nightly price.
7. A unique booking reference is generated.
8. The booking is saved with CONFIRMED status.

## 6. Room Availability

A room is considered occupied when an existing confirmed booking overlaps with the requested dates.

The overlap condition is:

Existing check-in < Requested check-out

AND

Existing check-out > Requested check-in

This allows one guest to check out on the same date another guest checks in.

The backend uses a database lock while checking and creating a booking to reduce the risk of two users booking the same last available room simultaneously.

Cancelled bookings are not counted as occupied rooms, so their room capacity becomes available again.

## 7. Booking Management

Users can retrieve a booking using its unique booking reference and guest email address.

A confirmed booking can be cancelled. Its status changes to CANCELLED, and the room becomes available for another reservation.

## 8. Additional Feature – Smart Stay Match

Smart Stay Match is an additional recommendation feature.

The user enters travel dates, maximum nightly budget, preferred location or vibe, and a priority.

The application checks available hotels and ranks suitable options using a rule-based approach.

It is intended to make hotel selection easier without requiring a complex recommendation system.

## 9. Validation and Error Handling

The backend checks important booking conditions:

- Check-in date cannot be in the past.
- Check-out date must be after check-in.
- Guest name and email are required.
- Room availability is checked before confirming a booking.
- A booking reference and email must match when retrieving a booking.

The application returns appropriate error responses for invalid requests, missing records and unavailable rooms.

## 10. Current Scope and Limitations

The current version focuses on the hotel search and reservation process.

The following features are outside the project scope:

- User login and registration
- Online payment processing
- Hotel administration panel
- Production deployment

The project currently uses sample hotel data and one Standard Room category per hotel.

## 11. Possible Improvements

- Add more room categories.
- Integrate an online payment gateway.
- Add user accounts and booking history.
- Add an administration panel for hotel management.
- Deploy the application for public use.

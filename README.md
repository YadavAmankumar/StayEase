# StayEase – Hotel Booking Portal

## About the Project

StayEase is a hotel booking website developed as part of an academic assignment. It allows users to explore hotels, check room availability, make bookings, and manage their reservations.

The project uses Angular for the frontend, Java Spring Boot for the backend, and MySQL for database management.

## Features

- View available hotels and their details.
- Search hotels by location.
- Filter hotels based on budget.
- Check room availability for selected dates.
- Book a hotel room using guest details.
- Automatically calculate the total booking price.
- Generate a unique booking reference.
- View bookings using booking reference and email.
- Cancel existing bookings.
- Smart Stay Match – recommends suitable hotels based on budget, location, dates, and preferences.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | Java, Spring Boot |
| Database | MySQL |
| API | REST API |
| Build Tools | Maven, npm |

## Project Structure

```text
StayEase/
├── backend/
├── frontend/
├── database/
├── docs/
├── screenshots/
├── README.md
└── DESIGN.md
```

## Requirements

- Java 17
- Node.js and npm
- Angular CLI
- MySQL Server

## How to Run the Project

### 1. Database Setup

Create the database in MySQL:

```sql
CREATE DATABASE stayease_db;
```

Configure your MySQL credentials in:

`backend/src/main/resources/application.properties`

Run the database setup script:

```bash
mysql -u root -p stayease_db < database/01_create_room_types_and_bookings.sql
```

The five sample hotel records must also be present in the `hotels` table.

### 2. Start Backend

```bash
cd backend
./mvnw spring-boot:run
```

Backend URL: `http://localhost:8080`

### 3. Start Frontend

Open another terminal:

```bash
cd frontend
npm install
npx ng serve
```

Frontend URL: `http://localhost:4200`

## Smart Stay Match

Smart Stay Match is the additional feature of this project. It helps users find suitable hotels based on their travel dates, budget, location, and selected preferences.

It uses a simple rule-based recommendation approach.

## Testing

The backend test suite completed with 5 tests and no failures during development.

The main booking flow was also tested manually, including booking creation, price calculation, booking lookup, email validation, and cancellation.

## Project Scope

This project focuses on the basic hotel booking process. Online payments, user login, hotel administration, and production deployment are not included.

## Development Information

- Approximate development time: [Add your actual time]
- AI assistance: AI tools were used for development assistance and troubleshooting. The application was run and tested locally by the student.
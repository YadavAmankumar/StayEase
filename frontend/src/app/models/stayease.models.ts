export interface Hotel {
  id: number;
  name: string;
  location: string;
  description: string;
  pricePerNight: number;
  rating: number;
  imageUrl: string;
}

export interface AvailabilityResponse {
  hotelId: number;
  hotelName: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalRooms: number;
  bookedRooms: number;
  availableRooms: number;
  available: boolean;
  pricePerNight: number;
  estimatedTotalPrice: number;
}

export interface CreateBookingRequest {
  hotelId: number;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
}

export interface BookingResponse {
  bookingReference: string;
  hotelId: number;
  hotelName: string;
  hotelLocation: string;
  roomTypeName: string;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  createdAt: string;
}

export interface SmartMatchResponse {
  hotelId: number;
  hotelName: string;
  location: string;
  description: string;
  imageUrl: string;
  rating: number;
  roomTypeName: string;
  availableRooms: number;
  totalRooms: number;
  pricePerNight: number;
  nights: number;
  estimatedTotalPrice: number;
  matchScore: number;
  matchReason: string;
}

export type MatchPreference = 'BALANCED' | 'BEST_VALUE' | 'TOP_RATED';

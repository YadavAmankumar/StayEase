import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AvailabilityResponse,
  BookingResponse,
  CreateBookingRequest,
  Hotel,
  MatchPreference,
  SmartMatchResponse,
} from '../models/stayease.models';

@Injectable({
  providedIn: 'root',
})
export class StayEaseApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api';

  getAllHotels(): Observable<Hotel[]> {
    return this.http.get<Hotel[]>(`${this.apiBase}/hotels`);
  }

  searchHotels(location: string): Observable<Hotel[]> {
    const params = new HttpParams().set('location', location);
    return this.http.get<Hotel[]>(`${this.apiBase}/hotels/search`, { params });
  }

  getHotelById(id: number): Observable<Hotel> {
    return this.http.get<Hotel>(`${this.apiBase}/hotels/${id}`);
  }

  checkAvailability(
    hotelId: number,
    checkIn: string,
    checkOut: string
  ): Observable<AvailabilityResponse> {
    const params = new HttpParams()
      .set('hotelId', hotelId)
      .set('checkIn', checkIn)
      .set('checkOut', checkOut);
    return this.http.get<AvailabilityResponse>(`${this.apiBase}/bookings/availability`, { params });
  }

  createBooking(request: CreateBookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.apiBase}/bookings`, request);
  }

  lookupBooking(reference: string, email: string): Observable<BookingResponse> {
    const params = new HttpParams().set('reference', reference).set('email', email);
    return this.http.get<BookingResponse>(`${this.apiBase}/bookings/lookup`, { params });
  }

  cancelBooking(reference: string, email: string): Observable<BookingResponse> {
    const params = new HttpParams().set('email', email);
    return this.http.patch<BookingResponse>(
      `${this.apiBase}/bookings/${encodeURIComponent(reference)}/cancel`,
      {},
      { params }
    );
  }

  smartMatch(
    checkIn: string,
    checkOut: string,
    maxBudget?: number | null,
    preference: MatchPreference = 'BALANCED',
    keyword?: string
  ): Observable<SmartMatchResponse[]> {
    let params = new HttpParams()
      .set('checkIn', checkIn)
      .set('checkOut', checkOut)
      .set('preference', preference);

    if (maxBudget && maxBudget > 0) {
      params = params.set('maxBudget', maxBudget);
    }
    if (keyword && keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    return this.http.get<SmartMatchResponse[]>(`${this.apiBase}/bookings/smart-match`, { params });
  }
}

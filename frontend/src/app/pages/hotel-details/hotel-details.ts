import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AvailabilityResponse, Hotel } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import {
  FALLBACK_HOTEL_IMAGE,
  addDaysIso,
  extractApiError,
  todayIso,
} from '../../utils/stayease.utils';

@Component({
  selector: 'app-hotel-details',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <a routerLink="/hotels" class="back-link">&larr; Back to Explore Hotels</a>

        @if (loadingHotel()) {
          <div class="status-box">Loading hotel details...</div>
        } @else if (hotelError()) {
          <div class="alert alert-error">{{ hotelError() }}</div>
        } @else if (hotel(); as h) {
          <div class="details-layout">
            <div class="details-main card">
              <div class="details-image-wrap">
                <img
                  [src]="h.imageUrl || fallbackImage"
                  [alt]="h.name"
                  (error)="onImgError($event)"
                />
                <span class="badge-rating details-rating">★ {{ h.rating.toFixed(1) }}</span>
              </div>

              <div class="details-body">
                <span class="eyebrow">{{ h.location }}</span>
                <h1>{{ h.name }}</h1>
                <p class="details-desc">{{ h.description }}</p>

                <div class="room-info-box">
                  <div>
                    <h3>Room Category: Standard Room</h3>
                    <p>1 room per booking • Instant booking reference • Free cancellation</p>
                  </div>
                  <div class="price-block">
                    <span class="price-amount">
                      {{ h.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}
                    </span>
                    <span class="price-unit">/ night</span>
                  </div>
                </div>
              </div>
            </div>

            <aside class="card availability-panel">
              <h2>Check Room Availability</h2>
              <p class="panel-sub">Select your stay dates to verify live room inventory.</p>

              <form (ngSubmit)="checkAvailability()" class="stack-form">
                <div class="form-group">
                  <label for="checkIn">Check-in Date</label>
                  <input
                    id="checkIn"
                    type="date"
                    [min]="minDate"
                    [(ngModel)]="checkInDate"
                    name="checkInDate"
                    required
                  />
                </div>

                <div class="form-group">
                  <label for="checkOut">Check-out Date</label>
                  <input
                    id="checkOut"
                    type="date"
                    [min]="checkInDate || minDate"
                    [(ngModel)]="checkOutDate"
                    name="checkOutDate"
                    required
                  />
                </div>

                <button type="submit" class="btn btn-primary btn-full" [disabled]="checkingAvailability()">
                  {{ checkingAvailability() ? 'Checking...' : 'Check Availability' }}
                </button>
              </form>

              @if (availabilityError()) {
                <div class="alert alert-error mt-md">{{ availabilityError() }}</div>
              }

              @if (availability(); as avail) {
                <div class="availability-result mt-md" [class.sold-out]="!avail.available">
                  <div class="avail-row">
                    <span>Room Type</span>
                    <strong>{{ avail.roomTypeName }}</strong>
                  </div>
                  <div class="avail-row">
                    <span>Availability</span>
                    <strong [class.text-teal]="avail.available" [class.text-danger]="!avail.available">
                      {{ avail.availableRooms }} of {{ avail.totalRooms }} rooms left
                    </strong>
                  </div>
                  <div class="avail-row">
                    <span>Stay Duration</span>
                    <strong>{{ avail.nights }} night(s)</strong>
                  </div>
                  <div class="avail-row total-row">
                    <span>Estimated Total</span>
                    <strong>
                      {{ avail.estimatedTotalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                    </strong>
                  </div>

                  <button
                    type="button"
                    class="btn btn-teal btn-full mt-sm"
                    [disabled]="!avail.available"
                    (click)="proceedToBook()"
                  >
                    {{ avail.available ? 'Book This Room' : 'Sold Out for Selected Dates' }}
                  </button>
                </div>
              }
            </aside>
          </div>
        }
      </div>
    </section>
  `,
})
export class HotelDetailsComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly minDate = todayIso();
  protected checkInDate = addDaysIso(1);
  protected checkOutDate = addDaysIso(3);

  protected readonly hotel = signal<Hotel | null>(null);
  protected readonly loadingHotel = signal(true);
  protected readonly hotelError = signal('');

  protected readonly availability = signal<AvailabilityResponse | null>(null);
  protected readonly checkingAvailability = signal(false);
  protected readonly availabilityError = signal('');

  protected readonly fallbackImage = FALLBACK_HOTEL_IMAGE;

  ngOnInit(): void {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    const qCheckIn = this.route.snapshot.queryParamMap.get('checkIn');
    const qCheckOut = this.route.snapshot.queryParamMap.get('checkOut');
    if (qCheckIn) this.checkInDate = qCheckIn;
    if (qCheckOut) this.checkOutDate = qCheckOut;

    if (!idParam || Number.isNaN(idParam)) {
      this.hotelError.set('Invalid hotel ID.');
      this.loadingHotel.set(false);
      return;
    }

    this.api.getHotelById(idParam).subscribe({
      next: (data) => {
        this.hotel.set(data);
        this.loadingHotel.set(false);
        this.checkAvailability();
      },
      error: (err) => {
        this.hotelError.set(extractApiError(err, 'Hotel not found.'));
        this.loadingHotel.set(false);
      },
    });
  }

  protected checkAvailability(): void {
    const h = this.hotel();
    if (!h) return;

    if (!this.checkInDate || !this.checkOutDate || this.checkOutDate <= this.checkInDate) {
      this.availability.set(null);
      this.availabilityError.set('Check-out date must be after check-in date.');
      return;
    }

    this.checkingAvailability.set(true);
    this.availabilityError.set('');

    this.api.checkAvailability(h.id, this.checkInDate, this.checkOutDate).subscribe({
      next: (res) => {
        this.availability.set(res);
        this.checkingAvailability.set(false);
      },
      error: (err) => {
        this.availability.set(null);
        this.availabilityError.set(extractApiError(err, 'Could not check availability.'));
        this.checkingAvailability.set(false);
      },
    });
  }

  protected proceedToBook(): void {
    const h = this.hotel();
    if (!h) return;
    this.router.navigate(['/book', h.id], {
      queryParams: {
        checkIn: this.checkInDate,
        checkOut: this.checkOutDate,
      },
    });
  }

  protected onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== this.fallbackImage) {
      img.src = this.fallbackImage;
    }
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AvailabilityResponse, BookingResponse, Hotel } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import { addDaysIso, extractApiError, todayIso } from '../../utils/stayease.utils';

@Component({
  selector: 'app-booking-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        @if (loadingHotel()) {
          <div class="status-box">Loading booking details...</div>
        } @else if (hotelError()) {
          <div class="alert alert-error">{{ hotelError() }}</div>
          <a routerLink="/hotels" class="btn btn-outline mt-md">Back to Hotels</a>
        } @else if (confirmation(); as booking) {
          <div class="confirmation-card card">
            <div class="confirm-banner">
              <span class="confirm-check">&#10003;</span>
              <div>
                <span class="eyebrow eyebrow-light">Booking Confirmed</span>
                <h1>Your Stay Is Reserved!</h1>
              </div>
            </div>

            <div class="confirm-ref-box">
              <div>
                <span class="ref-label">Unique Booking Reference</span>
                <strong class="ref-code">{{ booking.bookingReference }}</strong>
              </div>
              <button type="button" class="btn btn-outline btn-sm" (click)="copyReference(booking.bookingReference)">
                {{ copied() ? 'Copied!' : 'Copy Reference' }}
              </button>
            </div>

            <div class="summary-grid">
              <div class="summary-item">
                <span>Hotel</span>
                <strong>{{ booking.hotelName }} ({{ booking.hotelLocation }})</strong>
              </div>
              <div class="summary-item">
                <span>Room Category</span>
                <strong>{{ booking.roomTypeName }} (1 Room)</strong>
              </div>
              <div class="summary-item">
                <span>Guest Name</span>
                <strong>{{ booking.guestName }}</strong>
              </div>
              <div class="summary-item">
                <span>Guest Email</span>
                <strong>{{ booking.guestEmail }}</strong>
              </div>
              <div class="summary-item">
                <span>Check-in</span>
                <strong>{{ booking.checkInDate }}</strong>
              </div>
              <div class="summary-item">
                <span>Check-out</span>
                <strong>{{ booking.checkOutDate }} ({{ booking.nights }} nights)</strong>
              </div>
              <div class="summary-item">
                <span>Total Paid / Due</span>
                <strong class="text-teal">
                  {{ booking.totalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                </strong>
              </div>
              <div class="summary-item">
                <span>Status</span>
                <span class="status-pill status-confirmed">{{ booking.status }}</span>
              </div>
            </div>

            <div class="confirm-actions">
              <a
                routerLink="/manage"
                [queryParams]="{ reference: booking.bookingReference, email: booking.guestEmail }"
                class="btn btn-primary"
              >
                Manage / Cancel Booking
              </a>
              <a routerLink="/hotels" class="btn btn-outline">Explore More Hotels</a>
            </div>
          </div>
        } @else if (hotel(); as h) {
          <a [routerLink]="['/hotels', h.id]" class="back-link">&larr; Back to {{ h.name }}</a>

          <div class="booking-layout">
            <div class="card booking-form-card">
              <h1>Complete Your Booking</h1>
              <p class="panel-sub">Enter guest details for your Standard Room reservation.</p>

              @if (submitError()) {
                <div class="alert alert-error mb-md">{{ submitError() }}</div>
              }

              <form (ngSubmit)="submitBooking()" class="stack-form">
                <div class="form-row-2">
                  <div class="form-group">
                    <label for="bookCheckIn">Check-in Date</label>
                    <input
                      id="bookCheckIn"
                      type="date"
                      [min]="minDate"
                      [(ngModel)]="checkInDate"
                      name="checkInDate"
                      (ngModelChange)="refreshAvailability()"
                      required
                    />
                  </div>
                  <div class="form-group">
                    <label for="bookCheckOut">Check-out Date</label>
                    <input
                      id="bookCheckOut"
                      type="date"
                      [min]="checkInDate || minDate"
                      [(ngModel)]="checkOutDate"
                      name="checkOutDate"
                      (ngModelChange)="refreshAvailability()"
                      required
                    />
                  </div>
                </div>

                <div class="form-group">
                  <label for="guestName">Guest Full Name</label>
                  <input
                    id="guestName"
                    type="text"
                    [(ngModel)]="guestName"
                    name="guestName"
                    placeholder="e.g. Aarav Sharma"
                    maxlength="150"
                    required
                  />
                </div>

                <div class="form-group">
                  <label for="guestEmail">Guest Email Address</label>
                  <input
                    id="guestEmail"
                    type="email"
                    [(ngModel)]="guestEmail"
                    name="guestEmail"
                    placeholder="e.g. aarav@example.com"
                    maxlength="150"
                    required
                  />
                  <small class="field-hint">
                    You will use this email + booking reference to look up or cancel your booking.
                  </small>
                </div>

                @if (validationError()) {
                  <div class="alert alert-error">{{ validationError() }}</div>
                }

                <button
                  type="submit"
                  class="btn btn-teal btn-full"
                  [disabled]="submitting() || (availability() !== null && !availability()!.available)"
                >
                  {{ submitting() ? 'Confirming Reservation...' : 'Confirm Booking' }}
                </button>
              </form>
            </div>

            <aside class="card summary-panel">
              <h2>Stay Summary</h2>
              <div class="summary-hotel-head">
                <strong>{{ h.name }}</strong>
                <span>{{ h.location }} • ★ {{ h.rating.toFixed(1) }}</span>
              </div>

              @if (availabilityError()) {
                <div class="alert alert-error mt-sm">{{ availabilityError() }}</div>
              } @else if (availability(); as avail) {
                <div class="availability-result mt-sm" [class.sold-out]="!avail.available">
                  <div class="avail-row">
                    <span>Room Category</span>
                    <strong>{{ avail.roomTypeName }} (1 Room)</strong>
                  </div>
                  <div class="avail-row">
                    <span>Rooms Left</span>
                    <strong [class.text-teal]="avail.available" [class.text-danger]="!avail.available">
                      {{ avail.availableRooms }} / {{ avail.totalRooms }}
                    </strong>
                  </div>
                  <div class="avail-row">
                    <span>Nightly Rate</span>
                    <strong>{{ avail.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                  </div>
                  <div class="avail-row">
                    <span>Nights</span>
                    <strong>{{ avail.nights }}</strong>
                  </div>
                  <div class="avail-row total-row">
                    <span>Total Price</span>
                    <strong>
                      {{ avail.estimatedTotalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                    </strong>
                  </div>
                </div>
              } @else {
                <div class="status-box mt-sm">Checking room availability...</div>
              }
            </aside>
          </div>
        }
      </div>
    </section>
  `,
})
export class BookingPageComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);
  private readonly route = inject(ActivatedRoute);

  protected readonly minDate = todayIso();
  protected checkInDate = addDaysIso(1);
  protected checkOutDate = addDaysIso(3);
  protected guestName = '';
  protected guestEmail = '';

  protected readonly hotel = signal<Hotel | null>(null);
  protected readonly loadingHotel = signal(true);
  protected readonly hotelError = signal('');

  protected readonly availability = signal<AvailabilityResponse | null>(null);
  protected readonly availabilityError = signal('');

  protected readonly validationError = signal('');
  protected readonly submitError = signal('');
  protected readonly submitting = signal(false);

  protected readonly confirmation = signal<BookingResponse | null>(null);
  protected readonly copied = signal(false);

  ngOnInit(): void {
    const hotelId = Number(this.route.snapshot.paramMap.get('id'));
    const qCheckIn = this.route.snapshot.queryParamMap.get('checkIn');
    const qCheckOut = this.route.snapshot.queryParamMap.get('checkOut');
    if (qCheckIn) this.checkInDate = qCheckIn;
    if (qCheckOut) this.checkOutDate = qCheckOut;

    if (!hotelId || Number.isNaN(hotelId)) {
      this.hotelError.set('Invalid hotel selected.');
      this.loadingHotel.set(false);
      return;
    }

    this.api.getHotelById(hotelId).subscribe({
      next: (data) => {
        this.hotel.set(data);
        this.loadingHotel.set(false);
        this.refreshAvailability();
      },
      error: (err) => {
        this.hotelError.set(extractApiError(err, 'Hotel not found.'));
        this.loadingHotel.set(false);
      },
    });
  }

  protected refreshAvailability(): void {
    const h = this.hotel();
    if (!h) return;

    if (!this.checkInDate || !this.checkOutDate || this.checkOutDate <= this.checkInDate) {
      this.availability.set(null);
      this.availabilityError.set('Check-out date must be after check-in date.');
      return;
    }

    this.availabilityError.set('');
    this.api.checkAvailability(h.id, this.checkInDate, this.checkOutDate).subscribe({
      next: (res) => this.availability.set(res),
      error: (err) => {
        this.availability.set(null);
        this.availabilityError.set(extractApiError(err, 'Unable to verify availability.'));
      },
    });
  }

  protected submitBooking(): void {
    const h = this.hotel();
    if (!h) return;

    this.validationError.set('');
    this.submitError.set('');

    if (!this.checkInDate || !this.checkOutDate || this.checkOutDate <= this.checkInDate) {
      this.validationError.set('Please choose a valid check-out date after check-in.');
      return;
    }
    if (this.checkInDate < this.minDate) {
      this.validationError.set('Check-in date cannot be in the past.');
      return;
    }
    if (!this.guestName.trim()) {
      this.validationError.set('Please enter the guest full name.');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(this.guestEmail.trim())) {
      this.validationError.set('Please enter a valid email address.');
      return;
    }

    this.submitting.set(true);
    this.api
      .createBooking({
        hotelId: h.id,
        guestName: this.guestName.trim(),
        guestEmail: this.guestEmail.trim(),
        checkInDate: this.checkInDate,
        checkOutDate: this.checkOutDate,
      })
      .subscribe({
        next: (res) => {
          this.confirmation.set(res);
          this.submitting.set(false);
        },
        error: (err) => {
          this.submitError.set(extractApiError(err, 'Could not complete your booking.'));
          this.submitting.set(false);
          this.refreshAvailability();
        },
      });
  }

  protected copyReference(ref: string): void {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(ref).catch(() => {});
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}

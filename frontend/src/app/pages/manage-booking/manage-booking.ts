import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingResponse } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import { extractApiError } from '../../utils/stayease.utils';

@Component({
  selector: 'app-manage-booking',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div class="container">
        <h1>Manage Booking</h1>
        <p>Enter your StayEase booking reference and email to view or cancel your reservation.</p>
      </div>
    </div>

    <section class="section">
      <div class="container narrow-container">
        <form class="card lookup-card" (ngSubmit)="lookupBooking()">
          <div class="form-row-2">
            <div class="form-group">
              <label for="refInput">Booking Reference</label>
              <input
                id="refInput"
                type="text"
                [(ngModel)]="reference"
                name="reference"
                placeholder="e.g. SE-7K9P2M4Q"
                required
              />
            </div>

            <div class="form-group">
              <label for="emailInput">Guest Email</label>
              <input
                id="emailInput"
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="e.g. guest@example.com"
                required
              />
            </div>
          </div>

          <button type="submit" class="btn btn-primary" [disabled]="loading()">
            {{ loading() ? 'Searching...' : 'Find Booking' }}
          </button>
        </form>

        @if (error()) {
          <div class="alert alert-error mt-md">{{ error() }}</div>
        }

        @if (successMessage()) {
          <div class="alert alert-success mt-md">{{ successMessage() }}</div>
        }

        @if (booking(); as b) {
          <div class="card booking-detail-card mt-md">
            <div class="booking-detail-head">
              <div>
                <span class="ref-label">Booking Reference</span>
                <h2>{{ b.bookingReference }}</h2>
              </div>
              <span
                class="status-pill"
                [class.status-confirmed]="b.status === 'CONFIRMED'"
                [class.status-cancelled]="b.status === 'CANCELLED'"
              >
                {{ b.status }}
              </span>
            </div>

            <div class="summary-grid">
              <div class="summary-item">
                <span>Hotel</span>
                <strong>{{ b.hotelName }} ({{ b.hotelLocation }})</strong>
              </div>
              <div class="summary-item">
                <span>Room Category</span>
                <strong>{{ b.roomTypeName }} (1 Room)</strong>
              </div>
              <div class="summary-item">
                <span>Guest Name</span>
                <strong>{{ b.guestName }}</strong>
              </div>
              <div class="summary-item">
                <span>Guest Email</span>
                <strong>{{ b.guestEmail }}</strong>
              </div>
              <div class="summary-item">
                <span>Check-in</span>
                <strong>{{ b.checkInDate }}</strong>
              </div>
              <div class="summary-item">
                <span>Check-out</span>
                <strong>{{ b.checkOutDate }} ({{ b.nights }} nights)</strong>
              </div>
              <div class="summary-item">
                <span>Total Price</span>
                <strong class="text-teal">
                  {{ b.totalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                </strong>
              </div>
            </div>

            @if (b.status === 'CONFIRMED') {
              <div class="cancel-section">
                @if (!confirmingCancel()) {
                  <button
                    type="button"
                    class="btn btn-danger-outline"
                    (click)="confirmingCancel.set(true)"
                  >
                    Cancel Booking
                  </button>
                } @else {
                  <div class="cancel-confirm-box">
                    <p>Are you sure you want to cancel this reservation? The room will be released immediately.</p>
                    <div class="cancel-confirm-actions">
                      <button
                        type="button"
                        class="btn btn-danger"
                        [disabled]="cancelling()"
                        (click)="confirmCancel()"
                      >
                        {{ cancelling() ? 'Cancelling...' : 'Yes, Cancel Booking' }}
                      </button>
                      <button
                        type="button"
                        class="btn btn-outline"
                        [disabled]="cancelling()"
                        (click)="confirmingCancel.set(false)"
                      >
                        Keep Booking
                      </button>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="cancelled-note mt-md">
                This booking has been cancelled and its room inventory has been released.
                <a routerLink="/hotels" class="link-arrow">Book another stay &rarr;</a>
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class ManageBookingComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);
  private readonly route = inject(ActivatedRoute);

  protected reference = '';
  protected email = '';

  protected readonly booking = signal<BookingResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly confirmingCancel = signal(false);
  protected readonly error = signal('');
  protected readonly successMessage = signal('');

  ngOnInit(): void {
    const qRef = this.route.snapshot.queryParamMap.get('reference');
    const qEmail = this.route.snapshot.queryParamMap.get('email');
    if (qRef && qEmail) {
      this.reference = qRef;
      this.email = qEmail;
      this.lookupBooking();
    }
  }

  protected lookupBooking(): void {
    this.error.set('');
    this.successMessage.set('');
    this.confirmingCancel.set(false);

    if (!this.reference.trim() || !this.email.trim()) {
      this.error.set('Please enter both your booking reference and guest email.');
      return;
    }

    this.loading.set(true);
    this.api.lookupBooking(this.reference.trim(), this.email.trim()).subscribe({
      next: (res) => {
        this.booking.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.booking.set(null);
        this.error.set(extractApiError(err, 'No booking found for that reference and email.'));
        this.loading.set(false);
      },
    });
  }

  protected confirmCancel(): void {
    const b = this.booking();
    if (!b) return;

    this.cancelling.set(true);
    this.error.set('');
    this.successMessage.set('');

    this.api.cancelBooking(b.bookingReference, b.guestEmail).subscribe({
      next: (updated) => {
        this.booking.set(updated);
        this.cancelling.set(false);
        this.confirmingCancel.set(false);
        this.successMessage.set(
          `Booking ${updated.bookingReference} has been cancelled and the room is now released.`
        );
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'Could not cancel booking.'));
        this.cancelling.set(false);
      },
    });
  }
}

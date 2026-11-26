import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatchPreference, SmartMatchResponse } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import {
  FALLBACK_HOTEL_IMAGE,
  addDaysIso,
  extractApiError,
  todayIso,
} from '../../utils/stayease.utils';

@Component({
  selector: 'app-smart-match',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div class="container">
        <span class="eyebrow eyebrow-light">Surprise Feature</span>
        <h1>Smart Stay Match</h1>
        <p>
          Tell us your travel dates, budget, and priority—we check live MySQL room availability
          and rank the best stays for you.
        </p>
      </div>
    </div>

    <section class="section">
      <div class="container">
        <form class="card smart-form" (ngSubmit)="findMatches()">
          <div class="smart-grid">
            <div class="form-group">
              <label for="smCheckIn">Check-in Date</label>
              <input
                id="smCheckIn"
                type="date"
                [min]="minDate"
                [(ngModel)]="checkInDate"
                name="checkInDate"
                required
              />
            </div>

            <div class="form-group">
              <label for="smCheckOut">Check-out Date</label>
              <input
                id="smCheckOut"
                type="date"
                [min]="checkInDate || minDate"
                [(ngModel)]="checkOutDate"
                name="checkOutDate"
                required
              />
            </div>

            <div class="form-group">
              <label for="smBudget">Max Nightly Budget (₹)</label>
              <input
                id="smBudget"
                type="number"
                min="1000"
                step="500"
                [(ngModel)]="maxBudget"
                name="maxBudget"
                placeholder="No limit"
              />
            </div>

            <div class="form-group">
              <label for="smPref">Priority</label>
              <select id="smPref" [(ngModel)]="preference" name="preference">
                <option value="BALANCED">Balanced (Rating + Value)</option>
                <option value="BEST_VALUE">Best Value (Lowest Price)</option>
                <option value="TOP_RATED">Top Rated (Highest Stars)</option>
              </select>
            </div>

            <div class="form-group">
              <label for="smKeyword">City or Vibe (Optional)</label>
              <input
                id="smKeyword"
                type="text"
                [(ngModel)]="keyword"
                name="keyword"
                placeholder="e.g. Goa, Mountain, Heritage"
              />
            </div>
          </div>

          <div class="smart-actions">
            <button type="submit" class="btn btn-teal" [disabled]="loading()">
              {{ loading() ? 'Matching Stays...' : 'Find My Smart Match' }}
            </button>
          </div>
        </form>

        @if (error()) {
          <div class="alert alert-error mt-md">{{ error() }}</div>
        } @else if (loading()) {
          <div class="status-box mt-md">Checking live room availability and calculating match scores...</div>
        } @else if (matches().length === 0 && hasSearched()) {
          <div class="empty-state mt-md">
            <h3>No available hotels matched those criteria</h3>
            <p>Try increasing your nightly budget or clearing the keyword filter.</p>
          </div>
        } @else if (matches().length > 0) {
          @let best = matches()[0];
          <div class="best-match-card card mt-lg">
            <div class="best-match-media">
              <img
                [src]="best.imageUrl || fallbackImage"
                [alt]="best.hotelName"
                (error)="onImgError($event)"
              />
              <span class="match-pill">Top Match • {{ best.matchScore }}% Fit</span>
            </div>

            <div class="best-match-body">
              <span class="eyebrow">{{ best.location }} • ★ {{ best.rating.toFixed(1) }}</span>
              <h2>{{ best.hotelName }}</h2>
              <p class="match-reason">{{ best.matchReason }}</p>
              <p>{{ best.description }}</p>

              <div class="best-match-pricing">
                <div>
                  <span class="ref-label">{{ best.nights }} night(s) estimated total</span>
                  <strong class="best-total">
                    {{ best.estimatedTotalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                  </strong>
                  <span class="price-unit">
                    ({{ best.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }} / night)
                  </span>
                </div>

                <div class="hotel-card-actions">
                  <a
                    [routerLink]="['/hotels', best.hotelId]"
                    [queryParams]="{ checkIn: checkInDate, checkOut: checkOutDate }"
                    class="btn btn-outline"
                  >
                    View Details
                  </a>
                  <a
                    [routerLink]="['/book', best.hotelId]"
                    [queryParams]="{ checkIn: checkInDate, checkOut: checkOutDate }"
                    class="btn btn-teal"
                  >
                    Book This Match
                  </a>
                </div>
              </div>
            </div>
          </div>

          @if (matches().length > 1) {
            <h3 class="mt-lg mb-sm">Other Available Matches</h3>
            <div class="other-matches-grid">
              @for (item of matches().slice(1); track item.hotelId) {
                <div class="card other-match-card">
                  <div class="other-match-top">
                    <div>
                      <span class="eyebrow">{{ item.location }} • ★ {{ item.rating.toFixed(1) }}</span>
                      <h4>{{ item.hotelName }}</h4>
                    </div>
                    <span class="match-score-chip">{{ item.matchScore }}%</span>
                  </div>
                  <p class="match-reason">{{ item.matchReason }}</p>
                  <div class="hotel-card-footer mt-sm">
                    <div class="price-block">
                      <span class="price-amount">
                        {{ item.estimatedTotalPrice | currency: 'INR' : 'symbol' : '1.0-0' }}
                      </span>
                      <span class="price-unit">total ({{ item.nights }} nights)</span>
                    </div>
                    <a
                      [routerLink]="['/book', item.hotelId]"
                      [queryParams]="{ checkIn: checkInDate, checkOut: checkOutDate }"
                      class="btn btn-primary btn-sm"
                    >
                      Book
                    </a>
                  </div>
                </div>
              }
            </div>
          }
        }
      </div>
    </section>
  `,
})
export class SmartMatchComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);

  protected readonly minDate = todayIso();
  protected checkInDate = addDaysIso(1);
  protected checkOutDate = addDaysIso(3);
  protected maxBudget: number | null = 6000;
  protected preference: MatchPreference = 'BALANCED';
  protected keyword = '';

  protected readonly matches = signal<SmartMatchResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly hasSearched = signal(false);
  protected readonly fallbackImage = FALLBACK_HOTEL_IMAGE;

  ngOnInit(): void {
    this.findMatches();
  }

  protected findMatches(): void {
    this.error.set('');
    if (!this.checkInDate || !this.checkOutDate || this.checkOutDate <= this.checkInDate) {
      this.error.set('Check-out date must be after check-in date.');
      return;
    }

    this.loading.set(true);
    this.hasSearched.set(true);

    this.api
      .smartMatch(this.checkInDate, this.checkOutDate, this.maxBudget, this.preference, this.keyword)
      .subscribe({
        next: (data) => {
          this.matches.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.matches.set([]);
          this.error.set(extractApiError(err, 'Could not find smart matches.'));
          this.loading.set(false);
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

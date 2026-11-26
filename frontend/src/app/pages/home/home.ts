import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HotelCardComponent } from '../../components/hotel-card/hotel-card';
import { Hotel } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import { extractApiError } from '../../utils/stayease.utils';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, HotelCardComponent],
  template: `
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-content">
          <span class="hero-pill">Curated Stays • Instant Confirmation</span>
          <h1>Find Your Ideal Stay with StayEase</h1>
          <p class="hero-subtitle">
            Browse verified hotels, check real-time room availability, and book your room in seconds
            with transparent pricing and instant booking references.
          </p>

          <form class="hero-search" (ngSubmit)="onQuickSearch()">
            <input
              type="text"
              [(ngModel)]="searchLocation"
              name="searchLocation"
              placeholder="Search city (e.g. Mumbai, Goa, Jaipur, Manali)"
              aria-label="Search hotels by city"
            />
            <button type="submit" class="btn btn-teal">Search Hotels</button>
          </form>

          <div class="hero-links">
            <a routerLink="/hotels" class="btn btn-white-outline">Explore All Stays</a>
            <a routerLink="/smart-match" class="btn btn-teal-soft">Try Smart Stay Match</a>
          </div>
        </div>

        <div class="hero-stats">
          <div class="stat-card">
            <span class="stat-value">5</span>
            <span class="stat-label">Verified Destinations</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">Live</span>
            <span class="stat-label">Room Availability</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">1-Click</span>
            <span class="stat-label">Reference & Cancel</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Featured Hotels</h2>
            <p class="section-sub">Handpicked stays across India's favorite cities.</p>
          </div>
          <a routerLink="/hotels" class="link-arrow">View all hotels &rarr;</a>
        </div>

        @if (loading()) {
          <div class="status-box">Loading featured hotels...</div>
        } @else if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        } @else {
          <div class="hotel-grid">
            @for (hotel of hotels().slice(0, 3); track hotel.id) {
              <app-hotel-card [hotel]="hotel" />
            }
          </div>
        }
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="feature-banner">
          <div>
            <span class="eyebrow">Surprise Feature</span>
            <h2>Not sure which hotel fits your trip?</h2>
            <p>
              Use <strong>Smart Stay Match</strong> to get live availability-checked recommendations
              ranked by your dates, budget, and stay preference.
            </p>
          </div>
          <a routerLink="/smart-match" class="btn btn-teal">Launch Smart Stay Match</a>
        </div>

        <div class="steps-grid">
          <div class="step-card">
            <span class="step-num">01</span>
            <h3>Pick Dates & City</h3>
            <p>Explore hotels or match by your budget and check live Standard Room availability.</p>
          </div>
          <div class="step-card">
            <span class="step-num">02</span>
            <h3>Confirm in Seconds</h3>
            <p>Enter guest details—backend calculates nights × price and locks your room safely.</p>
          </div>
          <div class="step-card">
            <span class="step-num">03</span>
            <h3>Manage Anytime</h3>
            <p>Look up or cancel your booking anytime using your unique StayEase reference code.</p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HomeComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);
  private readonly router = inject(Router);

  protected searchLocation = '';
  protected readonly hotels = signal<Hotel[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.api.getAllHotels().subscribe({
      next: (data) => {
        this.hotels.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'Could not load featured hotels.'));
        this.loading.set(false);
      },
    });
  }

  protected onQuickSearch(): void {
    const location = this.searchLocation.trim();
    this.router.navigate(['/hotels'], {
      queryParams: location ? { location } : {},
    });
  }
}

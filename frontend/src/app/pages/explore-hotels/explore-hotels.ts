import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HotelCardComponent } from '../../components/hotel-card/hotel-card';
import { Hotel } from '../../models/stayease.models';
import { StayEaseApiService } from '../../services/stayease-api.service';
import { extractApiError } from '../../utils/stayease.utils';

@Component({
  selector: 'app-explore-hotels',
  standalone: true,
  imports: [FormsModule, HotelCardComponent],
  template: `
    <div class="page-header">
      <div class="container">
        <h1>Explore Hotels</h1>
        <p>Search by destination, filter by nightly budget, and book available Standard Rooms.</p>
      </div>
    </div>

    <section class="section">
      <div class="container">
        <form class="filter-bar" (ngSubmit)="search()">
          <div class="filter-field filter-grow">
            <label for="locationInput">Destination</label>
            <input
              id="locationInput"
              type="text"
              [(ngModel)]="locationQuery"
              name="locationQuery"
              placeholder="All cities (e.g. Goa, Mumbai, Jaipur)"
            />
          </div>

          <div class="filter-field">
            <label for="maxPriceSelect">Max Price / Night</label>
            <select id="maxPriceSelect" [(ngModel)]="maxPriceFilter" name="maxPriceFilter">
              <option [ngValue]="null">Any price</option>
              <option [ngValue]="4000">Up to ₹4,000</option>
              <option [ngValue]="5000">Up to ₹5,000</option>
              <option [ngValue]="6000">Up to ₹6,000</option>
              <option [ngValue]="7000">Up to ₹7,000</option>
            </select>
          </div>

          <div class="filter-field">
            <label for="sortSelect">Sort By</label>
            <select id="sortSelect" [(ngModel)]="sortBy" name="sortBy">
              <option value="default">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Rating: Highest First</option>
            </select>
          </div>

          <div class="filter-actions">
            <button type="submit" class="btn btn-primary">Search</button>
            <button type="button" class="btn btn-outline" (click)="resetFilters()">Reset</button>
          </div>
        </form>

        @if (loading()) {
          <div class="status-box">Loading hotels...</div>
        } @else if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        } @else if (filteredHotels().length === 0) {
          <div class="empty-state">
            <h3>No hotels matched your filters</h3>
            <p>Try clearing your location or budget filter to view all available StayEase properties.</p>
            <button type="button" class="btn btn-primary" (click)="resetFilters()">Show All Hotels</button>
          </div>
        } @else {
          <p class="result-count">Showing {{ filteredHotels().length }} hotel(s)</p>
          <div class="hotel-grid">
            @for (hotel of filteredHotels(); track hotel.id) {
              <app-hotel-card [hotel]="hotel" />
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class ExploreHotelsComponent implements OnInit {
  private readonly api = inject(StayEaseApiService);
  private readonly route = inject(ActivatedRoute);

  protected locationQuery = '';
  protected readonly maxPriceFilter = signal<number | null>(null);
  protected readonly sortBy = signal<'default' | 'price-asc' | 'price-desc' | 'rating-desc'>('default');

  protected readonly hotels = signal<Hotel[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly filteredHotels = computed(() => {
    const maxPrice = this.maxPriceFilter();
    let list = this.hotels().filter((h) => (maxPrice ? h.pricePerNight <= maxPrice : true));

    switch (this.sortBy()) {
      case 'price-asc':
        list = [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
        break;
      case 'price-desc':
        list = [...list].sort((a, b) => b.pricePerNight - a.pricePerNight);
        break;
      case 'rating-desc':
        list = [...list].sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }
    return list;
  });

  ngOnInit(): void {
    const initialLocation = this.route.snapshot.queryParamMap.get('location') ?? '';
    this.locationQuery = initialLocation;
    this.loadHotels(initialLocation);
  }

  protected search(): void {
    this.loadHotels(this.locationQuery.trim());
  }

  protected resetFilters(): void {
    this.locationQuery = '';
    this.maxPriceFilter.set(null);
    this.sortBy.set('default');
    this.loadHotels('');
  }

  private loadHotels(location: string): void {
    this.loading.set(true);
    this.error.set('');
    const request$ = location ? this.api.searchHotels(location) : this.api.getAllHotels();
    request$.subscribe({
      next: (data) => {
        this.hotels.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'Failed to load hotels.'));
        this.loading.set(false);
      },
    });
  }
}

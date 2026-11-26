import { Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Hotel } from '../../models/stayease.models';
import { FALLBACK_HOTEL_IMAGE } from '../../utils/stayease.utils';

@Component({
  selector: 'app-hotel-card',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  template: `
    <article class="hotel-card">
      <div class="hotel-card-media">
        <img
          [src]="hotel().imageUrl || fallbackImage"
          [alt]="hotel().name"
          (error)="onImgError($event)"
        />
        <span class="badge-location">{{ hotel().location }}</span>
        <span class="badge-rating">★ {{ hotel().rating.toFixed(1) }}</span>
      </div>
      <div class="hotel-card-body">
        <h3 class="hotel-card-title">{{ hotel().name }}</h3>
        <p class="hotel-card-desc">{{ hotel().description }}</p>
        <div class="hotel-card-footer">
          <div class="price-block">
            <span class="price-amount">{{ hotel().pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            <span class="price-unit">/ night</span>
          </div>
          <div class="hotel-card-actions">
            <a [routerLink]="['/hotels', hotel().id]" class="btn btn-outline btn-sm">Details</a>
            <a [routerLink]="['/book', hotel().id]" class="btn btn-primary btn-sm">Book Now</a>
          </div>
        </div>
      </div>
    </article>
  `,
})
export class HotelCardComponent {
  hotel = input.required<Hotel>();
  protected readonly fallbackImage = FALLBACK_HOTEL_IMAGE;

  protected onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== this.fallbackImage) {
      img.src = this.fallbackImage;
    }
  }
}

import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home';
import { ExploreHotelsComponent } from './pages/explore-hotels/explore-hotels';
import { HotelDetailsComponent } from './pages/hotel-details/hotel-details';
import { BookingPageComponent } from './pages/booking-page/booking-page';
import { ManageBookingComponent } from './pages/manage-booking/manage-booking';
import { SmartMatchComponent } from './pages/smart-match/smart-match';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'StayEase — Home' },
  { path: 'hotels', component: ExploreHotelsComponent, title: 'Explore Hotels — StayEase' },
  { path: 'hotels/:id', component: HotelDetailsComponent, title: 'Hotel Details — StayEase' },
  { path: 'book/:id', component: BookingPageComponent, title: 'Book Room — StayEase' },
  { path: 'manage', component: ManageBookingComponent, title: 'Manage Booking — StayEase' },
  { path: 'smart-match', component: SmartMatchComponent, title: 'Smart Stay Match — StayEase' },
  { path: '**', redirectTo: '' },
];

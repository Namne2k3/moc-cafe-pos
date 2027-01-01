import { Loading } from '@/shared/ui/Feedback';
import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { StaffApp } from '../StaffApp';

const Booking = lazy(() => import('@/features/booking/pages/BookingPage'));

const Guest = lazy(() => import('@/features/guest/pages/GuestPage'));

export function RootRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/dat-ban/:token?" element={<Booking />} />
        <Route path="/goi-mon/:token" element={<Guest />} />
        <Route path="/theo-doi/:tracking" element={<Guest />} />
        <Route path="*" element={<StaffApp />} />
      </Routes>
    </Suspense>
  );
}
